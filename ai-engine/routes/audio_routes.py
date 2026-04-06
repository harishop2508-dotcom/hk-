"""
Audio / Speech Emotion Recognition Routes
CNN-LSTM-Transformer with MFCC, Chroma, Mel-spectrogram features
"""
import time, logging, tempfile, os
from flask import Blueprint, request, jsonify
from ..utils.audio_analyzer import AudioAnalyzer
from ..utils.dataset_manager import DatasetManager

logger = logging.getLogger("mindguard.audio")
audio_bp = Blueprint("audio", __name__, url_prefix="/analyze")
analyzer = AudioAnalyzer()
dataset_mgr = DatasetManager("audio_analysis")


@audio_bp.route("/audio", methods=["POST"])
def analyze_audio():
    """Analyze audio file for speech emotion recognition."""
    if "audio" not in request.files:
        return jsonify({"error": "audio file is required"}), 400

    audio_file = request.files["audio"]
    suffix = os.path.splitext(audio_file.filename or ".wav")[1] or ".wav"

    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        audio_file.save(tmp.name)
        tmp_path = tmp.name

    try:
        t0 = time.perf_counter()
        result = analyzer.analyze(tmp_path)
        result["processing_time_ms"] = round((time.perf_counter() - t0) * 1000, 1)

        if request.form.get("save", "true") == "true":
            dataset_mgr.save({
                "filename": audio_file.filename,
                "label": result["primary_emotion"],
                "confidence": result["confidence"],
                "pitch_mean": result.get("pitch_mean"),
                "speech_rate": result.get("speech_rate"),
                "energy_level": result.get("energy_level"),
            })

        return jsonify(result)
    finally:
        os.unlink(tmp_path)
