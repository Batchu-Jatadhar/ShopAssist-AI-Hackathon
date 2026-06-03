"""
One-shot reward model training using synthetic data.
Run this when the DB has fewer than 5 feedback records.
"""
import os
import json
import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

SAMPLES = [
    ("I apologize for the frustration. Based on our [Refund Policy], you can request a full refund within 30 days.", "up", "Angry"),
    ("I can help you reset your password. According to [Password Reset], click Forgot Password on the login page.", "up", "Confused"),
    ("I understand this is frustrating. Let me help resolve this immediately per our [Refund Policy].", "up", "Frustrated"),
    ("Thank you for reaching out! Based on [Shipping Options], standard shipping takes 3-5 business days.", "up", "Positive"),
    ("According to [Accepted Payment Methods], we accept Visa, Mastercard, PayPal, Apple Pay and Google Pay.", "up", "Neutral"),
    ("Per [Order Cancellation], you can cancel within 1 hour of placing the order via your dashboard.", "up", "Neutral"),
    ("I see this is a repeat issue and I apologize. Per [Refund Policy], refunds are processed in 5-7 business days.", "up", "Frustrated"),
    ("Let me make this clear and easy. According to [Password Reset], a reset link is sent to your email and is valid for 2 hours.", "up", "Confused"),
    ("I am not sure how to help with that. Please contact support.", "down", "Angry"),
    ("Wait for 2 hours and try again.", "down", "Confused"),
    ("Shipping is fast.", "down", "Frustrated"),
    ("I cannot process this request at this time.", "down", "Angry"),
    ("Please read our FAQ for more information.", "down", "Neutral"),
    ("Sorry for the inconvenience.", "down", "Angry"),
]

df = pd.DataFrame(SAMPLES * 10, columns=["response_text", "rating", "emotion_label"])
df["label"] = df["rating"].apply(lambda r: 1 if r == "up" else 0)
df["features_text"] = "Emotion: " + df["emotion_label"] + " | Text: " + df["response_text"]

vectorizer = TfidfVectorizer(max_features=500, stop_words="english")
X = vectorizer.fit_transform(df["features_text"])
y = df["label"]

model = LogisticRegression(class_weight="balanced", max_iter=500)
model.fit(X, y)
acc = accuracy_score(y, model.predict(X))
print(f"Accuracy: {acc:.4f}  |  Samples: {len(df)}")

os.makedirs("models/reward_model", exist_ok=True)
joblib.dump(model, "models/reward_model/reward_classifier.joblib")
joblib.dump(vectorizer, "models/reward_model/tfidf_vectorizer.joblib")
with open("models/reward_model/metrics.json", "w") as f:
    json.dump({"total_samples": len(df), "accuracy": float(acc)}, f, indent=2)

print("Reward model saved to models/reward_model/")
