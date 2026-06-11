import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import Sidebar from '../../components/sidebar/Sidebar'
import ChatArea from '../../components/chat/ChatArea'
import { fetchConversations, openConversation } from '../../store/slices/chatSlice'
import { fetchBlockedUsers } from '../../store/slices/blockSlice'
import { fetchStatuses } from '../../store/slices/statusSlice'
import { fetchCallHistory } from '../../store/slices/callHistorySlice'

export default function HomePage() {
  const dispatch = useDispatch()
  const conversations = useSelector((s) => s.chat.conversations)
  const activeId = useSelector((s) => s.chat.activeConversationId)
  const active = conversations.find((c) => c.id === activeId) || null

  useEffect(() => {
    dispatch(fetchConversations())
    dispatch(fetchBlockedUsers())
    dispatch(fetchStatuses())
    dispatch(fetchCallHistory())
  }, [dispatch])

  return (
    <div className="h-screen flex bg-wa-panel">
      <div className={`${active ? 'hidden md:flex' : 'flex'} w-full md:w-[30%] md:min-w-[300px] md:max-w-[420px] border-r border-wa-divider flex-col`}>
        <Sidebar
          conversations={conversations}
          activeId={activeId}
          onSelect={(id) => dispatch(openConversation(id))}
        />
      </div>
      <div className={`${active ? 'flex' : 'hidden md:flex'} flex-1 flex-col`}>
        <ChatArea conversation={active} onBack={() => dispatch(openConversation(null))} />
      </div>
    </div>
  )
}
