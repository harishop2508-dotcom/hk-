"""
Mental Health Chatbot Engine
Integrates with Hugging Face LLM / OpenAI-compatible API for sentiment-aware responses.
Falls back to rule-based responses when API is unavailable.
"""
import os, re, logging, random
from typing import Dict, Any, List

logger = logging.getLogger("mindguard.chat")

SYSTEM_PROMPT = """You are MindGuard AI, a compassionate mental health support companion. 
Your role is to:
1. Listen empathetically without judgment
2. Provide evidence-based coping strategies (CBT, mindfulness, DBT)
3. Detect distress signals and gently recommend professional help when needed
4. Track emotional patterns across the conversation
5. Never diagnose or prescribe medication
6. Always prioritize user safety — if crisis is detected, provide emergency resources

Maintain a warm, professional tone. Responses should be concise (2-4 sentences) unless elaboration is clearly needed."""

CRISIS_RESPONSES = [
    "I'm very concerned about what you've shared. Please reach out to a crisis helpline immediately — in India: iCall 9152987821 / Vandrevala Foundation 1860-2662-345. You are not alone.",
    "What you're describing sounds very serious. Please contact emergency services or a trusted person right now. Crisis helpline (India): iCall 9152987821.",
]

RULE_BASED_RESPONSES = {
    "anxious|anxiety|worried|nervous|panic": [
        "It sounds like you're feeling quite anxious. Try the 4-7-8 breathing technique: inhale for 4 counts, hold for 7, exhale for 8. This activates your parasympathetic nervous system and can reduce anxiety within minutes.",
        "Anxiety can feel overwhelming, but there are effective tools. Grounding exercises like the 5-4-3-2-1 technique (name 5 things you see, 4 you hear, 3 you can touch) can anchor you in the present moment.",
    ],
    "sad|depressed|hopeless|empty|worthless": [
        "I hear how much pain you're in right now. Depression lies to us — it says things will never change, but that's not the truth. Even small steps matter. Can you tell me one tiny thing that brought you any comfort today?",
        "What you're feeling is real and valid. Depression is a medical condition, not a personal failing. Have you been able to connect with a mental health professional? Therapy and support can make a meaningful difference.",
    ],
    "stress|overwhelmed|too much|overloaded": [
        "Feeling overwhelmed is a signal that you might be taking on more than one person should. Let's break things down — what feels most urgent right now, and what could actually wait?",
        "When everything feels like too much, our brains go into fight-or-flight mode. Try listing your tasks, then identify just ONE small thing you can complete right now. Progress, even tiny, shifts our mental state.",
    ],
    "sleep|insomnia|can't sleep|tired": [
        "Sleep problems and mental health are deeply connected. Try establishing a consistent sleep schedule, avoiding screens 1 hour before bed, and keeping your room cool and dark. Would you like some sleep hygiene tips tailored to your situation?",
        "Poor sleep amplifies emotional difficulties significantly. A simple technique: progressive muscle relaxation before bed — tense and release each muscle group from feet to face. It often helps within 20-30 minutes.",
    ],
    "lonely|alone|isolated|no one": [
        "Loneliness is one of the most painful human experiences. Even small social connections matter — a text to an acquaintance, joining an online community, or volunteering. Would you like to explore what kind of connection feels possible for you?",
    ],
    "angry|frustrated|mad|rage|furious": [
        "Your anger makes sense — something important to you has been violated or threatened. Before acting on it, try a physical release: go for a brisk walk, do jumping jacks, or even tear up paper. This burns off cortisol and creates space to think.",
    ],
}


class ChatEngine:
    def __init__(self):
        self._client = None
        self._try_init_llm()

    def _try_init_llm(self):
        api_key = os.getenv("OPENAI_API_KEY") or os.getenv("HF_API_KEY")
        if api_key:
            try:
                import openai
                self._client = openai.OpenAI(
                    api_key=api_key,
                    base_url=os.getenv("LLM_BASE_URL", "https://api.openai.com/v1"),
                )
                self._model_name = os.getenv("LLM_MODEL", "gpt-4o-mini")
                logger.info(f"LLM client initialized: {self._model_name}")
            except Exception as e:
                logger.warning(f"LLM init failed: {e}")

    def respond(self, message: str, history: List[Dict]) -> Dict[str, Any]:
        sentiment = self._quick_sentiment(message)
        intent = self._classify_intent(message)
        crisis = self._detect_crisis(message)

        if crisis:
            return {"response": random.choice(CRISIS_RESPONSES), "sentiment": "crisis",
                    "intent": "crisis", "crisis_detected": True}

        if self._client:
            response = self._llm_response(message, history)
        else:
            response = self._rule_based_response(message)

        return {"response": response, "sentiment": sentiment, "intent": intent, "crisis_detected": False}

    def _llm_response(self, message: str, history: List[Dict]) -> str:
        try:
            msgs = [{"role": "system", "content": SYSTEM_PROMPT}]
            for h in history[-10:]:
                if h.get("role") in ("user", "assistant"):
                    msgs.append({"role": h["role"], "content": h["content"][:500]})
            msgs.append({"role": "user", "content": message})

            resp = self._client.chat.completions.create(
                model=self._model_name,
                messages=msgs,
                max_tokens=300,
                temperature=0.7,
            )
            return resp.choices[0].message.content
        except Exception as e:
            logger.error(f"LLM error: {e}")
            return self._rule_based_response(message)

    def _rule_based_response(self, message: str) -> str:
        msg_lower = message.lower()
        for pattern, responses in RULE_BASED_RESPONSES.items():
            if re.search(pattern, msg_lower):
                return random.choice(responses)
        # Generic empathetic response
        generic = [
            "Thank you for sharing that with me. Can you tell me more about what's been happening?",
            "I appreciate you opening up. How long have you been feeling this way?",
            "That sounds really difficult. What kind of support would be most helpful for you right now?",
            "I'm here with you. Sometimes just putting our feelings into words is the first step toward feeling better.",
            "Your feelings are completely valid. Mental wellness is a journey, and you've taken an important step by talking about this.",
        ]
        return random.choice(generic)

    def _quick_sentiment(self, text: str) -> str:
        positive = ["happy","good","great","better","hopeful","grateful","excited","wonderful"]
        negative = ["sad","bad","anxious","depressed","angry","scared","hopeless","terrible","awful"]
        t = text.lower()
        pos_count = sum(1 for w in positive if w in t)
        neg_count = sum(1 for w in negative if w in t)
        if pos_count > neg_count: return "positive"
        if neg_count > pos_count: return "negative"
        return "neutral"

    def _classify_intent(self, text: str) -> str:
        t = text.lower()
        if any(w in t for w in ["help","advice","how","what should","tips"]): return "seeking_advice"
        if any(w in t for w in ["feel","feeling","felt","i am","i'm"]): return "emotional_expression"
        if any(w in t for w in ["?"]): return "question"
        return "sharing"

    def _detect_crisis(self, text: str) -> bool:
        crisis_kws = ["suicide","kill myself","end my life","want to die","not worth living","self-harm","hurt myself","overdose"]
        return any(kw in text.lower() for kw in crisis_kws)
