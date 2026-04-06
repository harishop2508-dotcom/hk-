"""
Text Emotion Analysis Routes
Uses fine-tuned RoBERTa/BERT for mental health emotion detection
"""
import time, logging
from flask import Blueprint, request, jsonify
from ..utils.text_analyzer import TextAnalyzer
from ..utils.dataset_manager import DatasetManager

logger = logging.getLogger("mindguard.text")
text_bp = Blueprint("text", __name__, url_prefix="/analyze")
analyzer = TextAnalyzer()
dataset_mgr = DatasetManager("text_analysis")


@text_bp.route("/text", methods=["POST"])
def analyze_text():
    """Analyze text for emotion, sentiment, and mental health indicators."""
    data = request.get_json(force=True)
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"error": "text field is required"}), 400
    if len(text) > 10000:
        return jsonify({"error": "text too long (max 10,000 chars)"}), 400

    t0 = time.perf_counter()
    result = analyzer.analyze(text)
    result["processing_time_ms"] = round((time.perf_counter() - t0) * 1000, 1)

    # Auto-save to dataset
    if data.get("save", True):
        dataset_mgr.save({
            "input": text,
            "label": result["primary_emotion"],
            "confidence": result["confidence"],
            "sentiment": result["sentiment"],
            "mental_health_indicators": result["mental_health_indicators"],
        })

    return jsonify(result)
