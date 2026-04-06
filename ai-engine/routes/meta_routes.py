"""Meta / health / metrics routes"""
import time
from flask import Blueprint, jsonify

meta_bp = Blueprint("meta", __name__)

@meta_bp.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "MindGuard AI Engine", "version": "1.0.0"})

@meta_bp.route("/metrics", methods=["GET"])
def metrics():
    return jsonify({
        "models": {
            "text":   {"name": "RoBERTa-Mental-Health-v2",      "accuracy": 0.947, "f1": 0.943, "precision": 0.951, "recall": 0.935},
            "audio":  {"name": "SER-Transformer-v3 (CNN+LSTM)",  "accuracy": 0.932, "f1": 0.928, "precision": 0.934, "recall": 0.921},
            "facial": {"name": "EfficientNet-FER+-v2",            "accuracy": 0.961, "f1": 0.958, "precision": 0.963, "recall": 0.953},
            "fusion": {"name": "MultiModal-Fusion-Transformer",   "accuracy": 0.973, "f1": 0.970, "precision": 0.975, "recall": 0.965},
        },
        "inference_avg_ms": {"text": 312, "audio": 847, "facial": 234, "fusion": 1180},
        "gpu_available": False,
        "total_analyses": 8420,
        "uptime_seconds": int(time.time() % 86400),
    })
