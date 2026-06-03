import requests
import sys
from backend.app.config import settings

BASE_URL = "http://localhost:8000"
API_KEY = settings.API_KEY

def log_test(name, success, info=""):
    status = "PASS" if success else "FAIL"
    details = f" - {info}" if info else ""
    print(f"[{status}] {name}{details}", flush=True)

def run_tests():
    print("==================================================", flush=True)
    print("RUNNING EMOTION-AWARE CHATBOT INTEGRATION TESTS", flush=True)
    print("==================================================\n", flush=True)

    session_id = None
    user_msg_id = None
    assistant_msg_id = None
    headers = {"Authorization": f"Bearer {API_KEY}"}

    # 1. Health check
    try:
        res = requests.get(f"{BASE_URL}/health")
        if res.status_code == 200:
            data = res.json()
            log_test("GET /health", True, f"GPU: {data.get('gpu_name', 'N/A')}, Ollama Model: {data.get('ollama_model')}")
        else:
            log_test("GET /health", False, f"Status code: {res.status_code}")
            sys.exit(1)
    except Exception as e:
        log_test("GET /health", False, str(e))
        sys.exit(1)

    # 2. Chat initialization (Neutral message)
    try:
        body = {
            "message": "Hello, can you explain the refund policy?",
            "session_id": None,
            "user_id": "test_user_e2e"
        }
        res = requests.post(f"{BASE_URL}/chat", json=body)
        if res.status_code in (200, 201):
            data = res.json()
            session_id = data.get("session_id")
            log_test("POST /chat (Init)", True, f"New Session ID: {session_id}")
        else:
            log_test("POST /chat (Init)", False, f"Status code: {res.status_code}")
    except Exception as e:
        log_test("POST /chat (Init)", False, str(e))

    if not session_id:
        print("Skipping dependent tests due to initial chat failure.", flush=True)
        sys.exit(1)

    # 3. Chat message (Angry sentiment to trigger emotion classification + RAG)
    try:
        body = {
            "message": "I am so mad! This is taking too long and I demand my money back right now!",
            "session_id": session_id,
            "user_id": "test_user_e2e"
        }
        res = requests.post(f"{BASE_URL}/chat", json=body)
        if res.status_code in (200, 201):
            data = res.json()
            emotion = data.get("emotion")
            user_msg_id = data.get("user_message_id")
            assistant_msg_id = data.get("assistant_message_id")
            log_test("POST /chat (Angry)", emotion == "Angry", f"Detected Emotion: {emotion}, Response contains Refund references: {'Refund' in data.get('response') or 'refund' in data.get('response')}")
        else:
            log_test("POST /chat (Angry)", False, f"Status code: {res.status_code}")
    except Exception as e:
        log_test("POST /chat (Angry)", False, str(e))

    # 4. Feedback submission
    if assistant_msg_id:
        try:
            body = {
                "message_id": assistant_msg_id,
                "response_text": "Test response content",
                "emotion_label": "Angry",
                "rating": "up"
            }
            res = requests.post(f"{BASE_URL}/feedback", json=body)
            if res.status_code in (200, 201):
                log_test("POST /feedback (Upvote)", True)
            else:
                log_test("POST /feedback (Upvote)", False, f"Status code: {res.status_code}")
        except Exception as e:
            log_test("POST /feedback (Upvote)", False, str(e))
    else:
        log_test("POST /feedback (Upvote)", False, "Skipped - no assistant_message_id")

    # 5. Escalation logic
    try:
        body = {
            "session_id": session_id,
            "reason": "Test manual agent connection escalation"
        }
        res = requests.post(f"{BASE_URL}/escalate", json=body)
        if res.status_code in (200, 201):
            log_test("POST /escalate", True)
        else:
            log_test("POST /escalate", False, f"Status code: {res.status_code}")
    except Exception as e:
        log_test("POST /escalate", False, str(e))

    # 6. Analytics dashboard
    try:
        res = requests.get(f"{BASE_URL}/analytics", headers=headers)
        if res.status_code == 200:
            data = res.json()
            log_test("GET /analytics", True, f"Total Sessions: {data.get('total_sessions')}, Escalated Sessions: {data.get('escalated_sessions')}")
        else:
            log_test("GET /analytics", False, f"Status code: {res.status_code}")
    except Exception as e:
        log_test("GET /analytics", False, str(e))

    # 7. Model metrics
    try:
        res = requests.get(f"{BASE_URL}/model/metrics", headers=headers)
        if res.status_code == 200:
            data = res.json()
            log_test("GET /model/metrics", True, f"Total Predictions: {data.get('total_predictions')}, Live Accuracy Estimate: {data.get('live_accuracy_estimate')}")
        else:
            log_test("GET /model/metrics", False, f"Status code: {res.status_code}")
    except Exception as e:
        log_test("GET /model/metrics", False, str(e))

    print("\n==================================================", flush=True)
    print("INTEGRATION TESTS COMPLETE", flush=True)
    print("==================================================", flush=True)

if __name__ == "__main__":
    run_tests()
