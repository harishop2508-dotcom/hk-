"""
MindGuard AI Chatbot — MentalLLaMA / GPT-based with contextual memory
Sentiment-aware, crisis detection, therapeutic conversational model
"""
import logging, random
logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are MindGuard AI, an empathetic and professional mental health support assistant. Your role is to:
1. Listen actively and validate emotions without judgment
2. Provide evidence-based coping strategies (CBT, mindfulness, DBT techniques)
3. Detect signs of crisis and recommend professional help when needed
4. Maintain a warm, supportive, non-clinical tone
5. Never diagnose conditions — only support and refer
6. Track conversational context for personalized responses

Crisis keywords that MUST trigger safety response: suicide, self-harm, kill myself, end my life, want to die.
Always end responses with a gentle check-in question."""

class MentalHealthChatbot:
    def __init__(self):
        self.model = None
        self._load_model()

    def _load_model(self):
        try:
            # Try Ollama local LLM first (MentalLLaMA / Llama3 fine-tuned)
            import requests
            r = requests.get('http://localhost:11434/api/tags', timeout=2)
            if r.status_code == 200:
                models = [m['name'] for m in r.json().get('models', [])]
                self.ollama_model = 'llama3' if 'llama3' in models else (models[0] if models else None)
                self.use_ollama   = bool(self.ollama_model)
                if self.use_ollama:
                    logger.info(f'✅ Ollama LLM: {self.ollama_model}')
                    return
        except: pass

        try:
            # Try HuggingFace pipeline
            from transformers import pipeline
            self.pipe = pipeline('text-generation', model='microsoft/DialoGPT-medium', max_new_tokens=150)
            self.use_hf = True
            logger.info('✅ DialoGPT loaded')
        except Exception as e:
            logger.warning(f'LLM load failed ({e}), using rule-based')
            self.use_hf = False
            self.use_ollama = False

    def respond(self, message: str, history: list) -> dict:
        # Crisis detection
        if self._is_crisis(message):
            return self._crisis_response()

        sentiment = self._quick_sentiment(message)
        intent    = self._detect_intent(message)

        if getattr(self, 'use_ollama', False):
            response = self._ollama_respond(message, history)
        elif getattr(self, 'use_hf', False):
            response = self._hf_respond(message)
        else:
            response = self._rule_based_respond(message, sentiment, intent)

        return {'response': response, 'sentiment': sentiment, 'intent': intent, 'tokens_used': len(response.split())}

    def _ollama_respond(self, message, history):
        import requests
        messages = [{'role':'system','content':SYSTEM_PROMPT}]
        for h in history[-6:]:
            messages.append({'role':h['role'],'content':h['content']})
        messages.append({'role':'user','content':message})
        try:
            r = requests.post('http://localhost:11434/api/chat',
                json={'model':self.ollama_model,'messages':messages,'stream':False}, timeout=30)
            return r.json()['message']['content']
        except:
            return self._rule_based_respond(message, 'neutral', 'general')

    def _hf_respond(self, message):
        try:
            out = self.pipe(message, max_new_tokens=100, do_sample=True, temperature=0.7)
            return out[0]['generated_text'].replace(message,'').strip()
        except:
            return self._rule_based_respond(message, 'neutral', 'general')

    def _rule_based_respond(self, message, sentiment, intent):
        msg = message.lower()
        if intent == 'stress':
            responses = [
                "Stress can feel overwhelming, but you're taking a positive step by acknowledging it. Try box breathing: inhale for 4 counts, hold for 4, exhale for 4, hold for 4. How has your stress been affecting your daily routine?",
                "I hear you — stress is exhausting. One helpful technique is progressive muscle relaxation. Would you like to try a quick 5-minute exercise together? Also, what's been the biggest source of stress for you lately?",
            ]
        elif intent == 'anxiety':
            responses = [
                "Anxiety can be really challenging. The 5-4-3-2-1 grounding technique can help: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste. What triggered your anxiety today?",
                "I understand how overwhelming anxiety can feel. Deep breathing activates your parasympathetic nervous system and can bring quick relief. Can you tell me more about what's been making you feel anxious?",
            ]
        elif intent == 'depression':
            responses = [
                "I'm really glad you shared that with me. What you're feeling is valid, and you don't have to face it alone. Small steps matter — even getting out of bed is an achievement some days. Have you been able to connect with anyone you trust recently?",
                "Feeling down can make everything feel heavier. Behavioral activation — doing small enjoyable activities — can help lift mood over time. What's one small thing that used to bring you joy that we could explore?",
            ]
        elif intent == 'positive':
            responses = [
                "That's wonderful to hear! Celebrating positive moments is important for mental wellbeing. What's contributed most to how good you're feeling today?",
                "I love hearing that! Positive experiences build resilience. How can you carry this energy forward into the rest of your week?",
            ]
        else:
            responses = [
                "Thank you for sharing that with me. It takes courage to talk about how we're feeling. Can you tell me more about what's been on your mind?",
                "I'm here to listen without judgment. Every feeling you experience is valid. What would be most helpful to focus on today — processing emotions, coping strategies, or just being heard?",
                "Your mental wellbeing matters, and reaching out is a meaningful step. What's been the most challenging part of your day?",
            ]
        return random.choice(responses)

    def _is_crisis(self, message):
        crisis_words = ['suicide','kill myself','end my life','want to die','harm myself','self harm','self-harm','no reason to live']
        return any(w in message.lower() for w in crisis_words)

    def _crisis_response(self):
        return {
            'response': "I'm deeply concerned about what you've shared, and I want you to know you're not alone. Please reach out to a crisis helpline immediately:\n\n🆘 **iCall (India):** 9152987821\n🆘 **Vandrevala Foundation:** 1860-2662-345\n🆘 **AASRA:** 91-22-27546669\n🆘 **International:** findahelpline.com\n\nYour life has value. Please talk to someone who can help right now. I'm here with you. Are you safe at this moment?",
            'sentiment': 'crisis', 'intent': 'crisis', 'is_crisis': True, 'tokens_used': 80,
        }

    def _quick_sentiment(self, message):
        pos = ['happy','great','good','amazing','wonderful','excited','joy','love','fantastic']
        neg = ['sad','depressed','anxious','worried','stressed','angry','hopeless','tired','awful']
        m   = message.lower()
        if any(w in m for w in pos): return 'positive'
        if any(w in m for w in neg): return 'negative'
        return 'neutral'

    def _detect_intent(self, message):
        m = message.lower()
        if any(w in m for w in ['stress','overwhelmed','pressure','burnout']): return 'stress'
        if any(w in m for w in ['anxious','anxiety','worried','nervous','panic']): return 'anxiety'
        if any(w in m for w in ['depressed','hopeless','worthless','empty','numb']): return 'depression'
        if any(w in m for w in ['happy','great','amazing','wonderful','excited']): return 'positive'
        if any(w in m for w in ['sleep','insomnia','tired','exhausted','fatigue']): return 'sleep'
        if any(w in m for w in ['anger','angry','furious','frustrated','irritated']): return 'anger'
        return 'general'
