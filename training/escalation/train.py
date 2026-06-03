import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix

# ── Feature columns (13 total: 10 original + 3 new) ──────────────────────────
FEATURE_COLS = [
    "consecutive_negative",   # how many consecutive angry/frustrated msgs
    "repeat_issue_count",     # deduplicated repeat-issue counter
    "session_length",         # number of turns so far
    "sentiment_trend",        # rolling mean sentiment (-1..1)
    "category_0",             # Refund
    "category_1",             # Shipping
    "category_2",             # Account
    "category_3",             # Technical
    "category_4",             # Payment
    "category_5",             # Order
    # ── NEW ──────────────────────────────────────────────────────────────────
    "message_length_score",   # 1.0 if avg_msg_len<20, 0.5 if <50, else 0.0
    "punctuation_score",      # min((!+?) count / 3, 1.0)
    "urgency_score",          # 1.0 if gap<15s, 0.5 if <30s, else 0.0
]


def generate_synthetic_data(num_samples: int = 2000) -> tuple[pd.DataFrame, np.ndarray]:
    """Generate synthetic support-ticket training data for all 13 features."""
    rng = np.random.default_rng(42)

    # ── Original features ────────────────────────────────────────────────────
    consecutive_negative = rng.integers(0, 5, size=num_samples)
    repeat_issue_count   = rng.integers(0, 5, size=num_samples)
    session_length       = rng.integers(1, 12, size=num_samples)
    sentiment_trend      = rng.uniform(-1.0, 1.0, size=num_samples)
    category             = rng.integers(0, 6, size=num_samples)

    # ── New Feature 1: message_length_score ──────────────────────────────────
    # Simulate rolling-average message lengths that correlate with frustration.
    # Short messages are more likely when user is terse / angry.
    # Distribution: skewed so that ~30 % of sessions have avg < 50 chars.
    avg_msg_len = rng.exponential(scale=60, size=num_samples).clip(5, 300)
    # Bias: angry sessions tend to have shorter messages
    avg_msg_len = np.where(consecutive_negative >= 2, avg_msg_len * 0.5, avg_msg_len)
    message_length_score = np.where(
        avg_msg_len < 20, 1.0,
        np.where(avg_msg_len < 50, 0.5, 0.0)
    )

    # ── New Feature 2: punctuation_score ─────────────────────────────────────
    # Simulate raw punctuation counts (! and ?).
    # Frustrated / angry users tend to use more exclamation/question marks.
    base_punct = rng.poisson(lam=0.4, size=num_samples).astype(float)
    extra_punct = np.where(consecutive_negative >= 2, rng.poisson(lam=2.0, size=num_samples), 0)
    punct_count = (base_punct + extra_punct).clip(0, 9)
    punctuation_score = np.clip(punct_count / 3.0, 0.0, 1.0)

    # ── New Feature 3: urgency_score ─────────────────────────────────────────
    # Simulate inter-message gap in seconds.
    # Urgent users type quickly; roughly 20 % of sessions are very fast.
    gap_seconds = rng.exponential(scale=45, size=num_samples)
    # Angry sessions tend to have shorter gaps
    gap_seconds = np.where(consecutive_negative >= 2, gap_seconds * 0.4, gap_seconds)
    urgency_score = np.where(
        gap_seconds < 15, 1.0,
        np.where(gap_seconds < 30, 0.5, 0.0)
    )

    # ── Label generation ─────────────────────────────────────────────────────
    y = []
    for i in range(num_samples):
        score = 0.0

        # Original signals
        if consecutive_negative[i] >= 2:
            score += 0.5
        if repeat_issue_count[i] >= 2:
            score += 0.4
        if sentiment_trend[i] < -0.3:
            score += 0.3
        if category[i] in [0, 3, 5]:          # Refund, Technical, Order
            score += 0.2
        if session_length[i] > 5:
            score += 0.1

        # New signals
        score += message_length_score[i] * 0.25   # short msgs → escalate sooner
        score += punctuation_score[i]   * 0.30   # high punctuation → strong signal
        score += urgency_score[i]       * 0.20   # rapid fire → urgent

        # Sigmoid to get escalation probability
        prob = 1.0 / (1.0 + np.exp(-10.0 * (score - 0.75)))
        prob = float(np.clip(prob, 0.0, 1.0))
        y.append(int(rng.choice([0, 1], p=[1.0 - prob, prob])))

    y = np.array(y)

    # ── Assemble DataFrame ────────────────────────────────────────────────────
    df_base = pd.DataFrame({
        "consecutive_negative": consecutive_negative,
        "repeat_issue_count":   repeat_issue_count,
        "session_length":       session_length,
        "sentiment_trend":      sentiment_trend,
        "category":             category,
    })

    # One-hot encode category, ensuring all 6 columns always exist
    cat_dummies = pd.get_dummies(df_base["category"], prefix="category")
    for i in range(6):
        col = f"category_{i}"
        if col not in cat_dummies.columns:
            cat_dummies[col] = 0

    df = pd.concat([df_base.drop("category", axis=1), cat_dummies], axis=1)

    # Append new feature columns
    df["message_length_score"] = message_length_score
    df["punctuation_score"]    = punctuation_score
    df["urgency_score"]        = urgency_score

    # Guarantee column order matches FEATURE_COLS exactly
    df = df[FEATURE_COLS]

    return df, y


def main():
    print("=" * 60)
    print("Escalation Model Training  —  13-feature Random Forest")
    print("=" * 60)

    print("\n[1/4] Generating synthetic training data (2 000 samples)...")
    X, y = generate_synthetic_data(2000)
    print(f"      Escalation rate in dataset: {y.mean():.1%}")
    print(f"      Features ({len(X.columns)}): {list(X.columns)}")

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print("\n[2/4] Training Random Forest classifier...")
    model = RandomForestClassifier(
        n_estimators=150,
        max_depth=6,
        min_samples_leaf=4,
        class_weight="balanced",   # handles label imbalance
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)

    print("\n[3/4] Evaluation results:")
    print(f"      Accuracy : {accuracy_score(y_test, y_pred):.4f}")
    print("\n      Classification Report:")
    print(classification_report(y_test, y_pred, target_names=["No Escalate", "Escalate"]))
    print("      Confusion Matrix:")
    print(confusion_matrix(y_test, y_pred))

    # Feature importances
    importances = sorted(
        zip(FEATURE_COLS, model.feature_importances_),
        key=lambda x: x[1], reverse=True
    )
    print("\n      Feature Importances (top 5):")
    for feat, imp in importances[:5]:
        print(f"        {feat:<28} {imp:.4f}")

    # ── Persist artifacts ─────────────────────────────────────────────────────
    print("\n[4/4] Saving model artifacts...")
    os.makedirs("models/escalation", exist_ok=True)

    model_path = "models/escalation/escalation_model.joblib"
    joblib.dump(model, model_path)
    print(f"      Model -> {model_path}")

    # Save feature list to both filenames used in the codebase
    for fname in ("features.json", "feature_names.json"):
        fpath = f"models/escalation/{fname}"
        with open(fpath, "w") as f:
            json.dump(FEATURE_COLS, f, indent=2)
        print(f"      Features -> {fpath}")

    print("\nDone. OK")


if __name__ == "__main__":
    main()
