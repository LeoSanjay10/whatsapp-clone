import asyncio
import json
import uuid
from collections import defaultdict
from typing import Any, Dict, Optional
from sockjs.session import Session


def build_stomp_frame(command: str, headers: Dict[str, str] | None = None, body: str = '') -> str:
    lines = [command]
    if headers:
        for key, value in headers.items():
            lines.append(f'{key}:{value}')
    return '\n'.join(lines) + '\n\n' + body + '\x00'


class StompBroker:
    def __init__(self) -> None:
        self.sessions: Dict[str, Session] = {}
        self.session_meta: Dict[str, Dict[str, Any]] = {}
        self.destinations: Dict[str, Dict[str, str]] = defaultdict(dict)
        self._message_counter = 0
        self._lock = asyncio.Lock()

    async def register_session(self, session: Session, user_id: str, username: str) -> None:
        self.sessions[session.id] = session
        self.session_meta[session.id] = {
            'user_id': user_id,
            'username': username,
            'subscriptions': {},
        }

    async def unregister_session(self, session: Session) -> None:
        self.session_meta.pop(session.id, None)
        self.sessions.pop(session.id, None)
        for dest in list(self.destinations.keys()):
            self.destinations[dest].pop(session.id, None)
            if not self.destinations[dest]:
                del self.destinations[dest]

    async def subscribe(self, session: Session, destination: str, subscription_id: str) -> None:
        if session.id not in self.session_meta:
            return
        self.session_meta[session.id]['subscriptions'][subscription_id] = destination
        self.destinations[destination][session.id] = subscription_id

    async def unsubscribe(self, session: Session, subscription_id: str) -> None:
        if session.id not in self.session_meta:
            return
        destination = self.session_meta[session.id]['subscriptions'].pop(subscription_id, None)
        if destination and destination in self.destinations:
            self.destinations[destination].pop(session.id, None)
            if not self.destinations[destination]:
                self.destinations.pop(destination, None)

    async def _next_message_id(self) -> str:
        async with self._lock:
            self._message_counter += 1
            return str(self._message_counter)

    async def broadcast(self, destination: str, payload: Any, exclude_session_id: Optional[str] = None) -> None:
        if destination not in self.destinations:
            return
        message_id = await self._next_message_id()
        body = json.dumps(payload)
        for session_id, subscription_id in list(self.destinations[destination].items()):
            if session_id == exclude_session_id:
                continue
            session = self.sessions.get(session_id)
            if not session:
                continue
            frame = build_stomp_frame(
                'MESSAGE',
                {
                    'destination': destination,
                    'subscription': subscription_id,
                    'message-id': message_id,
                    'content-type': 'application/json',
                },
                body,
            )
            session.send(frame)

    def is_user_online(self, user_id: str) -> bool:
        return any(
            meta.get('user_id') == user_id
            for meta in self.session_meta.values()
        )

    async def send(self, session: Session, command: str, headers: Dict[str, str], body: str = '') -> None:
        frame = build_stomp_frame(command, headers, body)
        session.send(frame)


broker = StompBroker()
