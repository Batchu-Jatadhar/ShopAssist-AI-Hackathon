import json
import logging
from sqlalchemy.future import select
from sentence_transformers import SentenceTransformer
from .models import KnowledgeDocument
from .database import async_session

logger = logging.getLogger(__name__)

# Load sentence transformer model globally (cached)
try:
    logger.info("Loading SentenceTransformer model...")
    embedder = SentenceTransformer("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2", device="cpu")
except Exception as e:
    logger.error(f"Error loading SentenceTransformer, using zero-vector fallback: {e}")
    import numpy as np
    class DummyEmbedder:
        def encode(self, texts):
            if isinstance(texts, str):
                return np.zeros(384)
            return np.zeros((len(texts), 384))
    embedder = DummyEmbedder()

# E-commerce FAQ knowledge base — 12 documents
# Re-seeded fresh on every startup (see seed_knowledge_base below).
DEFAULT_FAQ = [
    {
        "title": "Refund Policy",
        "content": "We offer full refunds within 30 days of purchase for unused items in original packaging. Refunds are processed within 5-7 business days back to your original payment method. For cash on delivery orders, refunds are issued as store credit or bank transfer within 7 days. To request a refund, go to My Orders, select the order, and click Request Refund."
    },
    {
        "title": "Order Cancellation",
        "content": "Orders can be cancelled within 2 hours of placing them if not yet dispatched. Go to My Orders and click Cancel Order. If already dispatched, refuse delivery or initiate a return after receiving. Prepaid order cancellations are refunded within 5-7 business days."
    },
    {
        "title": "Delivery and Shipping",
        "content": "Standard delivery takes 3-7 business days. Express delivery 1-2 days is available for select pin codes at extra charge. Free shipping on orders above Rs 499. Track your order in real time from My Orders. If delayed beyond estimated date, contact support with order ID."
    },
    {
        "title": "Damaged or Wrong Item",
        "content": "Report damaged, defective, or wrong items within 48 hours of delivery through My Orders. Take clear photos before reporting. We arrange free pickup and ship replacement within 3-5 business days, or issue full refund if out of stock. Keep original packaging for pickup."
    },
    {
        "title": "Return Policy",
        "content": "Most items eligible for return within 15 days of delivery. Items must be unused, unwashed, in original packaging with tags intact. Innerwear, personal care, and digital products are not returnable. Go to My Orders, select item, click Return Item. Free pickup in most locations within 2-3 business days."
    },
    {
        "title": "Payment Issues",
        "content": "We accept UPI, credit and debit cards, net banking, wallets, and cash on delivery. If payment failed but amount was deducted, it auto-refunds within 3-5 business days. If no refund after 7 days, contact support with order ID and transaction reference. EMI available on orders above Rs 3000 with select banks."
    },
    {
        "title": "Account and Login Issues",
        "content": "Use Forgot Password on login page to reset via OTP on registered mobile. If account is blocked contact support with registered email. Update phone or email in Account Settings with OTP verification. We cannot change account details over chat without identity verification."
    },
    {
        "title": "Product Not As Described",
        "content": "If product does not match description, images, or specifications on website, you are eligible for full refund or free replacement. Report within 48 hours with photos. Our team reviews within 24 hours. Treated as high priority and escalated if unresolved in 48 hours."
    },
    {
        "title": "Late Delivery",
        "content": "If order has not arrived by estimated date, check tracking in My Orders first. If tracking shows no update for 48 hours, contact support with order ID. We investigate with courier within 24 hours. If confirmed lost in transit, we ship replacement immediately or issue full refund."
    },
    {
        "title": "Offers Coupons and Cashback",
        "content": "Coupons must be applied at checkout before placing order. Cashback credited to wallet within 24-48 hours of delivery. If coupon did not apply or cashback missing, contact support within 7 days with order ID and coupon code."
    },
    {
        "title": "Exchange Policy",
        "content": "Exchanges available for size or color variants within 15 days of delivery subject to availability. Go to My Orders and select Exchange Item. Free pickup and redelivery in most locations. If variant unavailable, offered full refund or store credit."
    },
    {
        "title": "Seller and Product Authenticity",
        "content": "All sellers are verified and required to sell genuine products. Report suspected counterfeit through My Orders immediately. We investigate within 48 hours. Confirmed fake products get immediate full refund and seller is penalized or removed."
    },
]

async def seed_knowledge_base(db):
    """Always wipe and re-seed the knowledge_documents table on startup.

    This guarantees that any changes to DEFAULT_FAQ are immediately reflected
    without needing a manual DB migration or stale document cleanup.
    """
    # Delete all existing documents so we start fresh every time
    existing = await db.execute(select(KnowledgeDocument))
    existing_docs = existing.scalars().all()
    if existing_docs:
        logger.info(f"Re-seeding knowledge base: deleting {len(existing_docs)} existing document(s)...")
        for doc in existing_docs:
            await db.delete(doc)
        await db.flush()

    logger.info(f"Seeding knowledge base with {len(DEFAULT_FAQ)} FAQ documents...")
    for doc in DEFAULT_FAQ:
        text = f"Title: {doc['title']}\nContent: {doc['content']}"
        embedding = embedder.encode(text).tolist()
        db_doc = KnowledgeDocument(
            title=doc["title"],
            content=doc["content"],
            embedding=embedding
        )
        db.add(db_doc)
    # Note: caller (lifespan) is responsible for committing this session.
    await db.flush()
    logger.info("Knowledge base seeded successfully.")

async def search_relevant_chunks(db, query: str, top_k: int = 2):
    query_vector = embedder.encode(query).tolist()
    # Execute pgvector similarity search using cosine distance operator
    # The cosine_distance operator in pgvector sqlalchemy is `<=>` or `.cosine_distance()`
    # Let's order by the cosine distance to query_vector
    stmt = select(KnowledgeDocument).order_by(
        KnowledgeDocument.embedding.cosine_distance(query_vector)
    ).limit(top_k)
    
    result = await db.execute(stmt)
    docs = result.scalars().all()
    
    return [
        {
            "id": doc.id,
            "title": doc.title,
            "content": doc.content
        } for doc in docs
    ]
