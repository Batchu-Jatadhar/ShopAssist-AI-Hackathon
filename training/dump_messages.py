import asyncio
import os
import sys

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.app.database import async_session
from backend.app.models import ChatMessage
from sqlalchemy.future import select

async def main():
    async with async_session() as db:
        res = await db.execute(select(ChatMessage).order_by(ChatMessage.timestamp.asc()))
        msgs = res.scalars().all()
        
        with open("messages_dump.txt", "w", encoding="utf-8") as f:
            f.write(f"Total messages in DB: {len(msgs)}\n")
            for m in msgs:
                f.write(f"Message ID: {m.id} | Session ID: {m.session_id} | Role: {m.role} | Emotion: {m.emotion} | Feedback: {m.feedback}\n")
                f.write(f"Content: {m.content}\n")
                f.write("-" * 50 + "\n")
        print("Wrote messages to messages_dump.txt successfully.")

if __name__ == "__main__":
    asyncio.run(main())
