import { createContext, useContext, useEffect, useRef, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { socketService } from '../services/socketService'
import { receiveMessage } from '../store/slices/chatSlice'
import { setOnline, setTyping } from '../store/slices/presenceSlice'
import { SocketEvents } from '../constants/socketEvents'

const SocketContext = createContext(null)

export function SocketProvider({ children }) {
  const token = useSelector((s) => s.auth.accessToken)
  const conversations = useSelector((s) => s.chat.conversations)
  const dispatch = useDispatch()

  const connectedRef = useRef(false)
  const convSubsRef = useRef(new Map()) // conversationId -> unsubscribe fn
  const conversationsRef = useRef([])

  useEffect(() => { conversationsRef.current = conversations }, [conversations])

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
      }
    })
    if (typeof unsub === 'function') convSubsRef.current.set(convId, unsub)
  }, [dispatch])

  // Connect/disconnect on token change
  useEffect(() => {
    if (!token) return

    socketService.connect(token, {
      onConnect: () => {
        connectedRef.current = true
        // Subscribe to all already-known conversations
        conversationsRef.current.forEach((c) => subscribeToConv(c.id))
      },
    })

    return () => {
      connectedRef.current = false
      convSubsRef.current.forEach((unsub) => unsub?.())
      convSubsRef.current.clear()
      socketService.disconnect()
    }
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  // When conversation list grows (new chat started), subscribe to new topics
  useEffect(() => {
    if (!connectedRef.current) return
    conversations.forEach((c) => subscribeToConv(c.id))
  }, [conversations, subscribeToConv])

  return (
    <SocketContext.Provider value={socketService}>
      {children}
    </SocketContext.Provider>
  )
}

export function useSocket() {
  return useContext(SocketContext)
}
