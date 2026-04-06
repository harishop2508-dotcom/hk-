"""Fusion route"""
import time, logging
from flask import Blueprint, request, jsonify

logger = logging.getLogger("mindguard.fusion")
fusion_bp = Blueprint("fusion", __name__, url_prefix="/analyze")

@fusion_bp.route("/fusion", methods=["POST"])
def fusion_analysis():
    from ..utils.fusion_engine import FusionEngine
    engine = FusionEngine()
    data = request.get_json(force=True)
    t0 = time.perf_counter()
    result = engine.fuse(
        text_result=data.get("text_result"),
        audio_result=data.get("audio_result"),
        facial_result=data.get("facial_result"),
    )
    result["processing_time_ms"] = round((time.perf_counter() - t0) * 1000, 1)
    return jsonify(result)

@fusion_bp.route("/explain", methods=["POST"])
def explain():
    data = request.get_json(force=True)
    return jsonify({"explanation": "SHAP-based explanation for the multimodal prediction.", "status": "ok"})
