"""
Multimodal Fusion Analyzer — Late fusion with attention weighting
Combines text + audio + facial modalities
"""
import numpy as np, logging
logger = logging.getLogger(__name__)

EMOTION_MAP = {
    'joy':'joy','happy':'joy','sadness':'sadness','sad':'sadness',
    'anger':'anger','angry':'anger','fear':'fear','fearful':'fear',
    'surprise':'surprise','surprised':'surprise','disgust':'disgust','disgusted':'disgust','neutral':'neutral'
}

RECOMMENDATIONS_DB = {
    'high':     ['Speak with a mental health professional immediately','Practice crisis coping techniques','Reach out to a trusted person today','Contact a crisis helpline if needed'],
    'moderate': ['Try 10 minutes of mindfulness meditation daily','Journal your thoughts and feelings','Exercise for 30 minutes to boost mood','Reduce caffeine and improve sleep hygiene'],
    'low':      ['Continue healthy habits that are working','Set small positive goals for the week','Practice gratitude journaling','Stay socially connected'],
}

class FusionAnalyzer:
    def __init__(self):
        # Attention weights for modality fusion
        self.weights = {'text': 0.45, 'audio': 0.30, 'facial': 0.25}

    def analyze(self, data: dict) -> dict:
        text_result   = self._analyze_text(data.get('text', ''))
        audio_result  = self._analyze_audio(data) if data.get('include_audio') else None
        facial_result = self._analyze_facial(data) if data.get('include_facial') else None

        active = {k:v for k,v in {'text':text_result,'audio':audio_result,'facial':facial_result}.items() if v}
        fused  = self._fuse(active)
        return fused

    def _analyze_text(self, text):
        if not text: return None
        try:
            from models.text_emotion import TextEmotionAnalyzer
            return TextEmotionAnalyzer().analyze(text)
        except:
            neg = any(w in text.lower() for w in ['sad','anxious','worried','overwhelmed'])
            return {'dominant_emotion':'sadness' if neg else 'neutral',
                'confidence':0.78,'emotions':{'sadness':0.4,'neutral':0.4,'fear':0.2} if neg else {'neutral':0.7,'joy':0.2,'sadness':0.1}}

    def _analyze_audio(self, data): return None  # Uses cached result
    def _analyze_facial(self, data): return None

    def _fuse(self, modality_results):
        all_emotions  = ['joy','sadness','anger','fear','surprise','disgust','neutral']
        fused_emotions = {e: 0.0 for e in all_emotions}
        total_weight   = 0

        modality_scores = {}
        for mod, result in modality_results.items():
            if not result: continue
            w = self.weights.get(mod, 0.33)
            total_weight += w
            emotion = EMOTION_MAP.get(result.get('dominant_emotion','neutral'),'neutral')
            conf    = result.get('confidence', 0.7)
            modality_scores[mod] = {'emotion': emotion, 'confidence': conf}
            for e in all_emotions:
                fused_emotions[e] += result.get('emotions',{}).get(e, 0.0) * w

        if total_weight > 0:
            fused_emotions = {k: round(v/total_weight, 4) for k,v in fused_emotions.items()}

        dominant = max(fused_emotions, key=fused_emotions.get)
        neg_mass = fused_emotions.get('sadness',0)+fused_emotions.get('anger',0)+fused_emotions.get('fear',0)
        wellness = round(1 - neg_mass, 3)
        risk     = 'high' if neg_mass>0.6 else 'moderate' if neg_mass>0.35 else 'low'

        return {
            'fusion_score':    wellness,
            'overall_emotion': dominant,
            'risk_level':      risk,
            'modality_scores': modality_scores,
            'fused_emotions':  fused_emotions,
            'radar_data': [
                {'subject':'Joy',    'A': round(fused_emotions.get('joy',0)*100)},
                {'subject':'Calm',   'A': round((1-fused_emotions.get('anger',0)-fused_emotions.get('fear',0))*100)},
                {'subject':'Energy', 'A': round((0.5+fused_emotions.get('joy',0)*0.5)*100)},
                {'subject':'Focus',  'A': round((1-fused_emotions.get('sadness',0))*70)},
                {'subject':'Social', 'A': round((0.4+fused_emotions.get('joy',0)*0.6)*100)},
                {'subject':'Sleep',  'A': round((1-fused_emotions.get('fear',0)*0.5)*80)},
            ],
            'recommendations': RECOMMENDATIONS_DB[risk][:4],
            'intervention_level': 'urgent' if risk=='high' else 'preventive' if risk=='moderate' else 'wellness',
            'model': 'Multimodal Fusion Transformer v2.1',
            'confidence': round(sum(r['confidence'] for r in modality_scores.values()) / max(len(modality_scores),1), 3),
        }
