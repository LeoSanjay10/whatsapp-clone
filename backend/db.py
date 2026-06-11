import os
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlalchemy.orm import declarative_base

DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite+aiosqlite:///./whatsapp_clone.db')

connect_args = {}
if DATABASE_URL.startswith('sqlite'):
    connect_args['check_same_thread'] = False

engine = create_async_engine(
    DATABASE_URL,
    future=True,
    echo=False,
    connect_args=connect_args,
)
AsyncSessionLocal = async_sessionmaker(bind=engine, expire_on_commit=False)
Base = declarative_base()

if DATABASE_URL.startswith('sqlite'):
    @event.listens_for(engine.sync_engine, 'connect')
    def _set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute('PRAGMA foreign_keys=ON')
        cursor.close()

async def init_db() -> None:
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
        # Migrate existing SQLite databases to add new columns (idempotent).
        if DATABASE_URL.startswith('sqlite'):
            for stmt in [
                'ALTER TABLE groups ADD COLUMN description TEXT',
                'ALTER TABLE groups ADD COLUMN avatar VARCHAR(512)',
                'ALTER TABLE messages ADD COLUMN is_forwarded BOOLEAN NOT NULL DEFAULT 0',
                'ALTER TABLE conversation_participants ADD COLUMN is_favourite BOOLEAN NOT NULL DEFAULT 0',
            ]:
                try:
                    await connection.execute(text(stmt))
                except Exception:
                    pass  # column already exists
