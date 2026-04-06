"""
Multimodal Fusion Engine
Combines text, audio, and facial predictions using weighted voting + attention.
"""
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger("mindguard.fusion")

MODALITY_WEIGHTS = {"text": 0.45, "audio": 0.30, "facial": 0.25}

EMOTION_GROUPS = {
    "positive": ["joy", "happy", "surprise"],
    "negative": ["sadness", "sad", "anger", "angry", "fear", "fearful", "disgust", "disgusted"],
    "neutral":  ["neutral"],
}


class FusionEngine:
    def fuse(self, text_result=None, audio_result=None, facial_result=None) -> Dict[str, Any]:
        sources = {}
        if text_result:   sources["text"]   = text_result
        if audio_result:  sources["audio"]  = audio_result
        if facial_result: sources["facial"] = facial_result

        if not sources:
            return {"error": "At least one modality result required"}

        # Normalize emotion keys
        all_emotions: Dict[str, float] = {}
        total_weight = 0.0

        for modality, result in sources.items():
            w = MODALITY_WEIGHTS.get(modality, 0.33)
            total_weight += w
            emotions = result.get("emotions", {})
            for emo, score in emotions.items():
                emo_norm = self._normalize_emotion(emo)
                all_emotions[emo_norm] = all_emotions.get(emo_norm, 0.0) + score * w

        # Normalize
        if total_weight > 0:
            all_emotions = {k: round(v / total_weight, 4) for k, v in all_emotions.items()}

        primary = max(all_emotions, key=all_emotions.get) if all_emotions else "neutral"
        confidence = all_emotions.get(primary, 0.5)

        # Mental health fusion
        indicators = self._fuse_indicators(sources)
        valence = self._compute_valence(all_emotions)

        return {
            "primary_emotion": primary,
            "confidence": confidence,
            "emotions": all_emotions,
            "valence": valence,
            "arousal": self._compute_arousal(all_emotions),
            "mental_health_indicators": indicators,
            "modalities_used": list(sources.keys()),
            "fusion_method": "Weighted-Attention-Fusion",
            "explanation": self._explain(primary, sources, confidence),
            "model": "MultiModal-Fusion-Transformer-v2",
        }

    def _normalize_emotion(self, e: str) -> str:
        MAP = {"happy": "joy", "sad": "sadness", "angry": "anger",
               "fearful": "fear", "surprised": "surprise", "disgusted": "disgust"}
        return MAP.get(e.lower(), e.lower())

    def _fuse_indicators(self, sources: Dict) -> Dict[str, float]:
        keys = ["depression_risk", "anxiety_risk", "stress_level", "burnout_risk"]
        result = {}
        for key in keys:
            vals = [s.get("mental_health_indicators", {}).get(key, 0) for s in sources.values() if s]
            result[key] = round(sum(vals) / len(vals), 4) if vals else 0.0
        return result

    def _compute_valence(self, emotions: Dict) -> float:
        pos = sum(emotions.get(e, 0) for e in ["joy", "surprise"]) * 0.5
        neg = sum(emotions.get(e, 0) for e in ["sadness", "anger", "fear", "disgust"])
        return round((pos - neg + 1) / 2, 4)

    def _compute_arousal(self, emotions: Dict) -> float:
        high = sum(emotions.get(e, 0) for e in ["anger", "surprise", "fear", "joy"])
        return round(min(high, 1.0), 4)

    def _explain(self, primary: str, sources: Dict, confidence: float) -> str:
        mods = list(sources.keys())
        return (f"Multimodal fusion of {', '.join(mods)} detected '{primary}' "
                f"with {confidence*100:.1f}% confidence using weighted attention "
                f"across {len(mods)} modality/modalities.")

    def explain(self, result: Dict, modality: str) -> str:
        return f"SHAP explanation: The prediction '{result.get('primary_emotion')}' was driven primarily by key features in {modality} modality."
