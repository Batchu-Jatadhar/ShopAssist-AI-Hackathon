import asyncio
import os
import sys

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.app.llm import generate_response, get_template_response

async def main():
    print("=== 1. TESTING LLM TONE SHIFT ===")
    query_1 = "how can you not be careful this is outrageous"
    emotion_1 = "Angry"
    context_chunks = [{
        "title": "Seller and Product Authenticity",
        "content": "All sellers are verified and required to sell genuine products. Report suspected counterfeit through My Orders immediately. We investigate within 48 hours. Confirmed fake products get immediate full refund and seller is penalized or removed."
    }]
    
    print("Simulating Turn 1 (Angry)...")
    response_1 = await generate_response(
        query=query_1,
        emotion=emotion_1,
        history=[],
        context_chunks=context_chunks,
        repeat_issue=False
    )
    print("\n--- TURN 1 RESPONSE ---")
    print(response_1)
    print("------------------------\n")
    
    print("Simulating Turn 2 (Angry, repeat query, feedback down)...")
    history = [
        {"role": "user", "content": query_1, "feedback": None},
        {"role": "assistant", "content": response_1, "feedback": "down"}
    ]
    
    response_2 = await generate_response(
        query=query_1,
        emotion=emotion_1,
        history=history,
        context_chunks=context_chunks,
        repeat_issue=True
    )
    print("\n--- TURN 2 RESPONSE ---")
    print(response_2)
    print("------------------------\n")

    print("=== 2. TESTING FALLBACK TEMPLATE TONE SHIFT ===")
    print("Simulating Fallback Turn 1...")
    template_1 = get_template_response(
        query="I want a refund",
        emotion="Angry",
        context_chunks=context_chunks,
        repeat_issue=False,
        last_response_failed=False
    )
    print("\n--- TEMPLATE 1 RESPONSE ---")
    print(template_1)
    print("----------------------------\n")

    print("Simulating Fallback Turn 2 (last response failed)...")
    template_2 = get_template_response(
        query="I want a refund",
        emotion="Angry",
        context_chunks=context_chunks,
        repeat_issue=True,
        last_response_failed=True
    )
    print("\n--- TEMPLATE 2 RESPONSE ---")
    print(template_2)
    print("----------------------------\n")

if __name__ == "__main__":
    asyncio.run(main())
