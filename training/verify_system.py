import os
import sys
import json
import asyncio
import torch

# Ensure parent directory is in path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def check_model_files():
    print("--- 1. MODEL FILES ---")
    files = {
        "models/emotion/model.safetensors": (True, 200 * 1024 * 1024),
        "models/emotion/config.json": (False, 0),
        "models/emotion/tokenizer_config.json": (False, 0),
        "models/escalation/escalation_model.joblib": (False, 0),
        "models/escalation/feature_names.json": (False, 0)
    }
    
    passed = True
    reasons = []
    for path, (check_size, min_size) in files.items():
        if not os.path.exists(path):
            passed = False
            reasons.append(f"File {path} does not exist.")
        elif check_size:
            sz = os.path.getsize(path)
            if sz < min_size:
                passed = False
                reasons.append(f"File {path} size is {sz/(1024*1024):.1f}MB (expected > 200MB).")
                
    if passed:
        print("PASS: All model files exist with correct sizes.")
        return True, "All model files exist with correct sizes."
    else:
        reason = " | ".join(reasons)
        print(f"FAIL: {reason}")
        return False, reason

def check_emotion_model():
    print("\n--- 2. EMOTION MODEL ---")
    try:
        from transformers import AutoTokenizer, AutoModelForSequenceClassification
        MODEL_PATH = "models/emotion"
        tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH)
        model = AutoModelForSequenceClassification.from_pretrained(MODEL_PATH)
        
        sentences = [
            "I am so angry this is completely unacceptable",
            "This is really frustrating nothing is working",
            "I don't understand how to reset my password",
            "I need help with my order",
            "Thank you this worked perfectly"
        ]
        
        labels = ["Angry", "Frustrated", "Confused", "Neutral", "Positive"]
        
        for s in sentences:
            inputs = tokenizer(s, return_tensors="pt", truncation=True, max_length=128, padding=True)
            with torch.no_grad():
                outputs = model(**inputs)
                logits = outputs.logits
                probs = torch.softmax(logits, dim=-1).numpy()[0]
                idx = probs.argmax()
                print(f"  Text: '{s}' -> Emotion: {labels[idx]} ({probs[idx]:.2f})")
                
        print("PASS: Emotion model loaded and ran successfully.")
        return True, "Emotion model loaded and ran successfully."
    except Exception as e:
        print(f"FAIL: {e}")
        return False, str(e)

def check_escalation_model():
    print("\n--- 3. ESCALATION MODEL ---")
    try:
        import joblib
        model = joblib.load("models/escalation/escalation_model.joblib")
        # Run prediction on a sample vector
        sample = [[0, 0, 1, 0.0, 0, 0, 0, 0, 1]]
        pred = model.predict(sample)[0]
        print(f"  Prediction on sample: {pred}")
        print("PASS: Escalation model loaded and predicted successfully.")
        return True, "Escalation model loaded and predicted successfully."
    except Exception as e:
        print(f"FAIL: {e}")
        return False, str(e)

async def check_database():
    print("\n--- 4. DATABASE ---")
    try:
        from sqlalchemy.ext.asyncio import create_async_engine
        from sqlalchemy import text
        from backend.app.config import settings
        
        engine = create_async_engine(settings.DATABASE_URL)
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
            
            tables = ["user_sessions", "chat_messages", "feedback_logs", "knowledge_documents", "escalation_queue"]
            missing = []
            for t in tables:
                try:
                    await conn.execute(text(f"SELECT 1 FROM {t} LIMIT 1"))
                except Exception:
                    missing.append(t)
            
            if missing:
                reason = f"Missing tables: {', '.join(missing)}"
                print(f"FAIL: {reason}")
                return False, reason
                
        print("PASS: Connected to PostgreSQL and all tables are present.")
        return True, "Connected to PostgreSQL and all tables are present."
    except Exception as e:
        print(f"FAIL: {e}")
        return False, str(e)

async def check_redis():
    print("\n--- 5. REDIS ---")
    try:
        import redis.asyncio as aioredis
        from backend.app.config import settings
        r = aioredis.from_url(settings.REDIS_URL)
        await r.set("test_verify_key", "hello", ex=5)
        val = await r.get("test_verify_key")
        if val == b"hello" or val == "hello":
            print("PASS: Redis connection, set, and get succeeded.")
            return True, "Redis connection, set, and get succeeded."
        else:
            reason = f"Unexpected redis value: {val}"
            print(f"FAIL: {reason}")
            return False, reason
    except Exception as e:
        print(f"FAIL: {e}")
        return False, str(e)

async def check_ollama():
    print("\n--- 6. OLLAMA ---")
    try:
        from backend.app.config import settings
        import httpx
        url = settings.OLLAMA_HOST or "http://localhost:11434"
        
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(f"{url}/api/tags")
            if resp.status_code != 200:
                reason = f"Ollama returned status code {resp.status_code}"
                print(f"FAIL: {reason}")
                return False, reason
                
            data = resp.json()
            models = [m["name"] for m in data.get("models", [])]
            target = "mistral:7b-instruct-q4_K_M"
            
            has_mistral = any(target in m or "mistral" in m for m in models)
            if not has_mistral:
                reason = f"Ollama model {target} not pulled. Available: {models}"
                print(f"FAIL: {reason}")
                return False, reason
                
            payload = {
                "model": "mistral:7b-instruct-q4_K_M" if any(target in m for m in models) else "mistral",
                "messages": [{"role": "user", "content": "Say 'hello' in one word."}],
                "stream": False
            }
            chat_resp = await client.post(f"{url}/api/chat", json=payload)
            chat_data = chat_resp.json()
            reply = chat_data["message"]["content"].strip()
            print(f"  Test response: '{reply}'")
            print("PASS: Ollama is running and responding.")
            return True, "Ollama is running and responding."
    except Exception as e:
        print(f"FAIL: {e}")
        return False, str(e)

async def check_rag():
    print("\n--- 7. RAG PIPELINE ---")
    try:
        from sqlalchemy.ext.asyncio import create_async_engine
        from sqlalchemy import text
        from backend.app.config import settings
        
        engine = create_async_engine(settings.DATABASE_URL)
        async with engine.connect() as conn:
            res = await conn.execute(text("SELECT count(*) FROM knowledge_documents"))
            count = res.scalar() or 0
            if count == 0:
                reason = "Knowledge base is empty. Add FAQ documents and run rag.py initialization"
                print(f"FAIL: {reason}")
                return False, reason
                
            from backend.app.database import async_session
            from backend.app.rag import search_relevant_chunks
            async with async_session() as db:
                results = await search_relevant_chunks(db, "how do I get a refund", top_k=1)
                if not results:
                    reason = "Search query returned 0 results"
                    print(f"FAIL: {reason}")
                    return False, reason
                    
            print(f"PASS: Knowledge base has {count} documents. Test query succeeded.")
            return True, f"Knowledge base has {count} documents. Test query succeeded."
    except Exception as e:
        print(f"FAIL: {e}")
        return False, str(e)

async def check_backend_api():
    print("\n--- 8. BACKEND API ---")
    import subprocess
    import time
    import httpx
    process = None
    try:
        # Check if server is already running
        async with httpx.AsyncClient(timeout=2.0) as client:
            try:
                h_resp = await client.get("http://localhost:8000/health")
                if h_resp.status_code == 200:
                    print("  FastAPI server is already running. Testing existing server...")
                    c_resp = await client.post("http://localhost:8000/chat", json={
                        "message": "hello",
                        "user_id": "test_verify"
                    })
                    if c_resp.status_code == 200:
                        print("PASS: Server endpoints returned 200 OK.")
                        return True, "Server endpoints returned 200 OK."
            except Exception:
                pass

        print("  Starting FastAPI server in subprocess...")
        process = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "backend.app.main:app", "--port", "8000"],
            env={**os.environ, "PYTHONPATH": "."},
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        time.sleep(3.0)
        
        async with httpx.AsyncClient(timeout=5.0) as client:
            h_resp = await client.get("http://localhost:8000/health")
            c_resp = await client.post("http://localhost:8000/chat", json={
                "message": "hello",
                "user_id": "test_verify"
            })
            
            if h_resp.status_code == 200 and c_resp.status_code == 200:
                print("PASS: Server endpoints returned 200 OK.")
                return True, "Server endpoints returned 200 OK."
            else:
                reason = f"Health: {h_resp.status_code}, Chat: {c_resp.status_code}"
                print(f"FAIL: {reason}")
                return False, reason
    except Exception as e:
        print(f"FAIL: {e}")
        return False, str(e)
    finally:
        if process:
            process.terminate()
            process.wait()

def check_frontend():
    print("\n--- 9. FRONTEND ---")
    passed = True
    reasons = []
    
    env_file = ".env"
    if not os.path.exists(env_file):
        env_file = ".env.example"
        
    has_env_var = False
    if os.path.exists(env_file):
        with open(env_file, "r", encoding="utf-8") as f:
            content = f.read()
            if "VITE_API_BASE_URL" in content:
                has_env_var = True
                
    if not has_env_var:
        passed = False
        reasons.append("VITE_API_BASE_URL not set in env config file.")
        
    chatbot_file = "src/components/EmotionChatbot.jsx"
    if os.path.exists(chatbot_file):
        with open(chatbot_file, "r", encoding="utf-8") as f:
            content = f.read()
            if "api.anthropic.com" in content or "api.openai.com" in content:
                passed = False
                reasons.append("Found cloud vendor references (api.anthropic.com or api.openai.com) in chatbot code.")
    else:
        passed = False
        reasons.append("src/components/EmotionChatbot.jsx does not exist.")
        
    if passed:
        print("PASS: Frontend references are clean and base URL variable is defined.")
        return True, "Frontend references are clean and base URL variable is defined."
    else:
        reason = " | ".join(reasons)
        print(f"FAIL: {reason}")
        return False, reason

async def run_all():
    results = {}
    
    # 1. Model Files
    r_model_files, msg_model_files = check_model_files()
    results["MODEL FILES"] = (r_model_files, msg_model_files)
    
    # 2. Emotion Model
    r_em, msg_em = check_emotion_model()
    results["EMOTION MODEL"] = (r_em, msg_em)
    
    # 3. Escalation Model
    r_esc, msg_esc = check_escalation_model()
    results["ESCALATION MODEL"] = (r_esc, msg_esc)
    
    # 4. Database
    r_db, msg_db = await check_database()
    results["DATABASE"] = (r_db, msg_db)
    
    # 5. Redis
    r_redis, msg_redis = await check_redis()
    results["REDIS"] = (r_redis, msg_redis)
    
    # 6. Ollama
    r_ollama, msg_ollama = await check_ollama()
    results["OLLAMA"] = (r_ollama, msg_ollama)
    
    # 7. RAG Pipeline
    r_rag, msg_rag = await check_rag()
    results["RAG PIPELINE"] = (r_rag, msg_rag)
    
    # 8. Backend API
    r_api, msg_api = await check_backend_api()
    results["BACKEND API"] = (r_api, msg_api)
    
    # 9. Frontend
    r_fe, msg_fe = check_frontend()
    results["FRONTEND"] = (r_fe, msg_fe)
    
    passed_count = sum(1 for res, _ in results.values() if res)
    failed_count = len(results) - passed_count
    
    print("\n==================================================")
    print("FINAL VERIFICATION SUMMARY")
    print("==================================================")
    print(f"PASSED: {passed_count}/{len(results)}")
    print(f"FAILED: {failed_count}/{len(results)}")
    print("==================================================")
    
    for name, (res, reason) in results.items():
        status = "PASS" if res else "FAIL"
        print(f"[{status}] {name}: {reason}")
        
    if failed_count > 0:
        print("\n=== RECOMMENDED FIX COMMANDS ===")
        if not results["MODEL FILES"][0]:
            print("  [FIX] MODEL FILES: Run 'python training/emotion/train.py' and 'python training/escalation/train.py'")
        if not results["EMOTION MODEL"][0]:
            print("  [FIX] EMOTION MODEL: Install torch & transformers: 'pip install transformers torch numpy'")
        if not results["ESCALATION MODEL"][0]:
            print("  [FIX] ESCALATION MODEL: Install scikit-learn & joblib: 'pip install scikit-learn joblib'")
        if not results["DATABASE"][0] or not results["REDIS"][0]:
            print("  [FIX] DATABASE/REDIS: Start Docker containers by running 'docker-compose up -d'")
        if not results["OLLAMA"][0]:
            print("  [FIX] OLLAMA: Run 'ollama run mistral:7b-instruct-q4_K_M'")
        if not results["RAG PIPELINE"][0]:
            print("  [FIX] RAG PIPELINE: Run database setup 'python backend/app/migrate.py'")
        if not results["BACKEND API"][0]:
            print("  [FIX] BACKEND API: Start server 'uvicorn backend.app.main:app --port 8000'")
        if not results["FRONTEND"][0]:
            print("  [FIX] FRONTEND: Create .env and set VITE_API_BASE_URL=http://localhost:8000")

if __name__ == "__main__":
    asyncio.run(run_all())
