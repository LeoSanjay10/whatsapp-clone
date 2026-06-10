# Database Design

PostgreSQL. UUID primary keys (`gen_random_uuid()` from `pgcrypto`). All
timestamps `TIMESTAMPTZ`. The canonical DDL lives in
`backend/src/main/resources/db/schema.sql`.

## ER diagram (text)

```
                         ┌───────────────┐
                         │     users     │
                         │ id (PK)       │
                         │ username (UQ) │
                         │ email (UQ)    │
                         │ password      │
                         │ profile_pic   │
                         │ about         │
                         │ last_seen     │
                         │ online_status │
                         │ created_at    │
                         └──────┬────────┘
        ┌───────────────┬──────┴───────┬──────────────┬─────────────┐
        │1:N            │1:N           │1:N           │1:N          │1:N
┌───────▼──────┐ ┌──────▼───────┐ ┌────▼────────┐ ┌───▼──────┐ ┌────▼────────────┐
│ refresh_     │ │ messages     │ │ conversation│ │ groups   │ │ group_members   │
│ tokens       │ │ (sender_id)  │ │ _participants│ │(creator) │ │ (user_id)       │
│ id (PK)      │ │ id (PK)      │ │ id (PK)     │ │ id (PK)  │ │ id (PK)         │
│ user_id (FK) │ │ conversation │ │ conversation│ │ name     │ │ group_id (FK)   │
│ token (UQ)   │ │  _id (FK)    │ │  _id (FK)   │ │ desc     │ │ user_id (FK)    │
│ expires_at   │ │ sender_id FK │ │ user_id (FK)│ │ image    │ │ role(admin/mbr) │
│ revoked      │ │ content      │ │ role        │ │ creator  │ │ joined_at       │
└──────────────┘ │ type         │ │ unread_count│ │  _id (FK)│ └─────────────────┘
                 │ status       │ │ pinned      │ │created_at│
                 │ reply_to(FK↺)│ │ archived    │ └────┬─────┘
                 │ edited       │ │ muted       │      │1:1 (group conv)
                 │ deleted_for_ │ │ last_read_  │      │
                 │  everyone    │ │  msg_id     │ ┌────▼─────────────┐
                 │ created_at   │ └─────────────┘ │ conversations    │
                 └──┬────────┬──┘                 │ id (PK)          │
                    │1:N     │1:1                  │ type(direct/grp) │
        ┌───────────▼──┐ ┌───▼──────────────┐     │ group_id (FK,nul)│
        │message_      │ │ voice_messages   │     │ created_at       │
        │reactions     │ │ id (PK)          │     │ updated_at       │
        │ id (PK)      │ │ message_id (FK)  │     └──────────────────┘
        │ message_id FK│ │ file_key         │
        │ user_id (FK) │ │ duration_ms      │
        │ emoji        │ │ waveform (jsonb) │
        │ created_at   │ │ mime_type        │
        └──────────────┘ └──────────────────┘
```

## Tables

### users
| column | type | notes |
|--------|------|-------|
| id | uuid PK | `gen_random_uuid()` |
| username | varchar(50) | UNIQUE NOT NULL |
| email | varchar(255) | UNIQUE NOT NULL |
| password | varchar(255) | BCrypt hash, NOT NULL |
| profile_picture | varchar(512) | nullable (storage key/URL) |
| about | varchar(255) | default 'Hey there! I am using WhatsApp.' |
| last_seen | timestamptz | nullable |
| online_status | boolean | default false |
| created_at | timestamptz | default now() |

### refresh_tokens
| column | type | notes |
| id | uuid PK |
| user_id | uuid FK → users(id) ON DELETE CASCADE |
| token | varchar(512) | UNIQUE NOT NULL |
| expires_at | timestamptz | NOT NULL |
| revoked | boolean | default false |
| created_at | timestamptz | default now() |
Index: `(user_id)`, `(token)`.

### conversations
Represents both 1:1 (`type='direct'`) and group (`type='group'`) threads.
| id | uuid PK |
| type | varchar(10) | CHECK in ('direct','group') |
| group_id | uuid FK → groups(id) | nullable; set when type='group' |
| created_at / updated_at | timestamptz |

### conversation_participants
Join table holding per-user state for a conversation (read state, pin, archive).
| id | uuid PK |
| conversation_id | uuid FK → conversations(id) ON DELETE CASCADE |
| user_id | uuid FK → users(id) ON DELETE CASCADE |
| role | varchar(10) | for groups: 'admin'/'member' |
| unread_count | int default 0 |
| pinned | boolean default false |
| archived | boolean default false |
| muted | boolean default false |
| last_read_message_id | uuid FK → messages(id) nullable |
Constraint: UNIQUE `(conversation_id, user_id)`. Index `(user_id)`.

### messages
| id | uuid PK |
| conversation_id | uuid FK → conversations(id) ON DELETE CASCADE |
| sender_id | uuid FK → users(id) |
| content | text | nullable for media-only |
| type | varchar(20) | 'text','image','voice','file','system' |
| status | varchar(10) | 'sent','delivered','read' |
| reply_to_id | uuid FK → messages(id) | self-ref, nullable |
| edited | boolean default false |
| deleted_for_everyone | boolean default false |
| created_at | timestamptz default now() |
Indexes: `(conversation_id, created_at)`, `(sender_id)`.

### message_reactions
| id | uuid PK |
| message_id | uuid FK → messages(id) ON DELETE CASCADE |
| user_id | uuid FK → users(id) ON DELETE CASCADE |
| emoji | varchar(16) |
| created_at | timestamptz |
Constraint: UNIQUE `(message_id, user_id)` (one reaction per user per message).

### message_deletions  *(for "delete for me")*
| id | uuid PK |
| message_id | uuid FK → messages(id) ON DELETE CASCADE |
| user_id | uuid FK → users(id) ON DELETE CASCADE |
Constraint: UNIQUE `(message_id, user_id)`. Rows hide a message for one user
without affecting others.

### groups
| id | uuid PK |
| name | varchar(100) NOT NULL |
| description | varchar(512) |
| image | varchar(512) |
| creator_id | uuid FK → users(id) |
| created_at | timestamptz default now() |

### group_members
| id | uuid PK |
| group_id | uuid FK → groups(id) ON DELETE CASCADE |
| user_id | uuid FK → users(id) ON DELETE CASCADE |
| role | varchar(10) | 'admin'/'member' |
| joined_at | timestamptz default now() |
Constraint: UNIQUE `(group_id, user_id)`.

### voice_messages
| id | uuid PK |
| message_id | uuid FK → messages(id) ON DELETE CASCADE |
| file_key | varchar(512) | storage key |
| duration_ms | int |
| waveform | jsonb | array of amplitude samples for the bars |
| mime_type | varchar(50) |
Constraint: UNIQUE `(message_id)`.

## Design notes
- **Direct vs group unified** under `conversations` so the message pipeline,
  read receipts, and realtime fan-out work identically for both.
- **Per-user conversation state** (unread, pin, archive, mute) sits on
  `conversation_participants`, never on the shared `conversations` row.
- **Soft deletes**: "delete for everyone" flips a flag on `messages`;
  "delete for me" adds a `message_deletions` row.
- **Reactions** capped to one emoji per user per message by the unique key;
  changing a reaction is an upsert.
