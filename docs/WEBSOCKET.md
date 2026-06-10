# WebSocket / Realtime Design

Transport: **STOMP over SockJS**. Endpoint: `ws://localhost:8080/ws`.
The JWT is sent in the STOMP `CONNECT` frame `Authorization` header; a
`ChannelInterceptor` authenticates it and binds the `Principal`.

## Destinations

| Direction | Destination | Purpose |
|-----------|-------------|---------|
| Subscribe | `/topic/conversation.{conversationId}` | messages & events for a thread |
| Subscribe | `/user/queue/messages` | personal queue (delivery, read, new chat) |
| Subscribe | `/topic/presence` | online/offline broadcasts |
| Send | `/app/chat.send` | send a message |
| Send | `/app/chat.typing` | typing start/stop |
| Send | `/app/chat.read` | mark read |
| Send | `/app/presence.ping` | heartbeat / online |

`/user/...` destinations are resolved per-Principal by Spring's
`SimpUserRegistry`, so each user only receives their own queue.

## Event payloads

Every event is `{ "event": "EVENT_NAME", "payload": { ... }, "timestamp": "..." }`.

| Event | Emitted by | Channel | Payload |
|-------|-----------|---------|---------|
| `USER_ONLINE` | server on connect | `/topic/presence` | `{ userId }` |
| `USER_OFFLINE` | server on disconnect | `/topic/presence` | `{ userId, lastSeen }` |
| `MESSAGE_SENT` | server → sender | `/user/queue/messages` | `{ tempId, message }` (ack with real id) |
| `MESSAGE_RECEIVED` | server → recipients | `/topic/conversation.{id}` | `{ message }` |
| `MESSAGE_DELIVERED` | server | `/topic/conversation.{id}` | `{ messageId, userId }` |
| `MESSAGE_READ` | server | `/topic/conversation.{id}` | `{ conversationId, userId, upToMessageId }` |
| `USER_TYPING` | server | `/topic/conversation.{id}` | `{ conversationId, userId }` |
| `USER_STOPPED_TYPING` | server | `/topic/conversation.{id}` | `{ conversationId, userId }` |
| `GROUP_MESSAGE` | server | `/topic/conversation.{id}` | `{ message }` (same as RECEIVED, group thread) |
| `VOICE_MESSAGE` | server | `/topic/conversation.{id}` | `{ message }` (type=voice) |
| `MESSAGE_EDITED` | server | `/topic/conversation.{id}` | `{ messageId, content, edited:true }` |
| `MESSAGE_DELETED` | server | `/topic/conversation.{id}` | `{ messageId, scope:"everyone" }` |
| `MESSAGE_REACTION` | server | `/topic/conversation.{id}` | `{ messageId, emoji, userId, removed }` |

## Send flow (optimistic + ack)

```
Client                         Server                        Recipient
  │  /app/chat.send {tempId,    │                               │
  │     conversationId,content} │                               │
  │  (UI shows ✓ "sending")     │                               │
  │────────────────────────────►│ persist message               │
  │                             │ status = sent                 │
  │  MESSAGE_SENT {tempId, id}  │                               │
  │◄────────────────────────────│ (reconcile tempId → real id)  │
  │                             │ MESSAGE_RECEIVED {message}    │
  │                             │──────────────────────────────►│ render bubble
  │                             │  (recipient acks delivery)    │
  │                             │◄──── /app/chat.read or auto ──│
  │  MESSAGE_DELIVERED          │                               │
  │◄────────────────────────────│ status=delivered (✓✓ grey)    │
  │                             │  recipient opens chat         │
  │                             │◄──── /app/chat.read ──────────│
  │  MESSAGE_READ               │                               │
  │◄────────────────────────────│ status=read (✓✓ blue)         │
```

## Receipt state machine

```
        send        delivered to        read by
        ─────►  ✓   ───────────────►  ✓✓  ──────────►  ✓✓ (blue)
        sent        all recipients       all recipients
```

For groups, `delivered`/`read` flip to the next state only when **all**
participants (excluding the sender) have reached it; partial state is tracked
per participant via `conversation_participants.last_read_message_id`.

## Typing indicator

Client emits `USER_TYPING` on keypress (throttled to ~1/2s) and
`USER_STOPPED_TYPING` after 2s idle or on send. The server simply rebroadcasts
to the conversation topic; clients render the "typing…" animation in the header
and chat list.

## Presence

On STOMP connect the server marks the user online (`online_status=true`) and
broadcasts `USER_ONLINE`. On disconnect (or missed heartbeats) it sets
`online_status=false`, stamps `last_seen`, and broadcasts `USER_OFFLINE`. A
client heartbeat to `/app/presence.ping` keeps the session warm.

## Reconnection

The frontend `socketService` uses exponential backoff and, on reconnect,
re-subscribes to the active conversation topic and the personal queue, then
calls `GET /conversations` to reconcile any missed state.
