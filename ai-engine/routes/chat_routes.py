"""Chat AI route"""
import time, logging
from flask import Blueprint, request, jsonify

logger = logging.getLogger("mindguard.chat")
chat_bp = Blueprint("chat_ai", __name__, url_prefix="/ai")

@chat_bp.route("/chat", methods=["POST"])
def ai_chat():
    from ..utils.chat_engine import ChatEngine
    engine = ChatEngine()
    data = request.get_json(force=True)
    message = data.get("message", "")
    history = data.get("history", [])
    if not message:
        return jsonify({"error": "message required"}), 400
    t0 = time.perf_counter()
    response = engine.respond(message, history)
    return jsonify({**response, "processing_time_ms": round((time.perf_counter() - t0) * 1000, 1)})
