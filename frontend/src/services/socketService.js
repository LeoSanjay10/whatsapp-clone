// [COMPLETE] STOMP-over-SockJS connection with auto-reconnect & subscriptions.
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'

class SocketService {
  constructor() {
    this.client = null
    this.subscriptions = new Map()
  }

  connect(accessToken, { onConnect } = {}) {
    if (this.client?.active) return
    this.client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      connectHeaders: { Authorization: `Bearer ${accessToken}` },
      reconnectDelay: 2000,        // exponential-ish backoff handled by stompjs
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => onConnect?.(),
    })
    this.client.activate()
  }

  subscribe(destination, handler) {
    if (!this.client?.connected) return () => {}
    const sub = this.client.subscribe(destination, (frame) => {
      try { handler(JSON.parse(frame.body)) } catch { handler(frame.body) }
    })
    this.subscriptions.set(destination, sub)
    return () => { sub.unsubscribe(); this.subscriptions.delete(destination) }
  }

  send(destination, body) {
    this.client?.publish({ destination, body: JSON.stringify(body) })
  }

  disconnect() {
    this.subscriptions.forEach((s) => s.unsubscribe())
    this.subscriptions.clear()
    this.client?.deactivate()
    this.client = null
  }
}

export const socketService = new SocketService()
