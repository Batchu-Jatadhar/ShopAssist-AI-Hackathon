"""
setup_demo.py — Pre-demo environment verifier and DB cleaner
=============================================================
Run this from the project root before every demo:

    python setup_demo.py

What it does:
  1. Reads .env for DATABASE_URL (same source as the FastAPI app)
  2. Clears all chat sessions, messages, feedback logs, and
     escalation tickets — giving a fresh, clean demo state
  3. Verifies all 12 knowledge base documents are present in DB
  4. Checks that all 3 model checkpoints exist on disk
  5. Prints a colour-coded status report

Requirements:
  pip install psycopg2-binary python-dotenv
  (psycopg2-binary is the sync driver; the app uses asyncpg but
   this script runs synchronously for simplicity)
"""

import os
import sys

# Reconfigure stdout/stderr to use UTF-8 on Windows consoles to prevent UnicodeEncodeError
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

# ── Colour helpers ────────────────────────────────────────────────────────────
GREEN  = "\033[92m"
RED    = "\033[91m"
YELLOW = "\033[93m"
BOLD   = "\033[1m"
RESET  = "\033[0m"

def ok(label, detail=""):
    suffix = f"  {YELLOW}({detail}){RESET}" if detail else ""
    print(f"  {GREEN}✅{RESET} {label}{suffix}")

def fail(label, detail=""):
    suffix = f"  — {detail}" if detail else ""
    print(f"  {RED}❌{RESET} {label}{suffix}")

def warn(label, detail=""):
    suffix = f"  — {detail}" if detail else ""
    print(f"  {YELLOW}⚠️ {RESET} {label}{suffix}")

def section(title):
    print(f"\n{BOLD}{title}{RESET}")
    print("─" * 50)

# ── Load .env ─────────────────────────────────────────────────────────────────
def load_env():
    """Load variables from .env into os.environ without requiring dotenv."""
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    if not os.path.exists(env_path):
        return
    with open(env_path) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, _, value = line.partition("=")
            os.environ.setdefault(key.strip(), value.strip())

load_env()

# ── Resolve sync DB URL ───────────────────────────────────────────────────────
def get_sync_db_url():
    """
    Convert the asyncpg URL to a psycopg2-compatible sync URL.
    postgresql+asyncpg://... → postgresql://...
    """
    url = os.environ.get(
        "DATABASE_URL",
        "postgresql+asyncpg://postgres:postgres@localhost:5432/customer_care",
    )
    return url.replace("postgresql+asyncpg://", "postgresql://").replace(
        "postgres+asyncpg://", "postgresql://"
    )

# ── DB connection ─────────────────────────────────────────────────────────────
def get_connection():
    try:
        import psycopg2
    except ImportError:
        print(f"\n{RED}ERROR:{RESET} psycopg2 not installed.")
        print("       Run:  pip install psycopg2-binary\n")
        sys.exit(1)

    db_url = get_sync_db_url()
    try:
        conn = psycopg2.connect(db_url)
        conn.autocommit = False
        return conn
    except Exception as e:
        print(f"\n{RED}ERROR:{RESET} Cannot connect to PostgreSQL.")
        print(f"       URL : {db_url}")
        print(f"       Reason: {e}")
        print("\n       Make sure PostgreSQL is running (docker-compose up -d)\n")
        sys.exit(1)

# ── Step 1: Clear demo data ───────────────────────────────────────────────────
def clear_demo_data(conn):
    section("Step 1 — Clearing demo data")
    cur = conn.cursor()

    tables = [
        ("escalation_queue",  "escalation tickets"),
        ("feedback_logs",     "feedback logs"),
        ("chat_messages",     "chat messages"),
        ("user_sessions",     "user sessions"),
    ]

    all_ok = True
    for table, label in tables:
        try:
            cur.execute(f"DELETE FROM {table};")
            count = cur.rowcount
            ok(f"Cleared {label}", f"{count} row(s) removed")
        except Exception as e:
            # Table may not exist yet (first run before migrations)
            warn(f"Could not clear {label}", str(e))
            conn.rollback()
            all_ok = False

    try:
        conn.commit()
    except Exception as e:
        warn("Commit failed", str(e))
        conn.rollback()
        all_ok = False

    cur.close()
    return all_ok

async def reseed_knowledge_base():
    from sqlalchemy import text
    from backend.app.database import async_session
    from backend.app.rag import seed_knowledge_base

    async with async_session() as db:
        await db.execute(text("DELETE FROM knowledge_documents"))
        await seed_knowledge_base(db)
        await db.commit()

# ── Step 2: Verify knowledge base ─────────────────────────────────────────────
EXPECTED_DOC_COUNT = 12

def verify_knowledge_base(conn):
    section("Step 2 — Knowledge base verification")
    cur = conn.cursor()

    try:
        cur.execute("SELECT COUNT(*) FROM knowledge_documents;")
        count = cur.fetchone()[0]
    except Exception as e:
        fail("knowledge_documents table not accessible", str(e))
        return False
    finally:
        cur.close()

    if count == EXPECTED_DOC_COUNT:
        ok(f"Knowledge base: {count} documents", "all 12 present")
        return True
    elif count == 0:
        fail(
            f"Knowledge base: 0 documents",
            "start the FastAPI backend once to auto-seed, then re-run",
        )
        return False
    else:
        warn(
            f"Knowledge base: {count} document(s)",
            f"expected {EXPECTED_DOC_COUNT} — start backend to re-seed",
        )
        return False

# ── Step 3: Verify model checkpoints ─────────────────────────────────────────
MODEL_CHECKS = [
    {
        "label":  "Emotion model",
        "path":   "models/emotion/config.json",
        "hint":   "Run: python training/emotion/train.py",
    },
    {
        "label":  "Escalation model",
        "path":   "models/escalation/escalation_model.joblib",
        "hint":   "Run: python training/escalation/train.py",
    },
    {
        "label":  "Reward model",
        "path":   "models/reward_model/reward_classifier.joblib",
        "hint":   "Run: python training/train_reward_bootstrap.py",
    },
]

def verify_models():
    section("Step 3 — Model checkpoint verification")
    results = {}
    for m in MODEL_CHECKS:
        path = os.path.join(os.path.dirname(__file__), m["path"])
        if os.path.exists(path):
            size_mb = os.path.getsize(path) / (1024 * 1024)
            ok(f"{m['label']}: loaded", f"{size_mb:.1f} MB")
            results[m["label"]] = True
        else:
            fail(f"{m['label']}: not found", m["hint"])
            results[m["label"]] = False
    return results

# ── Step 4: Final status report ───────────────────────────────────────────────
def print_summary(db_clean, kb_ok, model_results):
    section("Demo Status Report")

    if db_clean:
        ok("Database: clean and ready")
    else:
        warn("Database: partially cleared (check warnings above)")

    if kb_ok:
        ok(f"Knowledge base: {EXPECTED_DOC_COUNT} documents")
    else:
        fail(f"Knowledge base: incomplete")

    for label, passed in model_results.items():
        if passed:
            ok(f"{label}: loaded")
        else:
            fail(f"{label}: missing")

    all_passed = db_clean and kb_ok and all(model_results.values())

    print()
    if all_passed:
        print(f"  {GREEN}{BOLD}✅ Demo ready — run: npm run dev{RESET}")
    else:
        print(f"  {YELLOW}{BOLD}⚠️  Fix the issues above before running the demo.{RESET}")
    print()

# ── Entry point ───────────────────────────────────────────────────────────────
def main():
    print(f"\n{BOLD}{'═' * 50}{RESET}")
    print(f"{BOLD}  ShopAssist AI — Demo Setup Script{RESET}")
    print(f"{BOLD}{'═' * 50}{RESET}")

    conn = get_connection()

    try:
        db_clean    = clear_demo_data(conn)
        
        import asyncio
        print("\nStep 1.5 — Re-seeding knowledge base with new embedding model...")
        try:
            asyncio.run(reseed_knowledge_base())
            ok("Re-seeded knowledge base successfully")
        except Exception as e:
            warn("Could not re-seed knowledge base", str(e))
            
        kb_ok       = verify_knowledge_base(conn)
        model_results = verify_models()
    finally:
        conn.close()

    print_summary(db_clean, kb_ok, model_results)


if __name__ == "__main__":
    main()
