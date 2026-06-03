import os
import logging
import ollama
import asyncio
from typing import List, Dict
from .config import settings

logger = logging.getLogger(__name__)

OLLAMA_MODEL = settings.OLLAMA_MODEL

async def keep_model_warm():
    """
    Sends a no-op generate request with keep_alive=-1 so Ollama never
    evicts the model from VRAM between user requests.  Call once at startup.
    """
    try:
        os.environ["OLLAMA_HOST"] = settings.OLLAMA_HOST
        await asyncio.to_thread(
            ollama.generate,
            model=OLLAMA_MODEL,
            prompt="",
            keep_alive=-1,   # -1 = keep loaded indefinitely
        )
        logger.info(f"Ollama model '{OLLAMA_MODEL}' pinned in VRAM (keep_alive=-1).")
    except Exception as e:
        logger.warning(f"Could not pin Ollama model in VRAM: {e}")

async def generate_response(
    query: str,
    emotion: str,
    history: List[Dict[str, str]],
    context_chunks: List[Dict[str, str]],
    repeat_issue: bool
) -> str:
    """
    Generates a grounded, emotion-aware response.
    Attempts to use local Ollama model if available, otherwise falls back to a high-quality local template system.
    """
    # Configure Ollama host environment variable
    os.environ["OLLAMA_HOST"] = settings.OLLAMA_HOST
    
    # Format context for LLM
    context_str = "\n".join([f"Document [{chunk['title']}]: {chunk['content']}" for chunk in context_chunks])
    
    # Detect query language to inject a per-message hint — more reliable
    # than a long system-prompt instruction for smaller models like Mistral 7B.
    has_devanagari = any('\u0900' <= ch <= '\u097F' for ch in query)
    lang_hint = " [Reply in Hindi]" if has_devanagari else " [Reply in English]"

    # Detect if the last assistant response was rated unhelpful (feedback = 'down')
    last_response_failed = False
    if history:
        # Find the last assistant message in history
        last_assistant = next((m for m in reversed(history) if m.get("role") == "assistant"), None)
        if last_assistant and last_assistant.get("feedback") == "down":
            last_response_failed = True

    system_prompt = (
        "You are a warm, empathetic customer support agent for an "
        "e-commerce platform. Use the provided context to answer "
        "naturally. Never mention document names, brackets, or source "
        "references like [Refund Policy]. Speak as a human agent. "
        "Acknowledge the customer's emotion first, then give one clear "
        "actionable step. Be conversational and concise. "
        "Always reply in the same language the customer used. "
        "If the customer reports receiving a damaged, incorrect, counterfeit, or empty package (e.g. wrong item or rocks in the box), always advise them to take and keep clear photo proof of the received items, the shipping label, and the packaging, as this is required for our team to investigate and process a refund or replacement."
    )

    full_system_prompt = (
        f"{system_prompt}\n\n"
        f"Detected Customer Emotion: {emotion}\n"
        f"Is Repeat Issue: {repeat_issue}\n\n"
        f"Knowledge Base Context:\n{context_str}"
    )

    if last_response_failed:
        full_system_prompt += (
            "\n\nCRITICAL SYSTEM REMINDER: The user rated your previous response as unhelpful/bad quality. "
            "Do NOT repeat the previous response or style. You MUST change your tone, apologize, "
            "and offer a different solution or escalate to a human agent."
        )

    try:
        messages = [{"role": "system", "content": full_system_prompt}]
        # Add conversation history
        for msg in history[-4:]: # Keep last 4 messages for token economy
            role = msg["role"]
            content = msg["content"]
            if role == "assistant" and msg.get("feedback") == "down":
                # Explicitly signal to the LLM that the previous response was unhelpful, instructing it to change style/tone
                content += " [User Feedback: This response was rated as unhelpful/bad quality. Please change your response, tone, or strategy and do not repeat this message.]"
            messages.append({"role": role, "content": content})
        
        # Add current user query with language hint appended
        messages.append({"role": "user", "content": query + lang_hint})
        
        # Dynamically adjust parameters for repeat issues or failed responses to increase response diversity
        temp = 0.95 if (repeat_issue or last_response_failed) else 0.7
        repeat_penalty = 1.35 if (repeat_issue or last_response_failed) else 1.1

        # Run synchronous Ollama chat in a separate thread to prevent blocking
        response = await asyncio.to_thread(
            ollama.chat,
            model=OLLAMA_MODEL,
            messages=messages,
            options={
                "temperature": temp,
                "num_predict": 100,   # Shorter = faster; still enough for support replies
                "num_ctx": 2048,      # Reduced from 4096 — cuts latency significantly
                "num_gpu": int(os.environ.get("OLLAMA_NUM_GPU", "1")),
                "num_thread": int(os.environ.get("OLLAMA_NUM_THREAD", "8")),
                "keep_alive": -1,     # Keep model in VRAM between requests (no cold-start)
                "repeat_penalty": repeat_penalty
            }
        )
        result = response['message']['content'].strip()
        if result:
            return result
        logger.warning(f"Ollama ({OLLAMA_MODEL}) returned an empty response. Falling back to template generator.")
    except Exception as e:
        logger.warning(f"Ollama ({OLLAMA_MODEL}) unavailable: {e}. Falling back to template generator.")

    # Fallback template generator — only reached on exception or empty Ollama response
    return get_template_response(query, emotion, context_chunks, repeat_issue, last_response_failed)

def _detect_script(text: str) -> str:
    """Heuristic: returns 'devanagari' if the query contains Devanagari Unicode chars."""
    for ch in text:
        if '\u0900' <= ch <= '\u097F':
            return 'devanagari'
    return 'latin'

def get_template_response(query: str, emotion: str, context_chunks: list, repeat_issue: bool, last_response_failed: bool = False) -> str:
    # Match context
    doc_title = "General Policy"
    doc_content = "Please contact support for detailed information."
    if context_chunks:
        doc_title = context_chunks[0]["title"]
        doc_content = context_chunks[0]["content"]

    query_lower = query.lower()
    script = _detect_script(query)

    # If the query is in a non-Latin script, return a language-aware holding message
    # (the template system only knows English keywords; the LLM handles real translation)
    if script == 'devanagari':
        emotion_hindi = {
            "Angry": "मैं आपकी परेशानी के लिए माफ़ी चाहता हूँ। ",
            "Frustrated": "मैं समझता हूँ कि यह निराशाजनक है। ",
            "Confused": "मैं आपकी मदद करने की कोशिश करता हूँ। ",
            "Positive": "आपका बहुत-बहुत धन्यवाद! ",
        }.get(emotion, "")
        repeat_prefix = "मैं देख रहा हूँ कि यह समस्या दोबारा आई है, इसके लिए खेद है। " if repeat_issue else ""
        if last_response_failed:
            repeat_prefix = "मुझे खेद है कि मेरा पिछला उत्तर मददगार नहीं था। " + repeat_prefix
        snippet = doc_content[:120]
        return f"{repeat_prefix}{emotion_hindi}यहाँ आपके सवाल से संबंधित जानकारी है: {snippet}"

    # Emotion-based prefixes (English)
    prefix = ""
    if last_response_failed:
        prefix = "I apologize that my previous response was not helpful. Let me try a different approach. "
    elif emotion == "Angry":
        prefix = "I am very sorry for the frustration this has caused you. Let me help you resolve this immediately. "
    elif emotion == "Frustrated":
        prefix = "I understand this is frustrating, and I apologize for the trouble. I'm on it. "
    elif emotion == "Confused":
        prefix = "Let me make this clear and easy for you. "
    elif emotion == "Positive":
        prefix = "Thank you for reaching out! I'd be glad to assist you. "
    else:
        prefix = "I would be happy to help you with that. "

    if repeat_issue and not last_response_failed:
        prefix = "I see this is a repeat issue, and I apologize that it hasn't been fully resolved yet. " + prefix

    # Content generation matching FAQ topics
    if "refund" in query_lower:
        response = f"{prefix}According to our policy, you can request a full refund within 30 days of purchase if the product is unused. Please navigate to your order history and click 'Request Refund' to process it."
    elif "ship" in query_lower or "delivery" in query_lower:
        response = f"{prefix}Based on our policy, we offer standard shipping (3-5 business days, free over $50) and express shipping (1-2 business days, $14.99). Your order will be shipped within 24 hours."
    elif "password" in query_lower or "login" in query_lower or "account" in query_lower:
        response = f"{prefix}As stated in our policy, you can reset your password by clicking 'Forgot Password' on the login screen. You will receive a reset link in your email which is valid for 2 hours."
    elif "damage" in query_lower or "broken" in query_lower or "wrong" in query_lower or "rocks" in query_lower or "empty" in query_lower:
        response = f"{prefix}Under our policy, if your item is damaged, incorrect, or wrong, please take clear photos of the items and packaging and notify us within 48 hours. We will ship a free replacement immediately. No return shipping fees will apply. Please keep the original packaging for verification."
    elif "fake" in query_lower or "counterfeit" in query_lower or "authentic" in query_lower or "genuine" in query_lower:
        response = f"{prefix}We take product authenticity very seriously. All sellers are verified and required to sell genuine products. Please report suspected counterfeit items through My Orders immediately with clear photos of the product and its packaging. We will investigate within 48 hours."
    elif "pay" in query_lower or "card" in query_lower or "billing" in query_lower:
        response = f"{prefix}Per our policy, we support Visa, Mastercard, American Express, PayPal, Apple Pay, and Google Pay. All payments are encrypted and cash on delivery is not accepted."
    elif "cancel" in query_lower or "modify" in query_lower:
        response = f"{prefix}According to our policy, orders can be modified or cancelled within 1 hour of placing them. You can click 'Cancel Order' on your dashboard under active orders."
    else:
        # Default response
        # Only append ellipsis if the content was actually truncated
        snippet = doc_content[:150]
        suffix = "..." if len(doc_content) > 150 else ""
        response = f"{prefix}Here is what you need to know: {snippet}{suffix}"

    if last_response_failed:
        response += " If you are still unsatisfied, you can click 'Request Urgent Callback' or type 'Speak to human agent' to connect with our support team."

    return response
