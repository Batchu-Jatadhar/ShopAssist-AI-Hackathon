from pydantic_settings import BaseSettings
from pydantic import ConfigDict


class Settings(BaseSettings):
    # Database / Cache
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/customer_care"
    REDIS_URL: str = "redis://localhost:6379/0"

    # Security — override via .env in production
    JWT_SECRET: str = "super-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Model paths
    EMOTION_MODEL_PATH: str = "models/emotion"
    EMOTION_MODEL_PATH_ROBERTA: str = "models/emotion_roberta"
    ESCALATION_MODEL_PATH: str = "models/escalation/escalation_model.joblib"

    # RAG / Embedding
    EMBEDDING_MODEL_NAME: str = "all-MiniLM-L6-v2"

    # LLM
    OLLAMA_HOST: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "mistral:7b-instruct-q4_K_M"

    # API authentication
    API_KEY: str = "your_api_key_here"

    # CORS — comma-separated list of allowed origins
    ALLOWED_ORIGINS: str = "http://localhost:5173"

    model_config = ConfigDict(env_file=".env", extra="ignore")


settings = Settings()
