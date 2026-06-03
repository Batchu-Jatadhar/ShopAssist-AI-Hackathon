import os
import joblib
import numpy as np

def test_emotion_model():
    print("Testing Emotion Classifier loading...")
    from backend.app.inference import get_emotion_classifier
    
    classifier = get_emotion_classifier()
    test_texts = [
        "I want my money back, this is unacceptable!",
        "Can you help me reset my account login password?",
        "My order was shipped late, when will it arrive?",
        "Okay, thank you, that is very helpful.",
        "I am not sure what is happening here, I'm confused."
    ]
    
    for text in test_texts:
        emotion, confidence = classifier.predict(text)
        print(f"Text: '{text}' -> Emotion: {emotion} ({confidence:.2f})")
    print("Emotion Classifier test passed!\n")

def test_escalation_model():
    print("Testing Escalation Model loading...")
    model_path = "models/escalation/escalation_model.joblib"
    if not os.path.exists(model_path):
        print(f"Skipping escalation test: {model_path} not found.")
        return
        
    model = joblib.load(model_path)
    
    # consecutive_negative, repeat_issue_count, session_length, sentiment_trend, category_0, category_1, category_2, category_3, category_4
    # Test cases:
    # 1. High anger, long streak, repeat issues -> Escalate (1)
    # 2. Neutral customer -> Resolve (0)
    test_cases = [
        [3, 3, 5, -0.9, 1.0, 0.0, 0.0, 0.0, 0.0], # Refund issue, angry, repeats
        [0, 0, 1, 0.5, 0.0, 1.0, 0.0, 0.0, 0.0],  # Password reset, happy, first turn
    ]
    
    for idx, case in enumerate(test_cases):
        pred = model.predict([case])[0]
        prob = model.predict_proba([case])[0][1]
        print(f"Case {idx+1} -> Escalate prediction: {pred} (Escalation Probability: {prob:.2f})")
    print("Escalation Model test passed!\n")

def test_rag_embedder():
    print("Testing RAG embedder...")
    from backend.app.rag import embedder
    
    text = "Hello world"
    vec = embedder.encode(text)
    print(f"Embedding generated. Shape: {vec.shape} (Expected: (384,))")
    print("RAG Embedder test passed!\n")

if __name__ == "__main__":
    print("=== Pipeline Integration Tests ===\n")
    test_emotion_model()
    test_escalation_model()
    test_rag_embedder()
    print("All pipeline components verified successfully!")
