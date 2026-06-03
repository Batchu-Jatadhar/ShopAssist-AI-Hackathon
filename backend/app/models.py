from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
import datetime
from .database import Base

class UserSession(Base):
    __tablename__ = "user_sessions"
    
    id = Column(String, primary_key=True, index=True) # session_id
    user_id = Column(String, index=True, default="default_user")
    start_time = Column(DateTime(timezone=True), default=lambda: datetime.datetime.now(datetime.timezone.utc))
    escalation_status = Column(Boolean, default=False)
    repeat_issue_count = Column(Integer, default=0)
    negative_streak = Column(Integer, default=0)
    sentiment_trend = Column(Float, default=0.0) # trend of sentiment scores

    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")

class ChatMessage(Base):
    __tablename__ = "chat_messages"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    session_id = Column(String, ForeignKey("user_sessions.id", ondelete="CASCADE"), nullable=False)
    role = Column(String, nullable=False) # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    emotion = Column(String, nullable=True) # Angry, Frustrated, Confused, Neutral, Positive
    feedback = Column(String, nullable=True) # 'up' or 'down'
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.datetime.now(datetime.timezone.utc))

    session = relationship("UserSession", back_populates="messages")

class FeedbackLog(Base):
    __tablename__ = "feedback_logs"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    message_id = Column(Integer, ForeignKey("chat_messages.id", ondelete="SET NULL"), nullable=True)
    response_text = Column(Text, nullable=False)
    retrieved_chunks = Column(Text, nullable=True) # JSON or Text of chunks
    emotion_label = Column(String, nullable=True)
    rating = Column(String, nullable=False) # 'up' or 'down'
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.datetime.now(datetime.timezone.utc))

class KnowledgeDocument(Base):
    __tablename__ = "knowledge_documents"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    embedding = Column(Vector(384)) # Dimension for all-MiniLM-L6-v2

class EscalationTicket(Base):
    __tablename__ = "escalation_queue"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    session_id = Column(String, ForeignKey("user_sessions.id", ondelete="CASCADE"), nullable=False)
    reason = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=lambda: datetime.datetime.now(datetime.timezone.utc))
    status = Column(String, default="pending") # 'pending' or 'resolved'
