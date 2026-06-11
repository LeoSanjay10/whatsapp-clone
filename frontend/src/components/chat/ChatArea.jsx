import { useEffect, useState, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import ChatHeader from './ChatHeader'
import MessageContainer from './MessageContainer'
import MessageInput from './MessageInput'
import GroupInfoPanel from '../group/GroupInfoPanel'
import ContactInfoPanel from './ContactInfoPanel'
import ForwardModal from './ForwardModal'
import {
  fetchMessages,
  addOptimisticMessage,
  confirmMessage,
  markConversationRead,
  setReplyingTo,
  clearReply,
} from '../../store/slices/chatSlice'
import { chatService } from '../../services/chatService'

function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center bg-wa-panel border-b-[6px] border-wa-green">
      <svg viewBox="0 0 303 172" width="320" className="opacity-90 mb-8" fill="none">
        <circle cx="151" cy="86" r="80" fill="#222e35" />
        <rect x="116" y="46" width="70" height="92" rx="10" fill="#364147" />
        <rect x="126" y="60" width="50" height="6" rx="3" fill="#54656f" />
        <rect x="126" y="74" width="40" height="6" rx="3" fill="#54656f" />
        <circle cx="151" cy="112" r="12" fill="#00a884" />
      </svg>
      <h1 className="text-[32px] font-light text-wa-text">WhatsApp Clone</h1>
      <p className="text-sm text-wa-text-secondary mt-3 max-w-md px-4">
        Select a chat or start a new conversation using the icon in the top left.
      </p>
    </div>
  )
}

export default function ChatArea({ conversation, onBack }) {
  const dispatch = useDispatch()
  const me = useSelector((s) => s.auth.user)
  const replyingTo = useSelector((s) => s.chat.replyingTo)
  const messages = useSelector((s) =>
    conversation ? (s.chat.messagesById[conversation.id] || []) : []
  )
  const typing = useSelector((s) => {
    if (!conversation) return false
    const typingMap = s.presence.typing[conversation.id] || {}
    return Object.keys(typingMap).some((uid) => uid !== String(me?.id))
  })

  const [searchActive, setSearchActive] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showGroupInfo, setShowGroupInfo] = useState(false)
  const [showContactInfo, setShowContactInfo] = useState(false)
  const [forwardingMessage, setForwardingMessage] = useState(null)

  useEffect(() => {
    setSearchActive(false)
    setSearchQuery('')
    setShowGroupInfo(false)
    setShowContactInfo(false)
    dispatch(clearReply())
  }, [conversation?.id])

  useEffect(() => {
    if (!conversation?.id) return
    dispatch(fetchMessages({ conversationId: conversation.id }))
    chatService.markRead(conversation.id).catch(() => {})
    dispatch(markConversationRead(conversation.id))
  }, [conversation?.id, dispatch])

  const filteredMessages = useMemo(() => {
    if (!searchActive || !searchQuery.trim()) return messages
    const q = searchQuery.toLowerCase()
    return messages.filter(
      (m) => typeof m.content === 'string' && m.content.toLowerCase().includes(q)
    )
  }, [messages, searchActive, searchQuery])

  if (!conversation) return <EmptyState />

  const handleSend = async (msg) => {
    const tempId = `temp-${Date.now()}`
    const replyToId = msg.replyToId || null

    dispatch(addOptimisticMessage({
      id: tempId,
      tempId,
      conversationId: conversation.id,
      senderId: me?.id,
      senderName: me?.username,
      content: msg.content,
      type: msg.type || 'text',
      status: 'sent',
      createdAt: new Date().toISOString(),
      replyToId,
      replyToContent: replyingTo?.content,
      replyToSenderName: replyingTo?.senderName,
      replyToType: replyingTo?.type,
    }))

    try {
      const confirmed = await chatService.sendMessage(conversation.id, { ...msg, tempId })
      dispatch(confirmMessage({ ...confirmed, conversationId: conversation.id, tempId }))
    } catch (err) {
      console.error('Send failed', err)
    }
  }

  const handleInfoClick = () => {
    if (conversation.type === 'group') {
      setShowGroupInfo((v) => !v)
      setShowContactInfo(false)
    } else {
      setShowContactInfo((v) => !v)
      setShowGroupInfo(false)
    }
  }

  const handleReply = (message) => {
    dispatch(setReplyingTo(message))
  }

  return (
    <div className="flex h-full">
      {/* Chat column */}
      <div className="flex flex-col flex-1 min-w-0">
        <ChatHeader
          conversation={conversation}
          onBack={onBack}
          searchActive={searchActive}
          searchQuery={searchQuery}
          onSearchToggle={() => { setSearchActive((v) => !v); setSearchQuery('') }}
          onSearchChange={setSearchQuery}
          onGroupInfo={() => setShowGroupInfo((v) => !v)}
          onInfoClick={handleInfoClick}
        />
        <MessageContainer
          messages={filteredMessages}
          isGroup={conversation.type === 'group'}
          typing={typing}
          searchQuery={searchActive ? searchQuery : ''}
          onReply={handleReply}
          onForward={setForwardingMessage}
        />
        <MessageInput
          onSend={handleSend}
          conversationId={conversation.id}
          replyingTo={replyingTo}
          onCancelReply={() => dispatch(clearReply())}
        />
      </div>

      {/* Group info side panel */}
      {showGroupInfo && conversation.type === 'group' && (
        <GroupInfoPanel
          conversation={conversation}
          onClose={() => setShowGroupInfo(false)}
        />
      )}

      {/* Contact / group info panel */}
      {showContactInfo && (
        <ContactInfoPanel
          conversation={conversation}
          onClose={() => setShowContactInfo(false)}
        />
      )}

      {/* Forward modal */}
      {forwardingMessage && (
        <ForwardModal
          message={forwardingMessage}
          onClose={() => setForwardingMessage(null)}
        />
      )}
    </div>
  )
}
