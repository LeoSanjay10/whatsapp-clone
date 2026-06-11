import os
import json
import uuid
from datetime import datetime
from typing import Any

from aiohttp import web
from jose import JWTError, jwt
from sockjs import add_endpoint
from sockjs.protocol import MsgType, OPEN_MESSAGE, CLOSED_MESSAGE, SockjsMessage
from sqlalchemy import select, update as sql_update
from sqlalchemy.ext.asyncio import AsyncSession

from backend.broker import broker, build_stomp_frame
from backend.db import AsyncSessionLocal
from backend.models import ConversationParticipant, Message, User
from backend.ws_utils import parse_json_body, parse_stomp_frame

JWT_SECRET = os.getenv('JWT_SECRET', 'change-me-to-a-long-random-base64-secret')
ALGORITHM = 'HS256'


async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        yield session


async def authenticate_stomp(headers: dict[str, str]) -> User:
    auth_value = headers.get('Authorization') or headers.get('authorization')
    if not auth_value or not auth_value.startswith('Bearer '):
        raise web.HTTPUnauthorized(text='Missing or invalid Authorization header')
    token = auth_value[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        user_id = payload.get('sub')
        if user_id is None:
            raise JWTError('Missing subject')
        user_uuid = uuid.UUID(str(user_id))
    except (JWTError, ValueError):
        raise web.HTTPUnauthorized(text='Invalid or expired access token')

    async for db in get_db():
        user = await db.get(User, user_uuid)
        if user is None:
            raise web.HTTPUnauthorized(text='User not found')
        return user
    raise web.HTTPUnauthorized(text='Authentication failed')


async def _broadcast_presence(user_id: str, event: str, extra: dict | None = None) -> None:
    """Find all conversations the user is in and broadcast a presence event to each."""
    try:
        async with AsyncSessionLocal() as db:
            res = await db.execute(
                select(ConversationParticipant.conversation_id).where(
                    ConversationParticipant.user_id == uuid.UUID(user_id)
                )
            )
            conv_ids = [str(row[0]) for row in res.all()]
        payload = {'userId': user_id, **(extra or {})}
        for conv_id in conv_ids:
            await broker.broadcast(
                f'/topic/conversation.{conv_id}',
                {'event': event, 'payload': payload},
            )
    except Exception:
        pass


async def _handle_user_offline(user_id: str) -> None:
    """Set user offline in DB and broadcast USER_OFFLINE if no sessions remain."""
    if broker.is_user_online(user_id):
        return  # user still has other active sessions
    try:
        last_seen_iso = None
        async with AsyncSessionLocal() as db:
            user_obj = await db.get(User, uuid.UUID(user_id))
            if user_obj:
                user_obj.online_status = False
                user_obj.last_seen = datetime.utcnow()
                await db.commit()
                last_seen_iso = user_obj.last_seen.isoformat()
        await _broadcast_presence(user_id, 'USER_OFFLINE', {'lastSeen': last_seen_iso})
    except Exception:
        pass


async def stomp_handler(manager, session, msg: SockjsMessage) -> None:
    if msg.type == MsgType.OPEN:
        return

    if msg.type == MsgType.CLOSED:
        meta = broker.session_meta.get(session.id, {})
        user_id = meta.get('user_id')
        await broker.unregister_session(session)
        if user_id:
            await _handle_user_offline(user_id)
        return

    if msg.type != MsgType.MESSAGE or not isinstance(msg.data, str):
        return

    command, headers, body = parse_stomp_frame(msg.data)
    command = command.upper()

    if command in ('CONNECT', 'STOMP'):
        try:
            user = await authenticate_stomp(headers)
        except web.HTTPUnauthorized:
            session.send(build_stomp_frame('ERROR', {'message': 'Authentication failed'}, 'Invalid or expired token'))
            session.close()
            return
        await broker.register_session(session, str(user.id), user.username)
        session.send(build_stomp_frame('CONNECTED', {'version': '1.2'}))
        # Mark online in DB and notify conversation partners
        try:
            async with AsyncSessionLocal() as db:
                user_obj = await db.get(User, user.id)
                if user_obj:
                    user_obj.online_status = True
                    await db.commit()
        except Exception:
            pass
        await _broadcast_presence(str(user.id), 'USER_ONLINE')
        return

    if session.id not in broker.session_meta:
        session.send(build_stomp_frame('ERROR', {'message': 'Not authenticated'}, 'Authentication required'))
        return

    if command == 'SUBSCRIBE':
        destination = headers.get('destination')
        subscription_id = headers.get('id', str(uuid.uuid4()))
        if destination:
            await broker.subscribe(session, destination, subscription_id)
            # When a user subscribes to a conversation topic, upgrade any 'sent'
            # messages (from others) to 'delivered' and notify those senders.
            if destination.startswith('/topic/conversation.'):
                conv_id_str = destination[len('/topic/conversation.'):]
                try:
                    conv_uuid = uuid.UUID(conv_id_str)
                    user_id = broker.session_meta.get(session.id, {}).get('user_id')
                    async with AsyncSessionLocal() as db:
                        res = await db.execute(
                            select(Message).where(
                                Message.conversation_id == conv_uuid,
                                Message.sender_id != uuid.UUID(user_id),
                                Message.status == 'sent',
                                Message.deleted_for_everyone == False,
                            )
                        )
                        msgs = res.scalars().all()
                        sender_to_ids: dict = {}
                        for msg in msgs:
                            msg.status = 'delivered'
                            sender_to_ids.setdefault(str(msg.sender_id), []).append(str(msg.id))
                        await db.commit()
                    for sender_id, msg_ids in sender_to_ids.items():
                        await broker.broadcast(
                            f'/topic/user.{sender_id}',
                            {
                                'event': 'MESSAGE_STATUS',
                                'payload': {
                                    'conversationId': conv_id_str,
                                    'messageIds': msg_ids,
                                    'status': 'delivered',
                                },
                            },
                        )
                except (ValueError, Exception):
                    pass
        return

    if command == 'UNSUBSCRIBE':
        subscription_id = headers.get('id')
        if subscription_id:
            await broker.unsubscribe(session, subscription_id)
        return

    if command == 'DISCONNECT':
        meta2 = broker.session_meta.get(session.id, {})
        user_id2 = meta2.get('user_id')
        await broker.unregister_session(session)
        session.close()
        if user_id2:
            await _handle_user_offline(user_id2)
        return

    if command == 'SEND':
        destination = headers.get('destination', '')
        data = parse_json_body(body)
        meta = broker.session_meta.get(session.id, {})
        user_id = meta.get('user_id')
        if destination == '/app/chat.typing':
            conversation_id = data.get('conversationId')
            typing = data.get('typing', False)
            event_name = 'USER_TYPING' if typing else 'USER_STOPPED_TYPING'
            if conversation_id:
                payload = {
                    'event': event_name,
                    'payload': {
                        'conversationId': str(conversation_id),
                        'userId': user_id,
                    },
                }
                await broker.broadcast(f'/topic/conversation.{conversation_id}', payload)

        elif destination in ('/app/call.invite', '/app/call.accept', '/app/call.reject',
                             '/app/call.end', '/app/call.ice'):
            to_user_id = data.get('to')
            if to_user_id:
                event_map = {
                    '/app/call.invite': 'CALL_INVITE',
                    '/app/call.accept': 'CALL_ACCEPT',
                    '/app/call.reject': 'CALL_REJECT',
                    '/app/call.end':    'CALL_END',
                    '/app/call.ice':    'CALL_ICE',
                }
                forwarded = dict(data)
                forwarded['from'] = user_id
                forwarded['fromName'] = meta.get('username', '')
                await broker.broadcast(f'/topic/user.{to_user_id}', {
                    'event': event_map[destination],
                    'payload': forwarded,
                })

        elif destination in ('/app/group_call.invite', '/app/group_call.join', '/app/group_call.leave'):
            conversation_id = data.get('conversationId')
            if conversation_id:
                event_map = {
                    '/app/group_call.invite': 'GROUP_CALL_INVITE',
                    '/app/group_call.join':   'GROUP_CALL_JOIN',
                    '/app/group_call.leave':  'GROUP_CALL_LEAVE',
                }
                forwarded = dict(data)
                forwarded['from'] = user_id
                forwarded['fromName'] = meta.get('username', '')
                await broker.broadcast(f'/topic/conversation.{conversation_id}', {
                    'event': event_map[destination],
                    'payload': forwarded,
                })

        elif destination in ('/app/group_call.offer', '/app/group_call.answer', '/app/group_call.ice'):
            to_user_id = data.get('to')
            if to_user_id:
                event_map = {
                    '/app/group_call.offer':  'GROUP_CALL_OFFER',
                    '/app/group_call.answer': 'GROUP_CALL_ANSWER',
                    '/app/group_call.ice':    'GROUP_CALL_ICE',
                }
                forwarded = dict(data)
                forwarded['from'] = user_id
                forwarded['fromName'] = meta.get('username', '')
                await broker.broadcast(f'/topic/user.{to_user_id}', {
                    'event': event_map[destination],
                    'payload': forwarded,
                })

        return

    # Unsupported commands are ignored for now.


def create_sockjs_app() -> web.Application:
    app = web.Application()
    add_endpoint(app, stomp_handler, prefix='/ws', cookie_needed=False)
    return app
