import os
import asyncio
import uuid
import json
import logging
import datetime
from contextlib import asynccontextmanager
import numpy as np
import pandas as pd
import joblib
import pika
from fastapi import FastAPI, Depends, HTTPException, Header, status, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, text
import redis.asyncio as aioredis

from .config import settings
from .database import get_db, engine, Base, async_session
from .models import UserSession, ChatMessage, FeedbackLog, EscalationTicket
from .schemas import ChatRequest, ChatResponse, FeedbackRequest, SessionStateResponse, AnalyticsResponse, EscalationRequest, ModelMetricsResponse, MessageSchema, EscalationSummary, SessionSummary, SessionListResponse, CustomerSummary, CustomerListResponse
from .rag import seed_knowledge_base, search_relevant_chunks, embedder
from .inference import get_emotion_classifier
from .llm import generate_response, get_template_response, keep_model_warm

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Lifespan context manager (replaces deprecated @app.on_event)
@asynccontextmanager
async def lifespan(app: FastAPI):
    # --- Startup ---
    # Pre-load emotion classifier once at startup
    get_emotion_classifier()

    # Pin Ollama model in VRAM to eliminate cold-start latency
    await keep_model_warm()

    # Setup database tables
    async with engine.begin() as conn:
        # Enable pgvector extension
        try:
            await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        except Exception as e:
            logger.warning(f"Failed to create pgvector extension: {e}. Check if database user is superuser.")
        await conn.run_sync(Base.metadata.create_all)

    # Initialize RAG knowledge base seed
    async with async_session() as db:
        await seed_knowledge_base(db)
        await db.commit()  # seed_knowledge_base only flushes; commit is caller's responsibility

    # Connect Redis
    await redis_cache.connect()

    yield  # Application runs here
    # --- Shutdown (add cleanup here if needed) ---

app = FastAPI(title="Emotion-Aware Customer Care AI API", version="1.0.0", lifespan=lifespan)

# CORS Middleware — restrict origins in production via ALLOWED_ORIGINS in .env
_allowed_origins = settings.ALLOWED_ORIGINS.split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Redis Cache connection
class RedisCache:
    def __init__(self):
        self.client = None
        self.memory_store = {}
        self.memory_ttls = {}

    async def connect(self):
        try:
            self.client = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
            await self.client.ping()
            logger.info("Connected to Redis successfully.")
        except Exception as e:
            logger.warning(f"Redis not available, using in-memory session cache: {e}")
            self.client = None

    async def get(self, key: str):
        if self.client:
            try:
                return await self.client.get(key)
            except Exception as e:
                logger.error(f"Redis get error: {e}")
        
        # Fallback memory store
        if key in self.memory_store:
            expiry = self.memory_ttls.get(key)
            if expiry and expiry < datetime.datetime.now(datetime.timezone.utc):
                del self.memory_store[key]
                del self.memory_ttls[key]
                return None
            return self.memory_store[key]
        return None

    async def set(self, key: str, value: str, ex_seconds: int = 3600):
        if self.client:
            try:
                await self.client.set(key, value, ex=ex_seconds)
                return
            except Exception as e:
                logger.error(f"Redis set error: {e}")
        
        # Fallback memory store
        self.memory_store[key] = value
        self.memory_ttls[key] = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(seconds=ex_seconds)

redis_cache = RedisCache()

# Escalation ML Model Load
escalation_model = None
try:
    if os.path.exists(settings.ESCALATION_MODEL_PATH):
        logger.info(f"Loading escalation classifier from {settings.ESCALATION_MODEL_PATH}")
        escalation_model = joblib.load(settings.ESCALATION_MODEL_PATH)
    else:
        logger.warning("Escalation ML model checkpoint not found. Running rule-based logic only.")
except Exception as e:
    logger.error(f"Error loading escalation model: {e}")

# RabbitMQ Publisher
async def publish_to_escalation_queue(payload: dict):
    logger.info(f" [QUEUE] Publishing escalation ticket to RabbitMQ: {json.dumps(payload)}")
    try:
        rabbitmq_host = os.getenv("RABBITMQ_HOST", "localhost")
        def run_publish():
            connection = pika.BlockingConnection(pika.ConnectionParameters(host=rabbitmq_host))
            channel = connection.channel()
            channel.queue_declare(queue='escalations', durable=True)
            channel.basic_publish(
                exchange='',
                routing_key='escalations',
                body=json.dumps(payload),
                properties=pika.BasicProperties(
                    delivery_mode=2,  # make message persistent
                )
            )
            connection.close()

        await asyncio.to_thread(run_publish)
        logger.info(" [QUEUE] Published successfully to RabbitMQ queue 'escalations'.")
    except Exception as e:
        logger.error(f" [QUEUE] Failed to publish to RabbitMQ: {e}")

# Reward ML Model Load
# NOTE: The reward model is used ONLY for /feedback retraining pipelines.
# It is NOT used for scoring or selecting responses in the /chat endpoint.
# The /chat endpoint always uses the LLM response directly; the template
# is only a fallback when Ollama is unavailable or returns an empty string.
reward_model = None
reward_vectorizer = None
try:
    reward_model_path = "models/reward_model/reward_classifier.joblib"
    reward_vectorizer_path = "models/reward_model/tfidf_vectorizer.joblib"
    if os.path.exists(reward_model_path) and os.path.exists(reward_vectorizer_path):
        logger.info(f"Loading reward classifier from {reward_model_path}")
        reward_model = joblib.load(reward_model_path)
        reward_vectorizer = joblib.load(reward_vectorizer_path)
    else:
        logger.warning("Reward ML model checkpoint not found. Response scoring fallback disabled.")
except Exception as e:
    logger.error(f"Error loading reward model: {e}")

# Dependency: API Key Auth for Agent/Dashboard endpoints
def api_key_auth(authorization: str = Header(None)):
    if not authorization:
         raise HTTPException(status_code=401, detail="Missing authorization header")
    # Supports "Bearer secret-key" or "secret-key" format
    token = authorization.split(" ")[-1] if "Bearer" in authorization else authorization
    if token != settings.API_KEY:
        raise HTTPException(status_code=403, detail="Invalid API key")
    return token

# Helper: Compute Cosine Similarity
def cosine_similarity(v1, v2):
    dot = np.dot(v1, v2)
    norm1 = np.linalg.norm(v1)
    norm2 = np.linalg.norm(v2)
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return float(dot / (norm1 * norm2))

# Helper: Map emotion to sentiment score
def emotion_to_sentiment(emotion: str) -> float:
    scores = {
        "Angry": -1.0,
        "Frustrated": -0.7,
        "Confused": -0.3,
        "Neutral": 0.0,
        "Positive": 0.8
    }
    return scores.get(emotion, 0.0)

# Helper: Classify issue category based on e-commerce keywords
# Returns: 0=Refund, 1=Shipping, 2=Account, 3=Technical, 4=Payment, 5=Order
def classify_category(text: str) -> int:
    text_lower = text.lower()
    if any(kw in text_lower for kw in ["refund", "money back", "return money", "reimbursement"]):
        return 0  # Refund
    elif any(kw in text_lower for kw in ["delivery", "shipping", "dispatch", "tracking", "courier",
                                          "arrived", "package", "parcel", "late", "delayed"]):
        return 1  # Shipping
    elif any(kw in text_lower for kw in ["login", "password", "account", "sign in", "blocked", "access"]):
        return 2  # Account
    elif any(kw in text_lower for kw in ["app", "website", "loading", "crash", "error",
                                          "not working", "slow", "bug"]):
        return 3  # Technical
    elif any(kw in text_lower for kw in ["payment", "paid", "charged", "upi", "card",
                                          "cod", "emi", "transaction", "deducted"]):
        return 4  # Payment
    elif any(kw in text_lower for kw in ["order", "cancel", "modify", "exchange", "replace",
                                          "wrong item", "damaged"]):
        return 5  # Order
    # NOTE: Defaulting to 0 (Refund/General) when no keyword matches.
    # This means greeting/unrelated messages will be tagged as "Refund"
    # in the escalation ML feature matrix — a known approximation.
    return 0

CATEGORY_LABELS = {
    0: "Refund",
    1: "Shipping",
    2: "Account",
    3: "Technical",
    4: "Payment",
    5: "Order"
}

def generate_escalation_summary(session, messages, emotion, category):
    emotion_counts = {}
    for m in messages:
        if m.get("emotion"):
            emotion_counts[m["emotion"]] = emotion_counts.get(m["emotion"], 0) + 1
    dominant_emotion = max(emotion_counts, key=emotion_counts.get) if emotion_counts else emotion
    
    return {
        "dominant_emotion": dominant_emotion,
        "session_length": len(messages),
        "repeat_issues": session.repeat_issue_count,
        "category": category,
        "recommendation": (
            "Priority refund processing recommended"
            if "refund" in category.lower()
            else "Immediate callback recommended"
            if dominant_emotion == "Angry"
            else "Senior agent review recommended"
        )
    }

# Endpoints

@app.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    # 1. Resolve Session ID
    session_id = request.session_id
    if not session_id:
        session_id = str(uuid.uuid4())
        
    # 2. Get/Create Session in Database
    stmt = select(UserSession).where(UserSession.id == session_id)
    result = await db.execute(stmt)
    session_db = result.scalars().first()
    
    if not session_db:
        session_db = UserSession(id=session_id, user_id=request.user_id)
        db.add(session_db)
        await db.flush()
        
    # 3. Read cached session details from Redis
    cached_data = await redis_cache.get(f"session:{session_id}")
    if cached_data:
        cache = json.loads(cached_data)
        history = cache.get("history", [])
        repeat_issue_count = cache.get("repeat_issue_count", 0)
        negative_streak = cache.get("negative_streak", 0)
        sentiment_scores = cache.get("sentiment_scores", [])
        # New feature state
        message_lengths = cache.get("message_lengths", [])     # rolling list of user msg char-counts
        last_message_ts = cache.get("last_message_ts", None)  # ISO timestamp of previous user message
    else:
        history = []
        repeat_issue_count = 0
        negative_streak = 0
        sentiment_scores = []
        message_lengths = []
        last_message_ts = None
        # Rebuild history from DB if session exists
        stmt_msgs = select(ChatMessage).where(ChatMessage.session_id == session_id).order_by(ChatMessage.timestamp.asc())
        msgs_result = await db.execute(stmt_msgs)
        db_messages = msgs_result.scalars().all()
        for m in db_messages:
            history.append({
                "role": m.role,
                "content": m.content,
                "emotion": m.emotion,
                "id": m.id,
                "feedback": m.feedback
            })
            if m.role == "user" and m.emotion:
                sentiment_scores.append(emotion_to_sentiment(m.emotion))

    # 4. Predict Emotion
    classifier = get_emotion_classifier()
    emotion, confidence = classifier.predict(request.message)
    logger.info(f"Detected emotion: {emotion} (Confidence: {confidence:.2f})")
    emotion_confidence = round(confidence * 100, 1)

    # 5. Issue Deduplication
    current_vector = embedder.encode(request.message)
    repeat_issue = False
    
    # Compare with past user messages in history
    user_past_messages = [m for m in history if m["role"] == "user"]
    for past_msg in user_past_messages:
        past_vector = embedder.encode(past_msg["content"])
        sim = cosine_similarity(current_vector, past_vector)
        if sim > 0.85:
            repeat_issue = True
            logger.info(f"Duplicate issue detected (Similarity: {sim:.2f})")
            break
            
    if repeat_issue:
        repeat_issue_count += 1

    # 6. Update Streak & Sentiment scores
    if emotion in ["Angry", "Frustrated"]:
        negative_streak += 1
    else:
        negative_streak = 0
        
    current_sentiment = emotion_to_sentiment(emotion)
    sentiment_scores.append(current_sentiment)
    sentiment_trend = float(np.mean(sentiment_scores[-5:])) if sentiment_scores else 0.0

    # ── Feature 1: Message length score ──────────────────────────────────────
    # Rolling average of last 5 user message character counts.
    # Short messages signal terse / frustrated users.
    message_lengths.append(len(request.message))
    message_lengths = message_lengths[-5:]  # keep only last 5
    avg_msg_len = float(np.mean(message_lengths))
    if avg_msg_len < 20:
        message_length_score = 1.0
    elif avg_msg_len < 50:
        message_length_score = 0.5
    else:
        message_length_score = 0.0
    logger.info(f"message_length_score={message_length_score} (avg_len={avg_msg_len:.1f})")

    # ── Feature 2: Punctuation density ───────────────────────────────────────
    # Count ! and ? in the current message; normalise to [0, 1].
    punct_count = request.message.count("!") + request.message.count("?")
    punctuation_score = min(punct_count / 3.0, 1.0)
    logger.info(f"punctuation_score={punctuation_score} (punct_count={punct_count})")

    # ── Feature 3: Urgency score (inter-message gap) ──────────────────────────
    # Time between consecutive user messages acts as a typing-speed proxy.
    now_ts = datetime.datetime.now(datetime.timezone.utc)
    if last_message_ts is not None:
        try:
            prev_ts = datetime.datetime.fromisoformat(last_message_ts)
            gap_seconds = (now_ts - prev_ts).total_seconds()
        except Exception:
            gap_seconds = 999.0
        if gap_seconds < 15:
            urgency_score = 1.0
        elif gap_seconds < 30:
            urgency_score = 0.5
        else:
            urgency_score = 0.0
    else:
        gap_seconds = 999.0
        urgency_score = 0.0  # first message in session — no gap to measure
    last_message_ts = now_ts.isoformat()
    logger.info(f"urgency_score={urgency_score} (gap={gap_seconds:.1f}s)")

    # 7. Escalation Check (Hybrid: Rule-based + ML)
    escalation_flag = session_db.escalation_status
    if not escalation_flag:
        # Rule-based
        rule_escalate = (negative_streak >= 2) or (repeat_issue_count > 2)
        
        # ML-based
        ml_escalate = False
        if escalation_model:
            category_idx = classify_category(request.message)
            # Use a DataFrame with named columns to match the trained feature schema
            # and eliminate sklearn feature-name mismatch warnings.
            # All 13 features must be present and in the correct order.
            feature_df = pd.DataFrame([{
                "consecutive_negative":  negative_streak,
                "repeat_issue_count":    repeat_issue_count,
                "session_length":        len(history) + 1,
                "sentiment_trend":       sentiment_trend,
                "category_0":            1.0 if category_idx == 0 else 0.0,
                "category_1":            1.0 if category_idx == 1 else 0.0,
                "category_2":            1.0 if category_idx == 2 else 0.0,
                "category_3":            1.0 if category_idx == 3 else 0.0,
                "category_4":            1.0 if category_idx == 4 else 0.0,
                "category_5":            1.0 if category_idx == 5 else 0.0,
                # ── New features ─────────────────────────────────────────────
                "message_length_score":  message_length_score,
                "punctuation_score":     punctuation_score,
                "urgency_score":         urgency_score,
            }])
            try:
                pred = escalation_model.predict(feature_df)[0]
                if pred == 1:
                    ml_escalate = True
                    logger.info("ML Escalation Model triggered escalation!")
            except Exception as e:
                logger.error(f"Error predicting escalation via ML: {e}")
                
        if rule_escalate or ml_escalate:
            escalation_flag = True
            session_db.escalation_status = True
            
            # Log escalation ticket directly to local PostgreSQL escalation_queue table
            reason_str = "Rule-based escalation (consecutive negative or repeat issues)" if rule_escalate else "ML Classifier triggered escalation"
            ticket = EscalationTicket(
                session_id=session_id,
                reason=reason_str,
                status="pending"
            )
            db.add(ticket)
            
            # Local background worker logging
            escalation_payload = {
                "session_id": session_id,
                "reason": reason_str
            }
            background_tasks.add_task(publish_to_escalation_queue, escalation_payload)

    # 8. RAG Retrieval
    context_chunks = await search_relevant_chunks(db, request.message, top_k=2)
    
    # 9. LLM Generation
    llm_history = [
        {
            "role": m["role"],
            "content": m["content"],
            "feedback": m.get("feedback")
        } for m in history
    ]
    response_text = await generate_response(
        query=request.message,
        emotion=emotion,
        history=llm_history,
        context_chunks=context_chunks,
        repeat_issue=repeat_issue
    )

    # 10. Persist Messages
    user_msg_db = ChatMessage(session_id=session_id, role="user", content=request.message, emotion=emotion)
    bot_msg_db = ChatMessage(session_id=session_id, role="assistant", content=response_text)
    db.add(user_msg_db)
    db.add(bot_msg_db)
    
    # Update Session Database metadata
    session_db.repeat_issue_count = repeat_issue_count
    session_db.negative_streak = negative_streak
    session_db.sentiment_trend = sentiment_trend
    
    await db.commit()
    await db.refresh(user_msg_db)
    await db.refresh(bot_msg_db)
    
    # 11. Update Cache
    history.append({
        "role": "user",
        "content": request.message,
        "emotion": emotion,
        "id": user_msg_db.id,
        "feedback": None
    })
    history.append({
        "role": "assistant",
        "content": response_text,
        "emotion": None,
        "id": bot_msg_db.id,
        "feedback": None
    })
    cache_payload = {
        "history":           history,
        "repeat_issue_count": repeat_issue_count,
        "negative_streak":   negative_streak,
        "sentiment_scores":  sentiment_scores,
        # New feature state — persisted so signals survive across turns
        "message_lengths":   message_lengths,
        "last_message_ts":   last_message_ts,
    }
    await redis_cache.set(f"session:{session_id}", json.dumps(cache_payload))

    escalation_summary = None
    if escalation_flag:
        category_idx = classify_category(request.message)
        category_str = CATEGORY_LABELS.get(category_idx, "General")
        current_messages = history + [{"role": "user", "content": request.message, "emotion": emotion}]
        escalation_summary = generate_escalation_summary(
            session=session_db,
            messages=current_messages,
            emotion=emotion,
            category=category_str
        )

    return ChatResponse(
        response=response_text,
        emotion=emotion,
        emotion_confidence=emotion_confidence,
        repeat_issue=repeat_issue,
        repeat_issue_count=repeat_issue_count,
        negative_streak=negative_streak,  # Added for frontend sync (Bug 12 fix)
        escalation_flag=escalation_flag,
        escalation_summary=escalation_summary,
        session_id=session_id,
        user_message_id=user_msg_db.id,
        assistant_message_id=bot_msg_db.id
    )

@app.get("/sessions", response_model=SessionListResponse)
async def get_sessions_endpoint(db: AsyncSession = Depends(get_db)):
    stmt = select(UserSession).order_by(UserSession.start_time.desc())
    result = await db.execute(stmt)
    sessions = result.scalars().all()
    
    session_summaries = []
    for s in sessions:
        # Get the latest message for preview
        msg_stmt = select(ChatMessage).where(ChatMessage.session_id == s.id).order_by(ChatMessage.timestamp.desc()).limit(1)
        msg_result = await db.execute(msg_stmt)
        latest_msg = msg_result.scalars().first()
        
        preview = latest_msg.content if latest_msg else "No messages yet"
        emotion = latest_msg.emotion if latest_msg else "Neutral"
        
        session_summaries.append(SessionSummary(
            id=s.id,
            user_id=s.user_id,
            start_time=s.start_time,
            escalation_status=s.escalation_status,
            preview=preview,
            emotion=emotion
        ))
        
    return SessionListResponse(sessions=session_summaries)

@app.get("/customers", response_model=CustomerListResponse)
async def get_customers_endpoint(db: AsyncSession = Depends(get_db)):
    stmt = select(
        UserSession.user_id,
        func.count(UserSession.id).label('tickets'),
        func.max(UserSession.start_time).label('last_seen')
    ).group_by(UserSession.user_id)
    
    result = await db.execute(stmt)
    rows = result.all()
    
    customers = []
    for row in rows:
        customers.append(CustomerSummary(
            user_id=row.user_id,
            status="Active",
            lifetime_value="$0.00", # Placeholder as we don't track orders
            tickets=row.tickets,
            last_seen=row.last_seen
        ))
        
    return CustomerListResponse(customers=customers)

@app.get("/session/{id}", response_model=SessionStateResponse)
async def get_session_endpoint(id: str, db: AsyncSession = Depends(get_db)):
    stmt = select(UserSession).where(UserSession.id == id)
    result = await db.execute(stmt)
    session = result.scalars().first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    stmt_msgs = select(ChatMessage).where(ChatMessage.session_id == id).order_by(ChatMessage.timestamp.asc())
    msgs_result = await db.execute(stmt_msgs)
    db_messages = msgs_result.scalars().all()
    
    # Format messages schema
    messages_schema = []
    for m in db_messages:
        messages_schema.append(
            MessageSchema(
                id=m.id,
                role=m.role,
                content=m.content,
                emotion=m.emotion,
                feedback=m.feedback,
                timestamp=m.timestamp
            )
        )
        
    return SessionStateResponse(
        session_id=session.id,
        user_id=session.user_id,
        start_time=session.start_time,
        escalation_status=session.escalation_status,
        repeat_issue_count=session.repeat_issue_count,
        negative_streak=session.negative_streak,
        sentiment_trend=session.sentiment_trend,
        messages=messages_schema
    )

@app.post("/feedback", status_code=status.HTTP_201_CREATED)
async def feedback_endpoint(request: FeedbackRequest, db: AsyncSession = Depends(get_db)):
    # Persist log
    feedback_log = FeedbackLog(
        message_id=request.message_id,
        response_text=request.response_text,
        retrieved_chunks=request.retrieved_chunks,
        emotion_label=request.emotion_label,
        rating=request.rating
    )
    db.add(feedback_log)
    
    # If linked to a message, update it
    if request.message_id:
        stmt = select(ChatMessage).where(ChatMessage.id == request.message_id)
        result = await db.execute(stmt)
        msg = result.scalars().first()
        if msg:
            msg.feedback = request.rating
            await db.commit()
            
            # Sync update to Redis cache
            session_id = msg.session_id
            cached_data = await redis_cache.get(f"session:{session_id}")
            if cached_data:
                try:
                    cache = json.loads(cached_data)
                    history = cache.get("history", [])
                    updated = False
                    for m in history:
                        if m.get("id") == request.message_id:
                            m["feedback"] = request.rating
                            updated = True
                            break
                    if updated:
                        await redis_cache.set(f"session:{session_id}", json.dumps(cache))
                except Exception as ex:
                    logger.error(f"Error updating redis cache with feedback: {ex}")
        else:
            await db.commit()
    else:
        await db.commit()
    return {"status": "success", "message": "Feedback submitted successfully"}

@app.post("/escalate")
async def manual_escalate_endpoint(request: EscalationRequest, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    stmt = select(UserSession).where(UserSession.id == request.session_id)
    result = await db.execute(stmt)
    session = result.scalars().first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    session.escalation_status = True
    
    # Log escalation ticket directly to local PostgreSQL escalation_queue table
    reason_str = f"Manual Agent Escalation: {request.reason or 'No reason provided'}"
    ticket = EscalationTicket(
        session_id=session.id,
        reason=reason_str,
        status="pending"
    )
    db.add(ticket)
    await db.commit()
    
    escalation_payload = {
        "session_id": session.id,
        "reason": reason_str
    }
    background_tasks.add_task(publish_to_escalation_queue, escalation_payload)
    
    return {"status": "success", "message": "Manual escalation triggered"}

@app.get("/analytics", response_model=AnalyticsResponse, dependencies=[Depends(api_key_auth)])
async def get_analytics_endpoint(db: AsyncSession = Depends(get_db)):
    # Sessions aggregation
    total_sessions_result = await db.execute(select(func.count(UserSession.id)))
    total_sessions = total_sessions_result.scalar() or 0
    
    escalated_sessions_result = await db.execute(select(func.count(UserSession.id)).where(UserSession.escalation_status.is_(True)))
    escalated_sessions = escalated_sessions_result.scalar() or 0
    
    escalation_rate = escalated_sessions / total_sessions if total_sessions > 0 else 0.0
    
    # Message stats
    total_msgs_result = await db.execute(select(func.count(ChatMessage.id)))
    total_msgs = total_msgs_result.scalar() or 0
    average_session_length = total_msgs / total_sessions if total_sessions > 0 else 0.0
    
    # Feedback counts
    positive_result = await db.execute(select(func.count(FeedbackLog.id)).where(FeedbackLog.rating == 'up'))
    positive_feedback_count = positive_result.scalar() or 0
    
    negative_result = await db.execute(select(func.count(FeedbackLog.id)).where(FeedbackLog.rating == 'down'))
    negative_feedback_count = negative_result.scalar() or 0
    
    total_feedback = positive_feedback_count + negative_feedback_count
    quality_score = (positive_feedback_count / total_feedback * 100) if total_feedback > 0 else None
    
    # Emotion distribution from users
    emotion_stmt = select(ChatMessage.emotion, func.count(ChatMessage.id)).where(ChatMessage.role == 'user').group_by(ChatMessage.emotion)
    emotion_result = await db.execute(emotion_stmt)
    emotion_distribution = {row[0]: row[1] for row in emotion_result.all() if row[0]}
    
    return AnalyticsResponse(
        total_sessions=total_sessions,
        escalated_sessions=escalated_sessions,
        escalation_rate=escalation_rate,
        average_session_length=average_session_length,
        positive_feedback_count=positive_feedback_count,
        negative_feedback_count=negative_feedback_count,
        quality_score=quality_score,
        emotion_distribution=emotion_distribution
    )

@app.get("/model/metrics", response_model=ModelMetricsResponse, dependencies=[Depends(api_key_auth)])
async def get_model_metrics_endpoint(db: AsyncSession = Depends(get_db)):
    # Compute live distribution of predicted emotions
    emotion_stmt = select(ChatMessage.emotion, func.count(ChatMessage.id)).where(ChatMessage.role == 'user').group_by(ChatMessage.emotion)
    emotion_result = await db.execute(emotion_stmt)
    emotion_distribution = {row[0]: row[1] for row in emotion_result.all() if row[0]}
    
    total_predictions = sum(emotion_distribution.values())
    
    # Attempt to load static validation metrics from metrics.json
    f1_score_per_class = {}
    live_accuracy_estimate = 0.81 # Default validation metric baseline
    try:
        metrics_path = "models/emotion_roberta/metrics.json"
        if not os.path.exists(metrics_path):
            metrics_path = "models/emotion/metrics.json"
            
        if os.path.exists(metrics_path):
            with open(metrics_path, "r") as f:
                metrics_data = json.load(f)
                live_accuracy_estimate = metrics_data.get("eval_accuracy", 0.81)
                for label in ["Angry", "Frustrated", "Confused", "Neutral", "Positive"]:
                    f1_score_per_class[label] = metrics_data.get(f"eval_class_{label}_f1", 0.0)
    except Exception as e:
        logger.error(f"Error loading metrics JSON: {e}")
        
    return ModelMetricsResponse(
        total_predictions=total_predictions,
        emotion_distribution=emotion_distribution,
        live_accuracy_estimate=live_accuracy_estimate,
        f1_score_per_class=f1_score_per_class
    )

@app.get("/health")
async def health_endpoint():
    import torch
    cuda_available = torch.cuda.is_available()
    gpu_name = "N/A"
    gpu_vram_total_gb = 0.0
    gpu_vram_used_gb = 0.0
    
    if cuda_available:
        try:
            gpu_name = torch.cuda.get_device_name(0)
            free_mem, total_mem = torch.cuda.mem_get_info(0)
            gpu_vram_total_gb = round(total_mem / (1024 ** 3), 2)
            gpu_vram_used_gb = round((total_mem - free_mem) / (1024 ** 3), 2)
        except Exception as e:
            logger.error(f"Error reading GPU properties: {e}")
            
    # Get emotion model device safely
    emotion_model_device = "cpu"
    try:
        classifier = get_emotion_classifier()
        emotion_model_device = classifier.device
    except Exception as e:
        logger.error(f"Error getting emotion classifier device: {e}")
        
    return {
        "cuda_available": cuda_available,
        "gpu_name": gpu_name,
        "gpu_vram_total_gb": gpu_vram_total_gb,
        "gpu_vram_used_gb": gpu_vram_used_gb,
        "ollama_model": "mistral:7b-instruct-q4_K_M",
        "emotion_model_device": emotion_model_device,
        "embeddings_device": "cpu",
        "embeddings_model": "paraphrase-multilingual-MiniLM-L12-v2"
    }

