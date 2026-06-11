import os
import secrets
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from jose import JWTError, jwt
import bcrypt
from sqlalchemy import and_, delete as sql_delete, func, or_, select, update as sql_update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from backend.broker import broker
from backend.db import AsyncSessionLocal
from backend.models import (BlockedUser, CallRecord, Conversation, ConversationParticipant,
                             Group, Message, RefreshToken, StarredMessage, Status, StatusView, User)
from backend.schemas import (AuthResponse, CallRecordDto, ConversationDto, CreateStatusRequest,
                             LoginRequest, MessageDto, RegisterRequest, RefreshRequest,
                             LogoutRequest, StatusDto, TokenResponse, UpdateProfileRequest,
                             UserDto)

JWT_SECRET = os.getenv('JWT_SECRET', 'change-me-to-a-long-random-base64-secret')
ACCESS_TOKEN_TTL_MS = int(os.getenv('ACCESS_TOKEN_TTL_MS', '900000'))
REFRESH_TOKEN_TTL_MS = int(os.getenv('REFRESH_TOKEN_TTL_MS', '604800000'))
ALGORITHM = 'HS256'

_cors_origins = os.getenv('CORS_ORIGINS', 'http://localhost:5173').split(',')
VOICE_UPLOAD_DIR = Path(__file__).parent / 'uploads' / 'voice'
VOICE_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MEDIA_UPLOAD_DIR = Path(__file__).parent / 'uploads' / 'media'
MEDIA_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
AVATAR_UPLOAD_DIR = Path(__file__).parent / 'uploads' / 'avatars'
AVATAR_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
DOCUMENT_UPLOAD_DIR = Path(__file__).parent / 'uploads' / 'documents'
DOCUMENT_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session


def create_access_token(subject: str) -> str:
    expires = datetime.utcnow() + timedelta(milliseconds=ACCESS_TOKEN_TTL_MS)
    payload = {'sub': subject, 'exp': expires}
    return jwt.encode(payload, JWT_SECRET, algorithm=ALGORITHM)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode('utf-8'), hashed.encode('utf-8'))
    except (ValueError, TypeError):
        return False


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


async def get_current_user(request: Request, db: AsyncSession = Depends(get_db)) -> User:
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Missing or invalid authorization header')
    token = auth_header[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        user_id = payload.get('sub')
        if not user_id:
            raise JWTError('Missing subject')
    except JWTError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Invalid or expired access token')
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Invalid token subject')
    user = await db.get(User, user_uuid)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'User not found')
    return user


def user_to_dto(user: User) -> UserDto:
    return UserDto(
        id=user.id, username=user.username, email=user.email,
        profilePicture=user.profile_picture, about=user.about,
        onlineStatus=user.online_status, lastSeen=user.last_seen,
    )


def message_to_dto(
    message: Message,
    temp_id: Optional[str] = None,
    starred: bool = False,
    reply_to_msg: Optional[Message] = None,
) -> MessageDto:
    reply_content = reply_sender = reply_type = None
    if reply_to_msg and not reply_to_msg.deleted_for_everyone:
        reply_content = reply_to_msg.content
        reply_type = reply_to_msg.type
        try:
            reply_sender = reply_to_msg.sender.username
        except Exception:
            reply_sender = None

    return MessageDto(
        id=message.id, conversationId=message.conversation_id,
        senderId=message.sender_id, senderName=message.sender.username,
        content=None if message.deleted_for_everyone else message.content,
        type=message.type, status=message.status, replyToId=message.reply_to_id,
        replyToContent=reply_content, replyToSenderName=reply_sender, replyToType=reply_type,
        starred=starred,
        edited=message.edited,
        isForwarded=bool(getattr(message, 'is_forwarded', False)),
        createdAt=message.created_at, tempId=temp_id,
    )


def conversation_to_dto(
    conversation: Conversation,
    participant: ConversationParticipant,
    other_user: Optional[User],
    last_message: Optional[Message],
    group: Optional[Group] = None,
    members: Optional[List[User]] = None,
) -> ConversationDto:
    if conversation.type == 'group' and group:
        title, avatar_url, group_desc = group.name, group.avatar, group.description
        online, last_seen = False, None
    else:
        title = other_user.username if other_user else 'Unknown'
        avatar_url = other_user.profile_picture if other_user else None
        group_desc = None
        online = other_user.online_status if other_user else False
        last_seen = other_user.last_seen if other_user else None

    return ConversationDto(
        id=conversation.id, type=conversation.type, title=title,
        avatar=avatar_url, online=online, lastSeen=last_seen,
        lastMessage=message_to_dto(last_message) if last_message else None,
        unreadCount=participant.unread_count, pinned=participant.pinned,
        muted=participant.muted,
        archived=participant.archived,
        isFavourite=bool(getattr(participant, 'is_favourite', False)),
        otherUser=user_to_dto(other_user) if other_user else None,
        members=[user_to_dto(m) for m in members] if members is not None else None,
        groupDescription=group_desc,
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'status': exc.status_code,
            'error': exc.detail if isinstance(exc.detail, str) else 'HTTP Error',
            'message': exc.detail,
            'path': request.url.path,
        },
    )


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

@app.post('/api/auth/register', response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(req: RegisterRequest, db: AsyncSession = Depends(get_db)) -> AuthResponse:
    existing = await db.execute(
        select(User).where(or_(User.email == req.email, User.username == req.username))
    )
    if existing.scalars().first():
        raise HTTPException(status.HTTP_409_CONFLICT, 'Username or email already in use')
    user = User(username=req.username, email=req.email, password=hash_password(req.password))
    db.add(user)
    await db.commit()
    await db.refresh(user)
    access_token = create_access_token(str(user.id))
    refresh_token = secrets.token_urlsafe(48)
    db.add(RefreshToken(user_id=user.id, token=refresh_token,
                        expires_at=datetime.utcnow() + timedelta(milliseconds=REFRESH_TOKEN_TTL_MS)))
    await db.commit()
    return AuthResponse(user=user_to_dto(user), accessToken=access_token, refreshToken=refresh_token)


@app.post('/api/auth/login', response_model=AuthResponse)
async def login(req: LoginRequest, db: AsyncSession = Depends(get_db)) -> AuthResponse:
    result = await db.execute(select(User).where(User.email == req.email))
    user = result.scalars().first()
    if user is None or not verify_password(req.password, user.password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Invalid email or password')
    access_token = create_access_token(str(user.id))
    refresh_token = secrets.token_urlsafe(48)
    db.add(RefreshToken(user_id=user.id, token=refresh_token,
                        expires_at=datetime.utcnow() + timedelta(milliseconds=REFRESH_TOKEN_TTL_MS)))
    await db.commit()
    return AuthResponse(user=user_to_dto(user), accessToken=access_token, refreshToken=refresh_token)


@app.post('/api/auth/refresh', response_model=TokenResponse)
async def refresh(req: RefreshRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    result = await db.execute(select(RefreshToken).where(RefreshToken.token == req.refreshToken))
    token = result.scalars().first()
    if token is None or token.revoked or token.expires_at < datetime.utcnow():
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, 'Invalid refresh token')
    token.revoked = True
    await db.commit()
    access_token = create_access_token(str(token.user_id))
    new_refresh = secrets.token_urlsafe(48)
    db.add(RefreshToken(user_id=token.user_id, token=new_refresh,
                        expires_at=datetime.utcnow() + timedelta(milliseconds=REFRESH_TOKEN_TTL_MS)))
    await db.commit()
    return TokenResponse(accessToken=access_token, refreshToken=new_refresh)


@app.post('/api/auth/logout', status_code=status.HTTP_204_NO_CONTENT)
async def logout(req: LogoutRequest, db: AsyncSession = Depends(get_db)) -> None:
    result = await db.execute(select(RefreshToken).where(RefreshToken.token == req.refreshToken))
    token = result.scalars().first()
    if token:
        token.revoked = True
        await db.commit()


@app.get('/api/auth/me', response_model=UserDto)
async def me(current_user: User = Depends(get_current_user)) -> UserDto:
    return user_to_dto(current_user)


@app.patch('/api/auth/me', response_model=UserDto)
async def update_profile(
    body: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserDto:
    if body.about is not None:
        current_user.about = body.about
    if body.username is not None:
        clash = await db.execute(
            select(User).where(User.username == body.username, User.id != current_user.id)
        )
        if clash.scalars().first():
            raise HTTPException(status.HTTP_409_CONFLICT, 'Username already taken')
        current_user.username = body.username
    if body.email is not None:
        clash = await db.execute(
            select(User).where(User.email == body.email, User.id != current_user.id)
        )
        if clash.scalars().first():
            raise HTTPException(status.HTTP_409_CONFLICT, 'Email already in use')
        current_user.email = body.email
    if body.remove_picture:
        current_user.profile_picture = None
    await db.commit()
    await db.refresh(current_user)
    return user_to_dto(current_user)


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------

@app.get('/api/users/search', response_model=List[UserDto])
async def search_users(
    q: str = '',
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[UserDto]:
    query = select(User).where(
        and_(
            or_(User.username.ilike(f'%{q}%'), User.email.ilike(f'%{q}%')),
            User.id != current_user.id,
        )
    ).limit(20)
    result = await db.execute(query)
    return [user_to_dto(u) for u in result.scalars().all()]


@app.get('/api/users/blocked', response_model=List[UserDto])
async def list_blocked_users(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[UserDto]:
    result = await db.execute(
        select(BlockedUser)
        .where(BlockedUser.blocker_id == current_user.id)
        .options(selectinload(BlockedUser.blocked_user))
    )
    return [user_to_dto(b.blocked_user) for b in result.scalars().all() if b.blocked_user]


@app.post('/api/users/{user_id}/block', status_code=status.HTTP_200_OK)
async def block_user(
    user_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    if user_id == current_user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Cannot block yourself')
    existing = await db.execute(
        select(BlockedUser).where(
            BlockedUser.blocker_id == current_user.id,
            BlockedUser.blocked_id == user_id,
        )
    )
    if not existing.scalars().first():
        db.add(BlockedUser(blocker_id=current_user.id, blocked_id=user_id))
        await db.commit()
    return {'blocked': True, 'userId': str(user_id)}


@app.delete('/api/users/{user_id}/block', status_code=status.HTTP_200_OK)
async def unblock_user(
    user_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    result = await db.execute(
        select(BlockedUser).where(
            BlockedUser.blocker_id == current_user.id,
            BlockedUser.blocked_id == user_id,
        )
    )
    blocked = result.scalars().first()
    if blocked:
        await db.delete(blocked)
        await db.commit()
    return {'blocked': False, 'userId': str(user_id)}


@app.get('/api/users/{user_id}', response_model=UserDto)
async def get_user(user_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> UserDto:
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'User not found')
    return user_to_dto(user)


# ---------------------------------------------------------------------------
# Conversations (helpers)
# ---------------------------------------------------------------------------

async def find_direct_conversation(db: AsyncSession, user_id: uuid.UUID, other_id: uuid.UUID) -> Optional[Conversation]:
    participant_ids = select(ConversationParticipant.conversation_id).where(
        ConversationParticipant.user_id.in_([user_id, other_id])
    ).group_by(ConversationParticipant.conversation_id).having(func.count() == 2).subquery()
    result = await db.execute(
        select(Conversation).where(
            Conversation.id.in_(participant_ids),
            Conversation.type == 'direct',
        )
    )
    return result.scalars().first()


async def load_conversation_participant(
    db: AsyncSession, conversation_id: uuid.UUID, user_id: uuid.UUID
) -> ConversationParticipant:
    result = await db.execute(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user_id,
        )
    )
    participant = result.scalars().first()
    if participant is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Not a participant')
    return participant


async def load_last_message(db: AsyncSession, conversation_id: uuid.UUID) -> Optional[Message]:
    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .options(selectinload(Message.sender))
        .order_by(Message.created_at.desc())
        .limit(1)
    )
    return result.scalars().first()


# ---------------------------------------------------------------------------
# Conversations
# ---------------------------------------------------------------------------

@app.get('/api/conversations', response_model=List[ConversationDto])
async def list_conversations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[ConversationDto]:
    result = await db.execute(
        select(ConversationParticipant)
        .where(ConversationParticipant.user_id == current_user.id)
        .options(selectinload(ConversationParticipant.conversation))
    )
    participants = result.scalars().all()
    conversations: List[ConversationDto] = []

    for participant in participants:
        conversation = participant.conversation
        group: Optional[Group] = None
        members: Optional[List[User]] = None

        if conversation.type == 'direct':
            r2 = await db.execute(
                select(ConversationParticipant)
                .where(
                    ConversationParticipant.conversation_id == conversation.id,
                    ConversationParticipant.user_id != current_user.id,
                )
                .options(selectinload(ConversationParticipant.user))
            )
            op = r2.scalars().first()
            other_user = op.user if op else None
        else:
            other_user = None
            if conversation.group_id:
                group = await db.get(Group, conversation.group_id)
                if group:
                    mp_r = await db.execute(
                        select(ConversationParticipant)
                        .where(ConversationParticipant.conversation_id == conversation.id)
                        .options(selectinload(ConversationParticipant.user))
                    )
                    members = [p.user for p in mp_r.scalars().all() if p.user]

        last_message = await load_last_message(db, conversation.id)
        conversations.append(conversation_to_dto(
            conversation, participant, other_user, last_message,
            group=group, members=members,
        ))

    conversations.sort(
        key=lambda c: c.lastMessage.createdAt if c.lastMessage else datetime.fromtimestamp(0),
        reverse=True,
    )
    return conversations


@app.post('/api/conversations/direct', response_model=ConversationDto)
async def create_direct_conversation(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationDto:
    other_id = body.get('userId')
    if not other_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'userId is required')
    try:
        other_uuid = uuid.UUID(str(other_id))
    except ValueError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'userId must be a valid UUID')
    if other_uuid == current_user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Cannot create conversation with yourself')

    other_user = await db.get(User, other_uuid)
    if other_user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'User not found')

    existing = await find_direct_conversation(db, current_user.id, other_uuid)
    if existing is not None:
        participant = await load_conversation_participant(db, existing.id, current_user.id)
        last_message = await load_last_message(db, existing.id)
        r = await db.execute(
            select(ConversationParticipant)
            .where(
                ConversationParticipant.conversation_id == existing.id,
                ConversationParticipant.user_id != current_user.id,
            )
            .options(selectinload(ConversationParticipant.user))
        )
        op = r.scalars().first()
        return conversation_to_dto(existing, participant, op.user if op else None, last_message)

    conversation = Conversation(type='direct')
    db.add(conversation)
    await db.flush()
    db.add_all([
        ConversationParticipant(conversation_id=conversation.id, user_id=current_user.id),
        ConversationParticipant(conversation_id=conversation.id, user_id=other_uuid),
    ])
    await db.commit()
    await db.refresh(conversation)
    participant = await load_conversation_participant(db, conversation.id, current_user.id)
    return conversation_to_dto(conversation, participant, other_user, None)


@app.post('/api/conversations/{conversation_id}/mute', status_code=status.HTTP_200_OK)
async def toggle_mute(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    participant = await load_conversation_participant(db, conversation_id, current_user.id)
    participant.muted = not participant.muted
    await db.commit()
    return {'muted': participant.muted}


@app.post('/api/conversations/{conversation_id}/pin', status_code=status.HTTP_200_OK)
async def toggle_pin(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    participant = await load_conversation_participant(db, conversation_id, current_user.id)
    participant.pinned = not participant.pinned
    await db.commit()
    return {'pinned': participant.pinned}


@app.post('/api/conversations/{conversation_id}/archive', status_code=status.HTTP_200_OK)
async def toggle_archive(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    participant = await load_conversation_participant(db, conversation_id, current_user.id)
    participant.archived = not participant.archived
    await db.commit()
    return {'archived': participant.archived}


@app.post('/api/conversations/{conversation_id}/favourite', status_code=status.HTTP_200_OK)
async def toggle_favourite(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    participant = await load_conversation_participant(db, conversation_id, current_user.id)
    participant.is_favourite = not participant.is_favourite
    await db.commit()
    return {'isFavourite': participant.is_favourite}


@app.post('/api/conversations/{conversation_id}/mark-unread', status_code=status.HTTP_200_OK)
async def mark_unread(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    participant = await load_conversation_participant(db, conversation_id, current_user.id)
    participant.unread_count = 1
    await db.commit()
    return {'unreadCount': 1}


@app.delete('/api/conversations/{conversation_id}/messages', status_code=status.HTTP_200_OK)
async def clear_chat(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    await load_conversation_participant(db, conversation_id, current_user.id)
    # Null FK references before deleting to avoid constraint violations
    await db.execute(
        sql_update(ConversationParticipant)
        .where(ConversationParticipant.conversation_id == conversation_id)
        .values(last_read_message_id=None)
    )
    await db.execute(
        sql_update(Message)
        .where(Message.conversation_id == conversation_id)
        .values(reply_to_id=None)
    )
    await db.execute(sql_delete(Message).where(Message.conversation_id == conversation_id))
    await db.commit()
    return {'cleared': True}


@app.delete('/api/conversations/{conversation_id}', status_code=status.HTTP_200_OK)
async def delete_conversation(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    participant = await load_conversation_participant(db, conversation_id, current_user.id)
    await db.delete(participant)
    await db.commit()
    return {'deleted': True}


@app.get('/api/conversations/{conversation_id}/messages', response_model=List[MessageDto])
async def get_messages(
    conversation_id: uuid.UUID,
    before: Optional[uuid.UUID] = None,
    limit: int = 30,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[MessageDto]:
    await load_conversation_participant(db, conversation_id, current_user.id)
    query = (
        select(Message)
        .where(Message.conversation_id == conversation_id)
        .options(selectinload(Message.sender))
    )
    if before is not None:
        pivot = await db.get(Message, before)
        if pivot is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, 'Message not found')
        query = query.where(Message.created_at < pivot.created_at)
    query = query.order_by(Message.created_at.desc()).limit(limit)
    result = await db.execute(query)
    messages_list = list(reversed(result.scalars().all()))

    # Load reply-to messages in one IN query (avoids fragile self-referential selectinload)
    reply_ids = [m.reply_to_id for m in messages_list if m.reply_to_id]
    reply_map: Dict[str, Message] = {}
    if reply_ids:
        rr = await db.execute(
            select(Message).where(Message.id.in_(reply_ids)).options(selectinload(Message.sender))
        )
        reply_map = {str(rm.id): rm for rm in rr.scalars().all()}

    # Starred IDs for current user
    starred_r = await db.execute(
        select(StarredMessage.message_id).where(
            StarredMessage.user_id == current_user.id,
            StarredMessage.message_id.in_([m.id for m in messages_list]),
        )
    )
    starred_ids = {str(sid) for sid in starred_r.scalars().all()}

    return [
        message_to_dto(
            m,
            starred=str(m.id) in starred_ids,
            reply_to_msg=reply_map.get(str(m.reply_to_id)) if m.reply_to_id else None,
        )
        for m in messages_list
    ]


@app.get('/api/conversations/{conversation_id}/media', response_model=List[MessageDto])
async def get_conversation_media(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[MessageDto]:
    await load_conversation_participant(db, conversation_id, current_user.id)
    result = await db.execute(
        select(Message)
        .where(
            Message.conversation_id == conversation_id,
            Message.type.in_(['image', 'video']),
            Message.deleted_for_everyone == False,
        )
        .options(selectinload(Message.sender))
        .order_by(Message.created_at.desc())
        .limit(200)
    )
    return [message_to_dto(m) for m in result.scalars().all()]


@app.get('/api/conversations/{conversation_id}/starred', response_model=List[MessageDto])
async def get_starred_messages(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[MessageDto]:
    await load_conversation_participant(db, conversation_id, current_user.id)
    result = await db.execute(
        select(Message)
        .join(StarredMessage, StarredMessage.message_id == Message.id)
        .where(
            Message.conversation_id == conversation_id,
            StarredMessage.user_id == current_user.id,
        )
        .options(selectinload(Message.sender))
        .order_by(Message.created_at.desc())
    )
    msgs = result.scalars().all()
    reply_ids = [m.reply_to_id for m in msgs if m.reply_to_id]
    reply_map: Dict[str, Message] = {}
    if reply_ids:
        rr = await db.execute(
            select(Message).where(Message.id.in_(reply_ids)).options(selectinload(Message.sender))
        )
        reply_map = {str(rm.id): rm for rm in rr.scalars().all()}
    return [
        message_to_dto(m, starred=True, reply_to_msg=reply_map.get(str(m.reply_to_id)) if m.reply_to_id else None)
        for m in msgs
    ]


@app.post('/api/conversations/{conversation_id}/read', status_code=status.HTTP_204_NO_CONTENT)
async def mark_read(
    conversation_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    participant = await load_conversation_participant(db, conversation_id, current_user.id)
    participant.unread_count = 0
    last_message = await load_last_message(db, conversation_id)
    if last_message:
        participant.last_read_message_id = last_message.id

    # Mark all unread messages sent by others as 'read' and notify their senders
    unread_res = await db.execute(
        select(Message).where(
            Message.conversation_id == conversation_id,
            Message.sender_id != current_user.id,
            Message.status != 'read',
            Message.deleted_for_everyone == False,
        )
    )
    unread_msgs = unread_res.scalars().all()
    sender_to_msgs: dict = {}
    for msg in unread_msgs:
        msg.status = 'read'
        sender_id = str(msg.sender_id)
        sender_to_msgs.setdefault(sender_id, []).append(str(msg.id))

    await db.commit()

    # Broadcast MESSAGE_STATUS to each sender via their personal topic
    for sender_id, msg_ids in sender_to_msgs.items():
        await broker.broadcast(
            f'/topic/user.{sender_id}',
            {
                'event': 'MESSAGE_STATUS',
                'payload': {
                    'conversationId': str(conversation_id),
                    'messageIds': msg_ids,
                    'status': 'read',
                },
            },
        )


# ---------------------------------------------------------------------------
# Messages
# ---------------------------------------------------------------------------

@app.post('/api/conversations/{conversation_id}/messages', response_model=MessageDto, status_code=status.HTTP_201_CREATED)
async def send_message(
    conversation_id: uuid.UUID,
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MessageDto:
    await load_conversation_participant(db, conversation_id, current_user.id)
    content = body.get('content')
    if content is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'content is required')
    message_type = body.get('type', 'text')
    temp_id = body.get('tempId')
    reply_to_id = body.get('replyToId')
    is_forwarded = bool(body.get('isForwarded', False))

    reply_to_uuid = uuid.UUID(str(reply_to_id)) if reply_to_id else None

    # Load reply-to message before flush so we can include its data in the DTO
    reply_to_msg = None
    if reply_to_uuid:
        rt_r = await db.execute(
            select(Message).where(Message.id == reply_to_uuid).options(selectinload(Message.sender))
        )
        reply_to_msg = rt_r.scalars().first()

    message = Message(
        conversation_id=conversation_id,
        sender_id=current_user.id,
        content=content,
        type=message_type,
        status='sent',
        reply_to_id=reply_to_uuid,
        is_forwarded=is_forwarded,
    )
    db.add(message)
    conversation = await db.get(Conversation, conversation_id)
    conversation.updated_at = datetime.utcnow()
    await db.flush()
    other_participants = await db.execute(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id != current_user.id,
        )
    )
    for other in other_participants.scalars().all():
        other.unread_count += 1
    await db.commit()
    await db.refresh(message)

    dto = message_to_dto(message, temp_id=temp_id, reply_to_msg=reply_to_msg)
    # message_to_dto uses message.sender which isn't loaded after refresh — set manually
    dto = MessageDto(
        id=message.id, conversationId=message.conversation_id,
        senderId=message.sender_id, senderName=current_user.username,
        content=message.content, type=message.type, status=message.status,
        replyToId=message.reply_to_id,
        replyToContent=dto.replyToContent, replyToSenderName=dto.replyToSenderName,
        replyToType=dto.replyToType,
        edited=message.edited,
        isForwarded=is_forwarded,
        createdAt=message.created_at, tempId=temp_id,
    )

    # Upgrade to 'delivered' if ANY recipient is currently connected
    other_user_ids = [str(p.user_id) for p in (await db.execute(
        select(ConversationParticipant).where(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id != current_user.id,
        )
    )).scalars().all()]

    if any(broker.is_user_online(uid) for uid in other_user_ids):
        message.status = 'delivered'
        await db.commit()
        dto = MessageDto(
            id=dto.id, conversationId=dto.conversationId,
            senderId=dto.senderId, senderName=dto.senderName,
            content=dto.content, type=dto.type, status='delivered',
            replyToId=dto.replyToId,
            replyToContent=dto.replyToContent, replyToSenderName=dto.replyToSenderName,
            replyToType=dto.replyToType,
            edited=dto.edited, isForwarded=dto.isForwarded,
            createdAt=dto.createdAt, tempId=dto.tempId,
        )

    await broker.broadcast(
        f'/topic/conversation.{conversation_id}',
        {
            'event': 'MESSAGE_RECEIVED',
            'payload': {
                'id': str(dto.id), 'conversationId': str(dto.conversationId),
                'senderId': str(dto.senderId), 'senderName': dto.senderName,
                'content': dto.content, 'type': dto.type, 'status': dto.status,
                'replyToId': str(dto.replyToId) if dto.replyToId else None,
                'replyToContent': dto.replyToContent,
                'replyToSenderName': dto.replyToSenderName,
                'replyToType': dto.replyToType,
                'edited': dto.edited,
                'isForwarded': dto.isForwarded,
                'createdAt': dto.createdAt.isoformat() + 'Z',
                'tempId': dto.tempId,
            },
        },
    )
    return dto


@app.post('/api/messages/{message_id}/poll/vote', status_code=status.HTTP_200_OK)
async def vote_on_poll(
    message_id: uuid.UUID,
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    import json as _json
    res = await db.execute(
        select(Message).where(Message.id == message_id).options(selectinload(Message.sender))
    )
    message = res.scalars().first()
    if not message:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Message not found')
    if message.type != 'poll':
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Not a poll message')

    option_index = body.get('optionIndex')
    if option_index is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'optionIndex required')

    try:
        poll_data = _json.loads(message.content or '{}')
    except Exception:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Invalid poll data')

    votes = poll_data.get('votes', {})
    allow_multiple = poll_data.get('allowMultiple', False)
    uid = str(current_user.id)

    current = votes.get(uid, [])
    if not isinstance(current, list):
        current = [current]  # migrate old single-value format

    if allow_multiple:
        if option_index in current:
            current = [i for i in current if i != option_index]
        else:
            current = current + [option_index]
        if current:
            votes[uid] = current
        else:
            votes.pop(uid, None)
    else:
        if current == [option_index]:
            votes.pop(uid, None)
        else:
            votes[uid] = [option_index]

    poll_data['votes'] = votes
    message.content = _json.dumps(poll_data)
    await db.commit()

    await broker.broadcast(
        f'/topic/conversation.{message.conversation_id}',
        {
            'event': 'POLL_UPDATED',
            'payload': {
                'id': str(message.id),
                'conversationId': str(message.conversation_id),
                'content': message.content,
            },
        },
    )
    return {'content': message.content}


@app.patch('/api/messages/{message_id}')
async def edit_message(message_id: uuid.UUID) -> JSONResponse:
    return JSONResponse(status_code=501, content={'message': 'Not implemented'})


@app.delete('/api/messages/{message_id}', status_code=status.HTTP_200_OK)
async def delete_message(
    message_id: uuid.UUID,
    scope: str = 'me',
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    res = await db.execute(
        select(Message).where(Message.id == message_id).options(selectinload(Message.sender))
    )
    message = res.scalars().first()
    if not message:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Message not found')

    # Only the sender can delete for everyone
    if scope == 'everyone' and message.sender_id != current_user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Only the sender can delete for everyone')

    if scope == 'everyone':
        message.deleted_for_everyone = True
        message.content = None
        await db.commit()
        await broker.broadcast(
            f'/topic/conversation.{message.conversation_id}',
            {
                'event': 'MESSAGE_DELETED',
                'payload': {
                    'messageId': str(message.id),
                    'conversationId': str(message.conversation_id),
                    'scope': 'everyone',
                },
            },
        )
        return {'scope': 'everyone', 'messageId': str(message.id)}
    else:
        # "Delete for me" — just remove from this user's view; no broadcast needed
        await db.commit()
        return {'scope': 'me', 'messageId': str(message.id)}


@app.post('/api/messages/{message_id}/star')
async def star_message(
    message_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    existing = await db.execute(
        select(StarredMessage).where(
            StarredMessage.user_id == current_user.id,
            StarredMessage.message_id == message_id,
        )
    )
    if not existing.scalars().first():
        db.add(StarredMessage(user_id=current_user.id, message_id=message_id))
        await db.commit()
    return {'starred': True}


@app.delete('/api/messages/{message_id}/star')
async def unstar_message(
    message_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    result = await db.execute(
        select(StarredMessage).where(
            StarredMessage.user_id == current_user.id,
            StarredMessage.message_id == message_id,
        )
    )
    star = result.scalars().first()
    if star:
        await db.delete(star)
        await db.commit()
    return {'starred': False}


@app.post('/api/messages/{message_id}/reactions')
async def react_message(message_id: uuid.UUID) -> JSONResponse:
    return JSONResponse(status_code=501, content={'message': 'Not implemented'})


# ---------------------------------------------------------------------------
# Groups
# ---------------------------------------------------------------------------

@app.post('/api/groups', response_model=ConversationDto, status_code=status.HTTP_201_CREATED)
async def create_group(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ConversationDto:
    name = (body.get('name') or '').strip()
    if not name:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Group name is required')
    description = (body.get('description') or '').strip() or None
    raw_ids = body.get('memberIds') or []

    group = Group(name=name, description=description)
    db.add(group)
    await db.flush()
    conversation = Conversation(type='group', group_id=group.id)
    db.add(conversation)
    await db.flush()

    member_uuids: List[uuid.UUID] = []
    for mid in raw_ids:
        try:
            uid = uuid.UUID(str(mid))
            if uid != current_user.id and uid not in member_uuids:
                member_uuids.append(uid)
        except (ValueError, AttributeError):
            pass

    db.add(ConversationParticipant(
        conversation_id=conversation.id, user_id=current_user.id, role='admin',
    ))
    for uid in member_uuids:
        db.add(ConversationParticipant(
            conversation_id=conversation.id, user_id=uid, role='member',
        ))

    await db.commit()
    await db.refresh(conversation)
    await db.refresh(group)

    mp_r = await db.execute(
        select(ConversationParticipant)
        .where(ConversationParticipant.conversation_id == conversation.id)
        .options(selectinload(ConversationParticipant.user))
    )
    members = [p.user for p in mp_r.scalars().all() if p.user]
    my_participant = await load_conversation_participant(db, conversation.id, current_user.id)
    return conversation_to_dto(conversation, my_participant, None, None, group=group, members=members)


@app.get('/api/groups/{group_id}')
async def get_group(group_id: uuid.UUID, db: AsyncSession = Depends(get_db)) -> JSONResponse:
    group = await db.get(Group, group_id)
    if group is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Group not found')
    return JSONResponse(content={
        'id': str(group.id), 'name': group.name,
        'description': group.description, 'avatar': group.avatar,
    })


# ---------------------------------------------------------------------------
# Statuses
# ---------------------------------------------------------------------------

@app.get('/api/statuses', response_model=List[StatusDto])
async def list_statuses(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[StatusDto]:
    now = datetime.utcnow()
    result = await db.execute(
        select(Status)
        .where(Status.expires_at > now)
        .options(selectinload(Status.user))
        .order_by(Status.user_id, Status.created_at.asc())
    )
    statuses = result.scalars().all()

    # Viewed status IDs by current user
    view_r = await db.execute(
        select(StatusView.status_id).where(StatusView.viewer_id == current_user.id)
    )
    viewed_ids = set(view_r.scalars().all())

    # View counts per status
    count_r = await db.execute(
        select(StatusView.status_id, func.count(StatusView.id))
        .group_by(StatusView.status_id)
    )
    view_counts = {row[0]: row[1] for row in count_r.all()}

    return [
        StatusDto(
            id=s.id,
            userId=s.user_id,
            username=s.user.username,
            profilePicture=s.user.profile_picture,
            contentType=s.content_type,
            textContent=s.text_content,
            mediaUrl=s.media_url,
            bgColor=s.bg_color or '#1f2c33',
            caption=s.caption,
            viewCount=view_counts.get(s.id, 0),
            viewedByMe=s.id in viewed_ids,
            expiresAt=s.expires_at,
            createdAt=s.created_at,
        )
        for s in statuses
    ]


@app.post('/api/statuses', response_model=StatusDto, status_code=status.HTTP_201_CREATED)
async def create_status(
    body: CreateStatusRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StatusDto:
    if body.contentType not in ('text', 'image', 'video'):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'Invalid contentType')
    if body.contentType == 'text' and not (body.textContent or '').strip():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'textContent required for text status')
    if body.contentType in ('image', 'video') and not body.mediaUrl:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'mediaUrl required for media status')

    s = Status(
        user_id=current_user.id,
        content_type=body.contentType,
        text_content=body.textContent,
        media_url=body.mediaUrl,
        bg_color=body.bgColor or '#1f2c33',
        caption=body.caption,
        expires_at=datetime.utcnow() + timedelta(hours=24),
    )
    db.add(s)
    await db.commit()
    await db.refresh(s)
    return StatusDto(
        id=s.id, userId=s.user_id, username=current_user.username,
        profilePicture=current_user.profile_picture,
        contentType=s.content_type, textContent=s.text_content,
        mediaUrl=s.media_url, bgColor=s.bg_color or '#1f2c33',
        caption=s.caption, viewCount=0, viewedByMe=False,
        expiresAt=s.expires_at, createdAt=s.created_at,
    )


@app.delete('/api/statuses/{status_id}', status_code=status.HTTP_204_NO_CONTENT)
async def delete_status(
    status_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    s = await db.get(Status, status_id)
    if s is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Status not found')
    if s.user_id != current_user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Not your status')
    await db.delete(s)
    await db.commit()


@app.post('/api/statuses/{status_id}/view', status_code=status.HTTP_204_NO_CONTENT)
async def view_status(
    status_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    s = await db.get(Status, status_id)
    if s is None:
        return
    if s.user_id == current_user.id:
        return  # own status, don't count
    existing = await db.execute(
        select(StatusView).where(
            StatusView.status_id == status_id,
            StatusView.viewer_id == current_user.id,
        )
    )
    if not existing.scalars().first():
        db.add(StatusView(status_id=status_id, viewer_id=current_user.id))
        await db.commit()


# ---------------------------------------------------------------------------
# Uploads
# ---------------------------------------------------------------------------

_ALLOWED_AUDIO_EXTS = {'.webm', '.ogg', '.mp4', '.m4a', '.wav', '.mp3'}
_ALLOWED_MEDIA_EXTS = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.mov', '.avi', '.mkv', '.webm'}
_ALLOWED_IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.gif', '.webp'}
_VIDEO_EXTS = {'.mp4', '.mov', '.avi', '.mkv', '.webm'}
_ALLOWED_DOC_EXTS = {'.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.csv', '.zip', '.rar'}


@app.post('/api/uploads/voice')
async def upload_voice(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> Dict[str, str]:
    ext = Path(file.filename or '').suffix.lower()
    ext = ext if ext in _ALLOWED_AUDIO_EXTS else '.webm'
    filename = f'{uuid.uuid4()}{ext}'
    (VOICE_UPLOAD_DIR / filename).write_bytes(await file.read())
    return {'url': f'/api/uploads/voice/{filename}'}


@app.get('/api/uploads/voice/{filename}')
async def serve_voice(filename: str) -> FileResponse:
    if '/' in filename or '\\' in filename or '..' in filename:
        raise HTTPException(400, 'Invalid filename')
    path = VOICE_UPLOAD_DIR / filename
    if not path.exists():
        raise HTTPException(404, 'Not found')
    return FileResponse(str(path))


@app.post('/api/uploads/media')
async def upload_media(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> Dict[str, str]:
    ext = Path(file.filename or '').suffix.lower()
    if ext not in _ALLOWED_MEDIA_EXTS:
        raise HTTPException(400, 'Unsupported file type')
    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(413, 'File too large (max 50 MB)')
    filename = f'{uuid.uuid4()}{ext}'
    (MEDIA_UPLOAD_DIR / filename).write_bytes(content)
    media_type = 'video' if ext in _VIDEO_EXTS else 'image'
    return {'url': f'/api/uploads/media/{filename}', 'mediaType': media_type}


@app.get('/api/uploads/media/{filename}')
async def serve_media(filename: str) -> FileResponse:
    if '/' in filename or '\\' in filename or '..' in filename:
        raise HTTPException(400, 'Invalid filename')
    path = MEDIA_UPLOAD_DIR / filename
    if not path.exists():
        raise HTTPException(404, 'Not found')
    return FileResponse(str(path))


@app.post('/api/uploads/avatar')
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, str]:
    ext = Path(file.filename or '').suffix.lower()
    if ext not in _ALLOWED_IMAGE_EXTS:
        raise HTTPException(400, 'Unsupported file type')
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(413, 'File too large (max 5 MB)')
    filename = f'{uuid.uuid4()}{ext}'
    (AVATAR_UPLOAD_DIR / filename).write_bytes(content)
    url = f'/api/uploads/avatars/{filename}'
    current_user.profile_picture = url
    await db.commit()
    return {'url': url}


@app.get('/api/uploads/avatars/{filename}')
async def serve_avatar(filename: str) -> FileResponse:
    if '/' in filename or '\\' in filename or '..' in filename:
        raise HTTPException(400, 'Invalid filename')
    path = AVATAR_UPLOAD_DIR / filename
    if not path.exists():
        raise HTTPException(404, 'Not found')
    return FileResponse(str(path))


@app.post('/api/uploads/document')
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    original_name = Path(file.filename or 'file').name
    ext = Path(original_name).suffix.lower()
    if ext not in _ALLOWED_DOC_EXTS:
        raise HTTPException(400, 'Unsupported file type')
    content = await file.read()
    if len(content) > 100 * 1024 * 1024:
        raise HTTPException(413, 'File too large (max 100 MB)')
    stored_name = f'{uuid.uuid4()}{ext}'
    (DOCUMENT_UPLOAD_DIR / stored_name).write_bytes(content)
    return {
        'url': f'/api/uploads/documents/{stored_name}',
        'fileName': original_name,
        'fileSize': len(content),
    }


@app.get('/api/uploads/documents/{filename}')
async def serve_document(filename: str) -> FileResponse:
    if '/' in filename or '\\' in filename or '..' in filename:
        raise HTTPException(400, 'Invalid filename')
    path = DOCUMENT_UPLOAD_DIR / filename
    if not path.exists():
        raise HTTPException(404, 'Not found')
    return FileResponse(str(path), filename=filename)


# ---------------------------------------------------------------------------
# Call History
# ---------------------------------------------------------------------------

def call_to_dto(rec: CallRecord) -> CallRecordDto:
    return CallRecordDto(
        id=rec.id,
        callerId=rec.caller_id,
        callerName=rec.caller.username,
        callerPicture=rec.caller.profile_picture,
        calleeId=rec.callee_id,
        calleeName=rec.callee.username,
        calleePicture=rec.callee.profile_picture,
        type=rec.type,
        status=rec.status,
        durationSeconds=rec.duration_seconds,
        createdAt=rec.created_at,
    )


@app.get('/api/calls', response_model=List[CallRecordDto])
async def list_calls(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> List[CallRecordDto]:
    result = await db.execute(
        select(CallRecord)
        .where(
            or_(CallRecord.caller_id == current_user.id, CallRecord.callee_id == current_user.id)
        )
        .options(
            selectinload(CallRecord.caller),
            selectinload(CallRecord.callee),
        )
        .order_by(CallRecord.created_at.desc())
        .limit(100)
    )
    return [call_to_dto(r) for r in result.scalars().all()]


@app.post('/api/calls', response_model=CallRecordDto, status_code=status.HTTP_201_CREATED)
async def create_call(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CallRecordDto:
    callee_id_raw = body.get('calleeId')
    call_type = body.get('type', 'audio')
    if not callee_id_raw:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'calleeId required')
    callee_uuid = uuid.UUID(str(callee_id_raw))
    callee = await db.get(User, callee_uuid)
    if callee is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Callee not found')
    rec = CallRecord(caller_id=current_user.id, callee_id=callee_uuid, type=call_type, status='initiated')
    db.add(rec)
    await db.commit()
    await db.refresh(rec)
    # Manually build DTO since relationships aren't loaded after refresh
    return CallRecordDto(
        id=rec.id,
        callerId=current_user.id,
        callerName=current_user.username,
        callerPicture=current_user.profile_picture,
        calleeId=callee_uuid,
        calleeName=callee.username,
        calleePicture=callee.profile_picture,
        type=rec.type,
        status=rec.status,
        durationSeconds=None,
        createdAt=rec.created_at,
    )


@app.patch('/api/calls/{call_id}')
async def update_call(
    call_id: uuid.UUID,
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, Any]:
    rec = await db.get(CallRecord, call_id)
    if rec is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, 'Call record not found')
    if rec.caller_id != current_user.id and rec.callee_id != current_user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, 'Not your call')
    if 'status' in body:
        rec.status = body['status']
    if 'durationSeconds' in body:
        rec.duration_seconds = body['durationSeconds']
    await db.commit()
    return {'ok': True}


# ---------------------------------------------------------------------------
# AI Chat (Groq)
# ---------------------------------------------------------------------------

@app.post('/api/ai/chat')
async def ai_chat(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    import httpx
    groq_key = os.getenv('GROQ_API_KEY', '')
    if not groq_key:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, 'AI not configured — set GROQ_API_KEY env var')
    messages = body.get('messages', [])
    if not messages:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, 'messages required')
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            r = await client.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers={
                    'Authorization': f'Bearer {groq_key}',
                    'Content-Type': 'application/json',
                },
                json={
                    'model': 'llama-3.1-8b-instant',
                    'messages': messages,
                    'temperature': 0.7,
                    'max_tokens': 1024,
                },
            )
        data = r.json()
        if 'error' in data:
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, data['error'].get('message', 'Groq error'))
        reply = data['choices'][0]['message']['content']
        return {'reply': reply}
    except httpx.TimeoutException:
        raise HTTPException(status.HTTP_504_GATEWAY_TIMEOUT, 'AI request timed out')
