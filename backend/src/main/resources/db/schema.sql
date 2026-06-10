-- WhatsApp Clone — PostgreSQL schema
-- [COMPLETE] Canonical DDL. Run against an empty `whatsapp_clone` database.
-- In dev you may instead let Hibernate create tables (ddl-auto: update).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------- users
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username        VARCHAR(50)  NOT NULL UNIQUE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password        VARCHAR(255) NOT NULL,
    profile_picture VARCHAR(512),
    about           VARCHAR(255) DEFAULT 'Hey there! I am using WhatsApp.',
    last_seen       TIMESTAMPTZ,
    online_status   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- -------------------------------------------------------- refresh_tokens
CREATE TABLE refresh_tokens (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token      VARCHAR(512) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ  NOT NULL,
    revoked    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);

-- --------------------------------------------------------------- groups
CREATE TABLE groups (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(100) NOT NULL,
    description VARCHAR(512),
    image       VARCHAR(512),
    creator_id  UUID NOT NULL REFERENCES users(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE group_members (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id  UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role      VARCHAR(10) NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (group_id, user_id)
);

-- -------------------------------------------------------- conversations
CREATE TABLE conversations (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type       VARCHAR(10) NOT NULL CHECK (type IN ('direct','group')),
    group_id   UUID REFERENCES groups(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ------------------------------------------------------------- messages
CREATE TABLE messages (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id      UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id            UUID NOT NULL REFERENCES users(id),
    content              TEXT,
    type                 VARCHAR(20) NOT NULL DEFAULT 'text'
                            CHECK (type IN ('text','image','voice','file','system')),
    status               VARCHAR(10) NOT NULL DEFAULT 'sent'
                            CHECK (status IN ('sent','delivered','read')),
    reply_to_id          UUID REFERENCES messages(id),
    edited               BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_for_everyone BOOLEAN NOT NULL DEFAULT FALSE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_messages_conversation_time ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_messages_sender ON messages(sender_id);

-- per-user conversation state (read state, pin, archive, mute)
CREATE TABLE conversation_participants (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id      UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role                 VARCHAR(10) NOT NULL DEFAULT 'member',
    unread_count         INT NOT NULL DEFAULT 0,
    pinned               BOOLEAN NOT NULL DEFAULT FALSE,
    archived             BOOLEAN NOT NULL DEFAULT FALSE,
    muted                BOOLEAN NOT NULL DEFAULT FALSE,
    last_read_message_id UUID REFERENCES messages(id),
    UNIQUE (conversation_id, user_id)
);
CREATE INDEX idx_participants_user ON conversation_participants(user_id);

-- ---------------------------------------------------- message_reactions
CREATE TABLE message_reactions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    emoji      VARCHAR(16) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (message_id, user_id)
);

-- ---------------------------------------------------- message_deletions  (delete for me)
CREATE TABLE message_deletions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (message_id, user_id)
);

-- -------------------------------------------------------- voice_messages
CREATE TABLE voice_messages (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id  UUID NOT NULL UNIQUE REFERENCES messages(id) ON DELETE CASCADE,
    file_key    VARCHAR(512) NOT NULL,
    duration_ms INT NOT NULL,
    waveform    JSONB,
    mime_type   VARCHAR(50) NOT NULL DEFAULT 'audio/webm'
);
