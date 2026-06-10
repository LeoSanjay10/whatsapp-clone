# Architecture

## 1. System overview

```
            ┌─────────────────────────────────────────────┐
            │                  Browser                     │
            │   React 19 SPA (Vite)                        │
            │   ┌──────────┬───────────┬────────────────┐  │
            │   │ Redux    │ React     │ STOMP/SockJS   │  │
            │   │ Toolkit  │ Query     │ client         │  │
            │   └────┬─────┴─────┬─────┴───────┬────────┘  │
            └────────┼───────────┼─────────────┼──────────┘
                     │ REST      │ REST         │ WS (STOMP)
                     │ (Axios)   │ (cache)      │
            ┌────────▼───────────▼─────────────▼──────────┐
            │            Spring Boot 3 service             │
            │  Controllers → Services → Repositories       │
            │  Security (JWT filter) · WebSocket (STOMP)   │
            │  Global exception handler · DTO mappers      │
            └────────────────────┬─────────────────────────┘
                                 │ JPA / Hibernate
                        ┌────────▼─────────┐      ┌──────────────┐
                        │   PostgreSQL     │      │ Local FS /   │
                        │                  │      │ Cloudinary   │
                        └──────────────────┘      └──────────────┘
```

## 2. Backend layering (Clean Architecture / SOLID)

- **controllers/** — thin HTTP boundary. Validate input (`@Valid`), call a
  service, return a DTO. No business logic, no entities leak out.
- **services/** — business logic + transaction boundaries (`@Transactional`).
  Depend on repository *interfaces*, not implementations (DIP).
- **repositories/** — Spring Data JPA interfaces (Repository pattern).
- **entities/** — JPA `@Entity` classes. Never serialized to clients directly.
- **dto/** — request/response shapes. The only thing controllers expose.
- **mapper/** — entity ↔ DTO conversion (keeps services clean, SRP).
- **security/** — JWT provider, auth filter, `SecurityConfig`, `UserDetails`.
- **websocket/** — STOMP config + message handlers for realtime events.
- **config/** — CORS, OpenAPI, storage, async, bean wiring.
- **exceptions/** — domain exceptions + `@RestControllerAdvice` global handler.
- **utils/ · constants/** — cross-cutting helpers and shared constants.

**Dependency direction** flows inward: controllers → services → repositories →
entities. Lower layers never import upper layers.

## 3. Storage abstraction (Cloudinary-ready)

`StorageService` is an interface with one local implementation
(`LocalStorageService`). To switch to Cloudinary later, add a
`CloudinaryStorageService implements StorageService` and select it with a
`@ConditionalOnProperty(name = "app.storage.provider", havingValue = "cloudinary")`.
No controller or service code changes.

```java
public interface StorageService {
    StoredFile store(MultipartFile file, String folder);
    Resource load(String key);
    void delete(String key);
}
```

## 4. Frontend architecture

- **api/** — Axios instance with interceptors (attach access token, refresh on
  401, retry once).
- **services/** — domain API wrappers (`authService`, `chatService`,
  `messageService`, `groupService`, `socketService`).
- **store/** — Redux Toolkit. Slices: `auth`, `chat`, `message`, `ui`,
  `presence`. Used for client/session state that many components need.
- **React Query** — server cache for list/fetch endpoints (chats, messages,
  members) with optimistic updates for sending messages.
- **contexts/** — `SocketContext` exposes the live STOMP connection and a
  subscribe helper to components.
- **hooks/** — `useAuth`, `useSocket`, `useTyping`, `useVoiceRecorder`,
  `useChatScroll`.
- **components/** — grouped by feature (`sidebar`, `chat`, `voice`, `group`,
  `modals`, `common`, `layouts`).
- **routes/** — route table + `<ProtectedRoute>` guard.

### State responsibility split
| Concern | Lives in |
|---------|----------|
| Access/refresh tokens, current user | `authSlice` + httpOnly-ish localStorage |
| Active conversation id, UI toggles | `chatSlice` / `uiSlice` |
| Online users, typing maps | `presenceSlice` (fed by socket) |
| Server lists (chats, messages) | React Query cache |

## 5. Authentication flow

```
Register/Login ─► backend issues { accessToken (15m), refreshToken (7d) }
   access token  → memory + localStorage, sent as Bearer on every request
   refresh token → stored, rows tracked in refresh_tokens table (rotation)
401 on a request ─► Axios interceptor calls /auth/refresh with refresh token
   success → new access token, original request retried once
   failure → clear store, redirect to /login
```

Passwords hashed with **BCrypt**. Refresh tokens are rotated on use and revoked
on logout (row deleted / marked revoked).

## 6. Real-time flow (summary)

Client connects to `/ws` (SockJS) and authenticates the CONNECT frame with the
JWT. It subscribes to a user-specific queue and to topics for each open
conversation. Sends go to `/app/...` destinations; the server fans out to
`/topic/conversation.{id}` and `/queue/user.{id}`. See
[WEBSOCKET.md](WEBSOCKET.md) for the full event list and sequence diagrams.

## 7. Component hierarchy (frontend)

```
<App>
└── <RouterProvider>
    ├── /login   → <LoginPage>
    ├── /register→ <RegisterPage>
    └── <ProtectedRoute>
        └── <HomePage>                     (3-column WhatsApp Web layout)
            ├── <Sidebar>
            │   ├── <SidebarHeader>        profile + menu
            │   ├── <SearchBar>
            │   └── <ChatList>
            │       └── <ChatListItem> ×N  avatar, name, last msg, badges
            └── <ChatArea>
                ├── <ChatHeader>           avatar, name, online/typing
                ├── <MessageContainer>
                │   ├── <DateDivider>
                │   ├── <MessageBubble>    text / reply / reactions / receipts
                │   └── <VoiceMessage>     waveform + speed control
                └── <MessageInput>
                    ├── <EmojiPicker>
                    ├── <AttachmentMenu>
                    └── <VoiceRecorder>
            └── modals: <NewGroupModal> <ForwardModal> <ProfileModal> <ContextMenu>
```
