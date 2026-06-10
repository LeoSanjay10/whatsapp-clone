# REST API Reference

Base URL: `http://localhost:8080/api`
Auth: `Authorization: Bearer <accessToken>` on every endpoint except
`/auth/register`, `/auth/login`, `/auth/refresh`.

All error responses share one envelope (see global exception handler):
```json
{ "timestamp": "2026-01-01T10:00:00Z", "status": 400, "error": "Bad Request",
  "message": "username already taken", "path": "/api/auth/register" }
```

---

## Authentication

### POST /auth/register
Request:
```json
{ "username": "neo", "email": "neo@matrix.io", "password": "Trinity#1999" }
```
`201 Created`:
```json
{ "user": { "id": "uuid", "username": "neo", "email": "neo@matrix.io",
            "profilePicture": null, "about": "Hey there! I am using WhatsApp." },
  "accessToken": "jwt...", "refreshToken": "jwt..." }
```
Errors: `400` validation, `409` username/email taken.

### POST /auth/login
Request: `{ "email": "neo@matrix.io", "password": "Trinity#1999" }`
`200 OK`: same shape as register. Errors: `401` bad credentials.

### POST /auth/refresh
Request: `{ "refreshToken": "jwt..." }`
`200 OK`: `{ "accessToken": "jwt...", "refreshToken": "jwt..." }` (rotated).
Errors: `401` invalid/expired/revoked.

### POST /auth/logout
Request: `{ "refreshToken": "jwt..." }` → `204 No Content` (token revoked).

### GET /auth/me
`200 OK`: current user profile.

---

## Users

### GET /users/search?q={query}
Search by username/email. `200 OK`: `[ { id, username, profilePicture, about } ]`

### GET /users/{id}
`200 OK`: public profile.

### PATCH /users/me
Request (any subset): `{ "about": "...", "profilePicture": "key", "username": "..." }`
`200 OK`: updated profile.

### PUT /users/me/avatar  (multipart)
Field `file`. `200 OK`: `{ "profilePicture": "storage-key-or-url" }`

---

## Conversations / Chats

### GET /conversations
List the caller's conversations, ordered by last activity, pinned first.
`200 OK`:
```json
[ { "id": "uuid", "type": "direct", "title": "Trinity",
    "avatar": "key", "lastMessage": { "content": "hey", "type": "text",
    "createdAt": "...", "status": "read" }, "unreadCount": 2,
    "pinned": false, "archived": false, "muted": false,
    "online": true, "lastSeen": "..." } ]
```

### POST /conversations/direct
Create or fetch the 1:1 conversation with a user.
Request: `{ "userId": "uuid" }` → `200 OK` conversation object.

### GET /conversations/{id}/messages?before={cursor}&limit=30
Paginated (cursor = oldest loaded message id). `200 OK`:
```json
{ "messages": [ /* Message DTO */ ], "nextCursor": "uuid|null" }
```

### PATCH /conversations/{id}
Per-user flags: `{ "pinned": true }` / `{ "archived": true }` / `{ "muted": true }`.
`200 OK`.

### POST /conversations/{id}/read
Mark conversation read up to latest. `204 No Content`. (Also emits `MESSAGE_READ`.)

### DELETE /conversations/{id}
Delete chat for the caller. `204 No Content`.

### DELETE /conversations/{id}/messages
Clear conversation for the caller. `204 No Content`.

---

## Messages

Message DTO:
```json
{ "id": "uuid", "conversationId": "uuid", "senderId": "uuid",
  "content": "hi", "type": "text", "status": "delivered",
  "replyTo": { "id": "uuid", "content": "...", "senderId": "uuid" } | null,
  "reactions": [ { "emoji": "❤️", "userId": "uuid" } ],
  "edited": false, "createdAt": "..." }
```

### POST /conversations/{id}/messages
Request: `{ "content": "hi", "type": "text", "replyToId": "uuid|null" }`
`201 Created`: Message DTO. (Realtime: server emits `MESSAGE_RECEIVED`.)

### PATCH /messages/{id}
Edit. Request: `{ "content": "edited text" }` → `200 OK`. Emits `MESSAGE_EDITED`.

### DELETE /messages/{id}?scope=me|everyone
`me` adds a deletion row; `everyone` flips the flag (sender/admin only).
`204 No Content`. Emits `MESSAGE_DELETED` when scope=everyone.

### POST /messages/{id}/reactions
Request: `{ "emoji": "❤️" }` (upsert; same emoji again removes it).
`200 OK`: updated reactions. Emits `MESSAGE_REACTION`.

### POST /messages/{id}/forward
Request: `{ "conversationIds": ["uuid", ...] }` → `201 Created`: `[Message DTO]`.

---

## Groups

### POST /groups  (multipart or json)
Request: `{ "name": "Devs", "description": "...", "memberIds": ["uuid",...] }`
`201 Created`: group + its conversation.

### GET /groups/{id}
`200 OK`: `{ id, name, description, image, creator, members: [{ userId, role }] }`

### PATCH /groups/{id}   (admin only)
`{ "name": "...", "description": "...", "image": "key" }` → `200 OK`.

### POST /groups/{id}/members   (admin only)
`{ "userIds": ["uuid", ...] }` → `200 OK`. Emits system message.

### DELETE /groups/{id}/members/{userId}   (admin only / self = leave)
`204 No Content`.

### POST /groups/{id}/members/{userId}/promote   (admin only)
Promote to admin. `200 OK`.

### DELETE /groups/{id}   (creator only)
`204 No Content`.

---

## Voice messages

### POST /conversations/{id}/voice   (multipart)
Fields: `file` (audio blob), `durationMs`, `waveform` (json array string).
`201 Created`: Message DTO with `type: "voice"` and embedded voice metadata.

### GET /voice/{messageId}/stream
Streams the audio (supports HTTP range requests). `200/206`.

---

## Status code conventions
| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 204 | No Content (delete / read / logout) |
| 400 | Validation error |
| 401 | Unauthenticated / bad token |
| 403 | Authenticated but not allowed (e.g. non-admin) |
| 404 | Resource not found |
| 409 | Conflict (duplicate username/email) |
| 500 | Unhandled server error |
