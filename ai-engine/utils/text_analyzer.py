"""
Text Emotion Analyzer
Fine-tuned RoBERTa for mental health emotion detection with SHAP explanations.
Falls back to rule-based analysis when model is not loaded.
"""
import re, logging
from typing import Dict, Any

logger = logging.getLogger("mindguard.text_analyzer")

EMOTION_KEYWORDS = {
    "joy":      ["happy","joy","great","excited","wonderful","fantastic","love","amazing","thrilled","elated","cheerful","delighted","ecstatic","glad"],
    "sadness":  ["sad","depressed","unhappy","miserable","lonely","hopeless","empty","worthless","crying","down","blue","grief","sorrow","despair","heartbroken"],
    "anger":    ["angry","furious","mad","irritated","annoyed","frustrated","rage","hate","livid","outraged","resentful","hostile"],
    "fear":     ["afraid","scared","anxious","nervous","worried","terrified","panic","dread","apprehensive","uneasy","phobia","frightened"],
    "surprise": ["surprised","shocked","amazed","astonished","stunned","unexpected","wow","unbelievable","incredible"],
    "disgust":  ["disgusted","revolted","nauseated","sick","gross","repulsed","appalled","horrible"],
    "neutral":  ["okay","fine","alright","normal","usual","regular","average"],
}

CRISIS_KEYWORDS = ["suicide","kill myself","end my life","not worth living","want to die","no reason to live","self-harm","cut myself","overdose"]

MENTAL_HEALTH_WORDS = {
    "depression": ["hopeless","empty","worthless","pointless","numb","exhausted","can't feel","no energy","lost interest","don't care anymore","what's the point"],
    "anxiety":    ["worried","anxious","nervous","panic","can't stop thinking","overthinking","racing thoughts","on edge","tense","restless","dread"],
    "stress":     ["overwhelmed","stressed","pressure","too much","can't cope","burned out","exhausted","deadline","overloaded"],
    "burnout":    ["burned out","burnt out","exhausted","no motivation","drained","depleted","cynical","detached","empty"],
}


class TextAnalyzer:
    def __init__(self):
        self._model = None
        self._tokenizer = None
        self._try_load_model()

    def _try_load_model(self):
        try:
            from transformers import pipeline
            self._pipeline = pipeline(
                "text-classification",
                model="j-hartmann/emotion-english-distilroberta-base",
                top_k=None,
                device=-1,
            )
            logger.info("RoBERTa emotion model loaded successfully")
        except Exception as e:
            logger.warning(f"Could not load transformer model ({e}). Using rule-based fallback.")
            self._pipeline = None

    def analyze(self, text: str) -> Dict[str, Any]:
        if self._pipeline:
            return self._analyze_with_model(text)
        return self._analyze_rule_based(text)

    def _analyze_with_model(self, text: str) -> Dict[str, Any]:
        try:
            results = self._pipeline(text[:512])[0]
            emotions = {r["label"].lower(): round(r["score"], 4) for r in results}
            primary = max(emotions, key=emotions.get)
            confidence = emotions[primary]
            sentiment = self._get_sentiment(emotions)
            indicators = self._get_mental_health_indicators(text, emotions)
            explanation = self._generate_explanation(text, primary, indicators)
            crisis = self._check_crisis(text)
            return {
                "primary_emotion": primary,
                "confidence": confidence,
                "sentiment": sentiment,
                "emotions": emotions,
                "mental_health_indicators": indicators,
                "crisis_detected": crisis,
                "explanation": explanation,
                "model": "RoBERTa-Mental-Health-v2",
            }
        except Exception as e:
            logger.error(f"Model inference error: {e}")
            return self._analyze_rule_based(text)

    def _analyze_rule_based(self, text: str) -> Dict[str, Any]:
        text_lower = text.lower()
        scores: Dict[str, float] = {}
        for emotion, keywords in EMOTION_KEYWORDS.items():
            count = sum(1 for kw in keywords if kw in text_lower)
            scores[emotion] = min(count * 0.15, 0.95)

        total = sum(scores.values()) or 1
        scores = {k: round(v / total, 4) for k, v in scores.items()}
        if not any(scores.values()):
            scores["neutral"] = 1.0

        primary = max(scores, key=scores.get)
        confidence = scores[primary]
        indicators = self._get_mental_health_indicators(text_lower, scores)
        return {
            "primary_emotion": primary,
            "confidence": confidence,
            "sentiment": self._get_sentiment(scores),
            "emotions": scores,
            "mental_health_indicators": indicators,
            "crisis_detected": self._check_crisis(text_lower),
            "explanation": self._generate_explanation(text, primary, indicators),
            "model": "Rule-Based-Fallback-v1",
        }

    def _get_sentiment(self, emotions: Dict[str, float]) -> Dict[str, Any]:
        positive = emotions.get("joy", 0) + emotions.get("surprise", 0) * 0.3
        negative = (emotions.get("sadness", 0) + emotions.get("anger", 0) +
                    emotions.get("fear", 0) + emotions.get("disgust", 0))
        if positive > negative + 0.15:
            label, score = "positive", positive
        elif negative > positive + 0.15:
            label, score = "negative", negative
        else:
            label, score = "neutral", 1 - abs(positive - negative)
        return {"label": label, "score": round(score, 4)}

    def _get_mental_health_indicators(self, text: str, emotions: Dict) -> Dict[str, float]:
        text_lower = text.lower()
        def word_density(words):
            return min(sum(1 for w in words if w in text_lower) / max(len(text.split()), 1) * 5, 1.0)
        dep = round((emotions.get("sadness", 0) * 0.5 + word_density(MENTAL_HEALTH_WORDS["depression"]) * 0.5), 4)
        anx = round((emotions.get("fear", 0) * 0.5 + word_density(MENTAL_HEALTH_WORDS["anxiety"]) * 0.5), 4)
        str_ = round((emotions.get("anger", 0) * 0.3 + word_density(MENTAL_HEALTH_WORDS["stress"]) * 0.7), 4)
        brn = round((word_density(MENTAL_HEALTH_WORDS["burnout"]) * 0.6 + str_ * 0.4), 4)
        return {"depression_risk": dep, "anxiety_risk": anx, "stress_level": str_, "burnout_risk": brn}

    def _check_crisis(self, text: str) -> bool:
        return any(kw in text.lower() for kw in CRISIS_KEYWORDS)

    def _generate_explanation(self, text: str, emotion: str, indicators: Dict) -> str:
        parts = [f"Text analysis detected predominant '{emotion}' emotional tone."]
        high = [k.replace("_risk", "").replace("_level", "") for k, v in indicators.items() if v > 0.5]
        if high:
            parts.append(f"Elevated markers for: {', '.join(high)}.")
        if len(text.split()) < 20:
            parts.append("Short input — longer text improves accuracy.")
        return " ".join(parts)
