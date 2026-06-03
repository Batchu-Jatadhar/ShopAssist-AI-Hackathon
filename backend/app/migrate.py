import asyncio
from .database import engine, Base
from . import models  # noqa: F401 — import registers all ORM model schemas with Base

from sqlalchemy import text

async def init_db():
    print("Running database migrations...")
    async with engine.begin() as conn:
        try:
            await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        except Exception as e:
            print(f"Warning: Failed to create pgvector extension: {e}")
        await conn.run_sync(Base.metadata.create_all)
    print("Database migrations complete.")

if __name__ == "__main__":
    asyncio.run(init_db())
