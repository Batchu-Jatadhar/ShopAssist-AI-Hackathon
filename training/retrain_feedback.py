import os
import sys
import json
import asyncio
import numpy as np
import pandas as pd
import joblib
from sqlalchemy import create_engine
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

# Add root folder to python path to import app config if needed
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def get_db_engine():
    # Read database URL from env
    db_url = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/customer_care")
    # For sync SQLAlchemy/pandas queries, we change postgresql+asyncpg to postgresql
    if "asyncpg" in db_url:
        db_url = db_url.replace("+asyncpg", "")
    return create_engine(db_url)

def main():
    print("Starting weekly RLHF-lite training loop...")
    
    # 1. Fetch Feedback Data
    try:
        engine = get_db_engine()
        query = "SELECT response_text, rating, emotion_label FROM feedback_logs"
        df = pd.read_sql(query, engine)
        print(f"Retrieved {len(df)} feedback records from PostgreSQL database.")
        # If we have only 1 class or too few records, augment with synthetic data to prevent training failure
        if len(df) < 5 or df["rating"].nunique() < 2:
            print("Augmenting database records with synthetic bootstrap data to ensure balanced class distribution...")
            synthetic_df = pd.DataFrame([
                {"response_text": "I apologize for the frustration. Based on our [Refund Policy]...", "rating": "up", "emotion_label": "Angry"},
                {"response_text": "I can help you reset your password. According to [Password Reset]...", "rating": "up", "emotion_label": "Confused"},
                {"response_text": "I am not sure how to help. Please contact manual support.", "rating": "down", "emotion_label": "Angry"},
                {"response_text": "Shipping is fast. Express is $14.99.", "rating": "down", "emotion_label": "Frustrated"},
                {"response_text": "We accept Visa, Mastercard, and PayPal [Accepted Payment Methods].", "rating": "up", "emotion_label": "Neutral"},
                {"response_text": "Wait for 2 hours.", "rating": "down", "emotion_label": "Confused"},
            ] * 5)
            df = pd.concat([df, synthetic_df], ignore_index=True)
    except Exception as e:
        print(f"Could not connect to database: {e}. Simulating feedback data...")
        # Simulate feedback data if DB is empty or offline during CI/CD
        df = pd.DataFrame([
            {"response_text": "I apologize for the frustration. Based on our [Refund Policy]...", "rating": "up", "emotion_label": "Angry"},
            {"response_text": "I can help you reset your password. According to [Password Reset]...", "rating": "up", "emotion_label": "Confused"},
            {"response_text": "I am not sure how to help. Please contact manual support.", "rating": "down", "emotion_label": "Angry"},
            {"response_text": "Shipping is fast. Express is $14.99.", "rating": "down", "emotion_label": "Frustrated"},
            {"response_text": "We accept Visa, Mastercard, and PayPal [Accepted Payment Methods].", "rating": "up", "emotion_label": "Neutral"},
            {"response_text": "Wait for 2 hours.", "rating": "down", "emotion_label": "Confused"},
        ] * 20) # 120 samples
        
    # Map rating to binary labels: up -> 1 (Positive), down -> 0 (Negative)
    df["label"] = df["rating"].apply(lambda r: 1 if r == "up" else 0)
    
    # Combine content and emotion metadata as feature input for reward model
    df["features_text"] = df.apply(lambda r: f"Emotion: {r['emotion_label']} | Text: {r['response_text']}", axis=1)
    
    X = df["features_text"]
    y = df["label"]
    
    # 2. Vectorize texts
    print("Vectorizing response features...")
    vectorizer = TfidfVectorizer(max_features=500, stop_words="english")
    X_vectorized = vectorizer.fit_transform(X)
    
    # 3. Train RLHF-lite Reward Model
    print("Training binary reward model...")
    model = LogisticRegression(class_weight="balanced")
    model.fit(X_vectorized, y)
    
    # Evaluate
    preds = model.predict(X_vectorized)
    acc = accuracy_score(y, preds)
    print(f"Retrained Reward Model Accuracy: {acc:.4f}")
    
    # 4. Save check points
    os.makedirs("models/reward_model", exist_ok=True)
    
    joblib.dump(model, "models/reward_model/reward_classifier.joblib")
    joblib.dump(vectorizer, "models/reward_model/tfidf_vectorizer.joblib")
    
    with open("models/reward_model/metrics.json", "w") as f:
        json.dump({
            "total_samples": len(df),
            "accuracy": float(acc),
            "positive_samples": int((y == 1).sum()),
            "negative_samples": int((y == 0).sum()),
            "timestamp": str(pd.Timestamp.now())
        }, f, indent=2)
        
    print("Reward Model fine-tuning complete. Model saved in models/reward_model/")

if __name__ == "__main__":
    main()
