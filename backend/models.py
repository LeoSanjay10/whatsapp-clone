import uuid
from datetime import datetime
from sqlalchemy import (
    Column,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Text,
    Integer,
    func,
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.types import TypeDecorator, CHAR
from backend.db import Base


def _is_postgres(dialect_name: str) -> bool:
    return dialect_name == 'postgresql'


class GUID(TypeDecorator):
    impl = CHAR
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if _is_postgres(dialect.name):
            return dialect.type_descriptor(PG_UUID(as_uuid=True))
        return dialect.type_descriptor(CHAR(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if _is_postgres(dialect.name):
            return value if isinstance(value, uuid.UUID) else uuid.UUID(str(value))
        if isinstance(value, uuid.UUID):
            return str(value)
        return str(uuid.UUID(str(value)))

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        return value if isinstance(value, uuid.UUID) else uuid.UUID(value)


class User(Base):
    __tablename__ = 'users'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    username = Column(String(50), nullable=False, unique=True)
    email = Column(String(255), nullable=False, unique=True)
    password = Column(String(255), nullable=False)
    profile_picture = Column(String(512), nullable=True)
    about = Column(String(255), nullable=True, default='Hey there! I am using WhatsApp.')
    last_seen = Column(DateTime, nullable=True)
    online_status = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    refresh_tokens = relationship('RefreshToken', back_populates='user', cascade='all, delete-orphan')
    participants = relationship('ConversationParticipant', back_populates='user', cascade='all, delete-orphan')
    messages = relationship('Message', back_populates='sender', cascade='all, delete-orphan')


class RefreshToken(Base):
    __tablename__ = 'refresh_tokens'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    token = Column(String(512), nullable=False, unique=True)
    expires_at = Column(DateTime, nullable=False)
    revoked = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    user = relationship('User', back_populates='refresh_tokens')


class Group(Base):
    __tablename__ = 'groups'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(String(500), nullable=True)
    avatar = Column(String(512), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    conversations = relationship('Conversation', back_populates='group', cascade='all, delete-orphan')


class Conversation(Base):
    __tablename__ = 'conversations'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    type = Column(String(10), nullable=False)
    group_id = Column(GUID(), ForeignKey('groups.id'), nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    group = relationship('Group', back_populates='conversations')

    participants = relationship('ConversationParticipant', back_populates='conversation', cascade='all, delete-orphan')
    messages = relationship('Message', back_populates='conversation', cascade='all, delete-orphan')


class ConversationParticipant(Base):
    __tablename__ = 'conversation_participants'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(GUID(), ForeignKey('conversations.id', ondelete='CASCADE'), nullable=False)
    user_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    role = Column(String(10), nullable=False, default='member')
    unread_count = Column(Integer, nullable=False, default=0)
    pinned = Column(Boolean, nullable=False, default=False)
    archived = Column(Boolean, nullable=False, default=False)
    muted = Column(Boolean, nullable=False, default=False)
    is_favourite = Column(Boolean, nullable=False, default=False)
    last_read_message_id = Column(GUID(), ForeignKey('messages.id'), nullable=True)

    conversation = relationship('Conversation', back_populates='participants')
    user = relationship('User', back_populates='participants')


class Message(Base):
    __tablename__ = 'messages'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(GUID(), ForeignKey('conversations.id', ondelete='CASCADE'), nullable=False)
    sender_id = Column(GUID(), ForeignKey('users.id'), nullable=False)
    content = Column(Text, nullable=True)
    type = Column(String(20), nullable=False, default='text')
    status = Column(String(10), nullable=False, default='sent')
    reply_to_id = Column(GUID(), ForeignKey('messages.id'), nullable=True)
    edited = Column(Boolean, nullable=False, default=False)
    is_forwarded = Column(Boolean, nullable=False, default=False)
    deleted_for_everyone = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    conversation = relationship('Conversation', back_populates='messages')
    sender = relationship('User', back_populates='messages')
    reply_to = relationship(
        'Message',
        foreign_keys='[Message.reply_to_id]',
        primaryjoin='Message.reply_to_id == Message.id',
        uselist=False,
    )


class StarredMessage(Base):
    __tablename__ = 'starred_messages'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    message_id = Column(GUID(), ForeignKey('messages.id', ondelete='CASCADE'), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    message = relationship('Message', foreign_keys=[message_id])


class Status(Base):
    __tablename__ = 'statuses'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    content_type = Column(String(10), nullable=False)  # text | image | video
    text_content = Column(String(700), nullable=True)
    media_url = Column(String(512), nullable=True)
    bg_color = Column(String(20), nullable=False, default='#1f2c33')
    caption = Column(String(300), nullable=True)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    user = relationship('User', foreign_keys=[user_id])
    views = relationship('StatusView', back_populates='status', cascade='all, delete-orphan')


class StatusView(Base):
    __tablename__ = 'status_views'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    status_id = Column(GUID(), ForeignKey('statuses.id', ondelete='CASCADE'), nullable=False)
    viewer_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    viewed_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    status = relationship('Status', back_populates='views')


class BlockedUser(Base):
    __tablename__ = 'blocked_users'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    blocker_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    blocked_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    blocked_user = relationship('User', foreign_keys=[blocked_id])


class CallRecord(Base):
    __tablename__ = 'call_records'

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    caller_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    callee_id = Column(GUID(), ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    type = Column(String(10), nullable=False)           # 'audio' | 'video'
    status = Column(String(10), nullable=False, default='initiated')  # 'answered' | 'missed' | 'declined'
    duration_seconds = Column(Integer, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    caller = relationship('User', foreign_keys=[caller_id])
    callee = relationship('User', foreign_keys=[callee_id])
