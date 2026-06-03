from pydantic import BaseModel, Field, field_validator
from pydantic import ConfigDict
from typing import List, Optional, Dict
from datetime import datetime

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    user_id: Optional[str] = "default_user"

class EscalationSummary(BaseModel):
    dominant_emotion: str
    session_length: int
    repeat_issues: int
    category: str
    recommendation: str

class ChatResponse(BaseModel):
    response: str
    emotion: str
    emotion_confidence: float
    repeat_issue: bool
    repeat_issue_count: int
    negative_streak: int  # Added for frontend sync — avoids client-side divergence after refresh
    escalation_flag: bool
    escalation_summary: Optional[EscalationSummary] = None
    session_id: str
    user_message_id: int
    assistant_message_id: int

class FeedbackRequest(BaseModel):
    message_id: Optional[int] = None
    response_text: str
    retrieved_chunks: Optional[str] = None
    emotion_label: Optional[str] = None
    rating: str = Field(..., description="'up' or 'down'")

    @field_validator("rating")
    @classmethod
    def rating_must_be_valid(cls, v: str) -> str:
        if v not in ("up", "down"):
            raise ValueError("rating must be 'up' or 'down'")
        return v

class MessageSchema(BaseModel):
    id: int
    role: str
    content: str
    emotion: Optional[str] = None
    feedback: Optional[str] = None
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)

class SessionStateResponse(BaseModel):
    session_id: str
    user_id: str
    start_time: datetime
    escalation_status: bool
    repeat_issue_count: int
    negative_streak: int
    sentiment_trend: float
    messages: List[MessageSchema]

class AnalyticsResponse(BaseModel):
    total_sessions: int
    escalated_sessions: int
    escalation_rate: float
    average_session_length: float
    positive_feedback_count: int
    negative_feedback_count: int
    quality_score: Optional[float] = None
    emotion_distribution: Dict[str, int]

class EscalationRequest(BaseModel):
    session_id: str
    reason: Optional[str] = None

class ModelMetricsResponse(BaseModel):
    total_predictions: int
    emotion_distribution: Dict[str, int]
    live_accuracy_estimate: float
    f1_score_per_class: Dict[str, float]

class SessionSummary(BaseModel):
    id: str
    user_id: str
    start_time: datetime
    escalation_status: bool
    preview: str
    emotion: Optional[str] = None

class SessionListResponse(BaseModel):
    sessions: List[SessionSummary]

class CustomerSummary(BaseModel):
    user_id: str
    status: str
    lifetime_value: str
    tickets: int
    last_seen: datetime

class CustomerListResponse(BaseModel):
    customers: List[CustomerSummary]
