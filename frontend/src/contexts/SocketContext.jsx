import { createContext, useContext, useEffect, useRef, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { socketService } from '../services/socketService'
import { receiveMessage, updateMessageContent, updateMessageStatus, markMessageDeletedForEveryone } from '../store/slices/chatSlice'
import { setOnline, setTyping } from '../store/slices/presenceSlice'
import { callIncoming, callAnswered, callEnded } from '../store/slices/callSlice'
import { receiveGroupInvite } from '../store/slices/groupCallSlice'
import { SocketEvents } from '../constants/socketEvents'

const SocketContext = createContext(null)

export function SocketProvider({ children }) {
  const token = useSelector((s) => s.auth.accessToken)
  const myUserId = useSelector((s) => s.auth.user?.id)
  const conversations = useSelector((s) => s.chat.conversations)
  const dispatch = useDispatch()

  const connectedRef = useRef(false)
  const convSubsRef = useRef(new Map())   // conversationId -> unsubscribe fn
  const userSubRef = useRef(null)         // unsubscribe for personal topic
  const conversationsRef = useRef([])
  const myUserIdRef = useRef(null)

  useEffect(() => { conversationsRef.current = conversations }, [conversations])
  useEffect(() => { myUserIdRef.current = myUserId }, [myUserId])

  const subscribeToConv = useCallback((convId) => {
    if (convSubsRef.current.has(convId)) return
    const unsub = socketService.subscribe(`/topic/conversation.${convId}`, (frame) => {
      const { event, payload } = frame
      if (event === SocketEvents.MESSAGE_RECEIVED) {
        dispatch(receiveMessage(payload))
      } else if (event === SocketEvents.USER_TYPING) {
        dispatch(setTyping({ conversationId: payload.conversationId, userId: payload.userId, typing: true }))
      } else if (event === SocketEvents.USER_STOPPED_TYPING) {
        dispatch(setTyping({ conversationId: payload.conversationId, userId: payload.userId, typing: false }))
      } else if (event === 'GROUP_CALL_INVITE') {
        const conv = conversationsRef.current.find((c) => String(c.id) === String(payload.conversationId))
        if (String(payload.from) !== String(myUserIdRef.current)) {
          dispatch(receiveGroupInvite({
            conversationId: payload.conversationId,
            conversationTitle: conv?.title || 'Group',
            type: payload.type,
            fromId: payload.from,
            fromName: payload.fromName,
          }))
        }
      } else if (event === 'GROUP_CALL_JOIN') {
        window.dispatchEvent(new CustomEvent('group_call:join', { detail: payload }))
      } else if (event === 'GROUP_CALL_LEAVE') {
        window.dispatchEvent(new CustomEvent('group_call:leave', { detail: payload }))
      } else if (event === 'POLL_UPDATED') {
        dispatch(updateMessageContent({ messageId: payload.id, conversationId: payload.conversationId, content: payload.content }))
      } else if (event === 'MESSAGE_DELETED') {
        dispatch(markMessageDeletedForEveryone({ messageId: payload.messageId, conversationId: payload.conversationId }))
      } else if (event === 'USER_ONLINE') {
        dispatch(setOnline({ userId: String(payload.userId), online: true }))
      } else if (event === 'USER_OFFLINE') {
        dispatch(setOnline({ userId: String(payload.userId), online: false, lastSeen: payload.lastSeen }))
      }
    })
    if (typeof unsub === 'function') convSubsRef.current.set(convId, unsub)
  }, [dispatch])

  const subscribeToUserTopic = useCallback((userId) => {
    if (userSubRef.current) return
    const unsub = socketService.subscribe(`/topic/user.${userId}`, (frame) => {
      const { event, payload } = frame
      switch (event) {
        case 'CALL_INVITE':
          dispatch(callIncoming(payload))
          break
        case 'CALL_ACCEPT':
          dispatch(callAnswered({ answer: payload.answer }))
          break
        case 'CALL_REJECT':
        case 'CALL_END':
          dispatch(callEnded())
          window.dispatchEvent(new CustomEvent('call:ended'))
          break
        case 'CALL_ICE':
          window.dispatchEvent(new CustomEvent('call:ice', { detail: { candidate: payload.candidate } }))
          break
        case 'GROUP_CALL_OFFER':
          window.dispatchEvent(new CustomEvent('group_call:offer', { detail: payload }))
          break
        case 'GROUP_CALL_ANSWER':
          window.dispatchEvent(new CustomEvent('group_call:answer', { detail: payload }))
          break
        case 'GROUP_CALL_ICE':
          window.dispatchEvent(new CustomEvent('group_call:ice', { detail: payload }))
          break
        case 'MESSAGE_STATUS':
          dispatch(updateMessageStatus({
            conversationId: payload.conversationId,
            messageIds: payload.messageIds,
            status: payload.status,
          }))
          break
        default:
          break
      }
    })
    if (typeof unsub === 'function') userSubRef.current = unsub
  }, [dispatch])

  // Connect/disconnect on token change
  useEffect(() => {
    if (!token) return

    socketService.connect({
      onConnect: () => {
        connectedRef.current = true
        conversationsRef.current.forEach((c) => subscribeToConv(c.id))
        if (myUserIdRef.current) subscribeToUserTopic(myUserIdRef.current)
      },
    })

    return () => {
      connectedRef.current = false
      convSubsRef.current.forEach((unsub) => unsub?.())
      convSubsRef.current.clear()
      userSubRef.current?.()
      userSubRef.current = null
      socketService.disconnect()
    }
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  // Subscribe to new conversations as they appear
  useEffect(() => {
    if (!connectedRef.current) return
    conversations.forEach((c) => subscribeToConv(c.id))
  }, [conversations, subscribeToConv])

  // Subscribe to personal topic if connected but not yet subscribed (e.g. user loaded late)
  useEffect(() => {
    if (!connectedRef.current || !myUserId || userSubRef.current) return
    subscribeToUserTopic(myUserId)
  }, [myUserId, subscribeToUserTopic])

  return (
    <SocketContext.Provider value={socketService}>
      {children}
    </SocketContext.Provider>
  )
}

export function useSocket() {
  return useContext(SocketContext)
}
