import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.pool import NullPool
from app.core.config import settings

_IS_SERVERLESS = bool(os.environ.get("VERCEL"))

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    # Serverless: NullPool — Neon's own pooler handles connection reuse.
    # Long-running server: keep a modest pool for throughput.
    **({"poolclass": NullPool} if _IS_SERVERLESS else {"pool_pre_ping": True, "pool_size": 5, "max_overflow": 10}),
)

AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)


async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
