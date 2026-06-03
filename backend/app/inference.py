import os
import logging
import threading
import torch
import numpy as np
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from .config import settings

logger = logging.getLogger(__name__)

EMOTION_LABELS = ["Angry", "Frustrated", "Confused", "Neutral", "Positive"]
MODEL_PATH = "models/emotion"

class EmotionClassifier:
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        logger.info(f"Emotion classifier using device: {self.device}")
        
        # Determine model path (try RoBERTa first, fallback to DistilBERT)
        model_path = settings.EMOTION_MODEL_PATH_ROBERTA
        if not os.path.exists(os.path.join(model_path, "config.json")):
            logger.info(f"RoBERTa model not found at {model_path}. Falling back to DistilBERT at {settings.EMOTION_MODEL_PATH}...")
            model_path = settings.EMOTION_MODEL_PATH
            if not os.path.exists(os.path.join(model_path, "config.json")):
                raise FileNotFoundError(
                    f"Neither RoBERTa nor DistilBERT model checkpoints found. "
                    f"Please run training/emotion/train.py first."
                )
            logger.info("DistilBERT model fallback verified.")
            
        logger.info(f"Loading fine-tuned emotion model from {model_path}...")
        self.tokenizer = AutoTokenizer.from_pretrained(model_path)
        
        # Use torch.float16 on CUDA for optimized inference speed and VRAM footprint
        self.model_dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.model = AutoModelForSequenceClassification.from_pretrained(
            model_path,
            torch_dtype=self.model_dtype
        )
            
        self.model.to(self.device)
        self.model.eval()

    def predict(self, text: str):
        inputs = self.tokenizer(text, return_tensors="pt", truncation=True, max_length=256, padding=True)
        inputs = {k: v.to(self.device) for k, v in inputs.items()}

        with torch.no_grad():
            outputs = self.model(**inputs)
            logits = outputs.logits
            probs = torch.softmax(logits, dim=-1).cpu().numpy()[0]

        pred_idx = int(np.argmax(probs))
        emotion = EMOTION_LABELS[pred_idx]
        confidence = float(probs[pred_idx])

        # ── Hybrid rule-based signal boost ───────────────────────────────────
        # GoEmotions-trained models struggle with implicit/descriptive complaints
        # that lack emotionally charged words (e.g. "been waiting 5 days" reads
        # as Neutral to the classifier). When the model returns Neutral or Positive
        # with low-to-moderate confidence, we scan for complaint signals and
        # upgrade to Frustrated or Angry accordingly.
        if emotion in ("Neutral", "Positive", "Confused") and confidence < 0.85:
            upgraded = self._rule_based_signal(text)
            if upgraded:
                logger.info(
                    f"Rule-based signal override: '{emotion}' → '{upgraded}' "
                    f"(model confidence was {confidence:.2f})"
                )
                emotion = upgraded
                confidence = 0.60  # synthetic confidence for overridden label

        return emotion, confidence

    # Complaint signal patterns — keyed by target emotion
    _FRUSTRATED_SIGNALS = [
        "waiting", "still hasn't", "still not", "no update", "every time",
        "same status", "days ago", "week ago", "weeks ago", "not moving",
        "hasn't moved", "haven't received", "never received", "not received",
        "nobody helped", "no response", "no reply", "not resolved",
        "keep waiting", "still waiting", "again and again", "multiple times",
        "called already", "contacted already", "already contacted",
        "still pending", "not delivered yet", "delayed", "where is my order",
        "where is my package", "not updated", "no movement",
    ]

    _ANGRY_SIGNALS = [
        "unacceptable", "ridiculous", "disgusting", "worst", "terrible",
        "completely wrong", "cheated", "fraud", "scam", "lied", "not okay",
        "not acceptable", "this is outrageous", "fed up", "done with",
        "never again", "demand", "immediately", "right now", "fix this",
        "useless", "pathetic", "waste of money", "robbed", "stolen",
        "third time", "fourth time", "same problem again",
    ]

    def _rule_based_signal(self, text: str) -> str | None:
        """Return an upgraded emotion label if complaint signals are found, else None."""
        t = text.lower()
        # Check Angry signals first (stronger)
        for signal in self._ANGRY_SIGNALS:
            if signal in t:
                return "Angry"
        # Then Frustrated
        for signal in self._FRUSTRATED_SIGNALS:
            if signal in t:
                return "Frustrated"
        return None

# Singleton classifier instance with thread lock for safe concurrent init
_classifier = None
_classifier_lock = threading.Lock()

def get_emotion_classifier():
    global _classifier
    if _classifier is None:
        with _classifier_lock:
            # Double-checked locking
            if _classifier is None:
                _classifier = EmotionClassifier()
    return _classifier

