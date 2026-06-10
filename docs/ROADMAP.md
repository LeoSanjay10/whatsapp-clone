# Development Roadmap & Implementation Plan

Build in this order — each phase leaves you with something runnable.

## Phase 0 — Foundation (this scaffold)
- [x] Folder structure, build files (`pom.xml`, `package.json`, Vite, Tailwind)
- [x] DB schema (`schema.sql`) + JPA entities
- [x] Security skeleton: JWT provider, auth filter, `SecurityConfig`
- [x] WebSocket config + auth interceptor
- [x] Frontend shell: routing, store, axios client, socket service, base UI

## Phase 1 — Auth end to end  *(start here)*
**Backend**: finish `AuthService` (register/login/refresh/logout), wire
`RefreshToken` rotation, `@RestControllerAdvice` error envelope.
**Frontend**: Login/Register pages, `authSlice`, token persistence, axios
refresh interceptor, `<ProtectedRoute>`.
**Done when**: you can register, log in, refresh on 401, and stay logged in
across reloads.

## Phase 2 — Conversations & chat list
**Backend**: `ConversationService` + controller (list, create direct, per-user
flags), DTO mappers.
**Frontend**: `<Sidebar>`, `<ChatList>`, `<ChatListItem>`, React Query hooks,
search.
**Done when**: sidebar shows real conversations with last message + unread.

## Phase 3 — Messaging (REST)
**Backend**: `MessageService` (send, paginate, edit, delete me/everyone),
reply, reactions, forward.
**Frontend**: `<ChatArea>`, `<MessageContainer>`, `<MessageBubble>`,
`<MessageInput>`, infinite scroll, optimistic send.
**Done when**: you can open a chat, page history, send/edit/delete/react.

## Phase 4 — Realtime
**Backend**: STOMP handlers (`chat.send`, `chat.typing`, `chat.read`),
presence on connect/disconnect, fan-out to topics/queues.
**Frontend**: `SocketContext`, subscribe on open chat, reconcile temp ids,
typing + presence + receipts (✓ / ✓✓ / blue).
**Done when**: two browsers chat live with typing, online, and receipts.

## Phase 5 — Groups
**Backend**: `GroupService` (create, members add/remove, promote, leave,
delete), group conversation linkage, system messages.
**Frontend**: `<NewGroupModal>`, group header, members list, admin controls.
**Done when**: create a group, message it, manage members as admin.

## Phase 6 — Voice messages
**Backend**: `/voice` upload via `StorageService`, range streaming endpoint,
`voice_messages` persistence.
**Frontend**: `useVoiceRecorder` (MediaRecorder), `<VoiceRecorder>` with
pause/resume, `<VoiceMessage>` waveform + 1x/1.5x/2x playback.
**Done when**: record, send, and play voice notes with a working waveform.

## Phase 7 — Polish to match WhatsApp Web
- Context menus, forward modal, reply previews, emoji reactions bar
- Pin / archive / mute, unread badges, date dividers
- Animations: message arrival, typing dots, sidebar transitions
- Responsive breakpoints (desktop 3-col, tablet, mobile single-pane)
- Empty states, loading skeletons, toasts, error boundaries

## Phase 8 — Hardening (true "production-ready")
- [ ] Bean Validation on every DTO; consistent error envelope
- [ ] Rate limiting on auth + send endpoints
- [ ] Pagination/index review on hot queries (`messages` by conversation+time)
- [ ] Structured logging (SLF4J + correlation id), request/WS metrics
- [ ] Integration tests (Testcontainers Postgres) + WS tests
- [ ] Frontend tests (Vitest + Testing Library), E2E (Playwright)
- [ ] Swap `LocalStorageService` → `CloudinaryStorageService`
- [ ] CORS lockdown, secure cookie/refresh handling, secret management
- [ ] Dockerfiles + compose (api, db, web), CI pipeline

## Suggested timeline (one dev)
| Phase | Rough effort |
|-------|--------------|
| 1 Auth | 2–3 days |
| 2 Conversations | 2 days |
| 3 Messaging | 3–4 days |
| 4 Realtime | 3–4 days |
| 5 Groups | 3 days |
| 6 Voice | 2–3 days |
| 7 Polish | 4–6 days |
| 8 Hardening | ongoing |

## Definition of done per feature
1. DTO + validation 2. Service logic + tests 3. Controller/WS handler
4. Frontend wiring + optimistic UX 5. Error + empty + loading states
6. Matches WhatsApp Web visually.
