"""
Facial Emotion Recognition Routes
OpenCV + EfficientNet/DeepFace CNN with real-time frame analysis
"""
import time, logging, tempfile, os, base64
from flask import Blueprint, request, jsonify
from ..utils.facial_analyzer import FacialAnalyzer
from ..utils.dataset_manager import DatasetManager

logger = logging.getLogger("mindguard.facial")
facial_bp = Blueprint("facial", __name__, url_prefix="/analyze")
analyzer = FacialAnalyzer()
dataset_mgr = DatasetManager("facial_analysis")


@facial_bp.route("/facial", methods=["POST"])
def analyze_facial():
    """Analyze image/frame for facial emotion recognition."""
    img_bytes = None

    if "image" in request.files:
        img_bytes = request.files["image"].read()
    elif request.is_json:
        data = request.get_json()
        b64 = data.get("image_base64", "")
        if b64:
            img_bytes = base64.b64decode(b64.split(",")[-1])

    if img_bytes is None:
        return jsonify({"error": "image or image_base64 required"}), 400

    with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
        tmp.write(img_bytes)
        tmp_path = tmp.name

    try:
        t0 = time.perf_counter()
        result = analyzer.analyze(tmp_path)
        result["processing_time_ms"] = round((time.perf_counter() - t0) * 1000, 1)

        if request.form.get("save", "true") != "false":
            dataset_mgr.save({
                "label": result.get("primary_emotion"),
                "confidence": result.get("confidence"),
                "faces_detected": result.get("faces_detected", 0),
                "au_codes": result.get("action_units", []),
            })

        return jsonify(result)
    finally:
        os.unlink(tmp_path)
