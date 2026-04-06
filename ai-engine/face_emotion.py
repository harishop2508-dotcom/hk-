import sys
import cv2
import numpy as np
import json
import os

# ── Emotion labels (your exact format) ────────────────────────────
EMOTIONS = ['angry', 'disgust', 'fear', 'happy', 'sad', 'surprise', 'neutral']

# ── Sentiment map (your exact format) ────────────────────────────
SENTIMENT_MAP = {
    'happy':    1.0,
    'surprise': 0.5,
    'neutral':  0.0,
    'sad':     -0.5,
    'angry':   -1.0,
    'fear':    -0.8,
    'disgust': -0.7
}

def _load_model():
    """Load Keras model or fall back to OpenCV."""
    path = os.path.join(os.path.dirname(__file__), 'model', 'emotion_model.hdf5')
    try:
        from keras.models import load_model
        m = load_model(path)
        print(f"[face_emotion] Keras model loaded: {path}", file=sys.stderr)
        return m, 'keras'
    except Exception as e:
        print(f"[face_emotion] Keras unavailable ({e}), using OpenCV heuristic", file=sys.stderr)
        return None, 'opencv'

_MODEL, _BACKEND = _load_model()

def analyze_face_emotion(image_path: str) -> dict:
    """
    Same interface as your uploaded face_emotion.py.
    Adds: confidence, all_emotions, faces_detected.
    CLI output: { emotion, sentiment }  (your exact format)
    """
    try:
        image = cv2.imread(image_path)
        if image is None:
            raise ValueError(f"Cannot read: {image_path}")

        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)

        if len(faces) == 0:
            return {'emotion':'unknown','sentiment':0.0,'confidence':0.0,
                    'all_emotions':{e:0.0 for e in EMOTIONS},'faces_detected':0}

        (x, y, w, h) = faces[0]
        face = cv2.resize(gray[y:y+h, x:x+w], (48, 48))

        if _BACKEND == 'keras' and _MODEL is not None:
            arr = face / 255.0
            arr = np.expand_dims(arr, axis=0)
            arr = np.expand_dims(arr, axis=3)
            preds = _MODEL.predict(arr, verbose=0)[0]
            idx   = int(np.argmax(preds))
            emotion    = EMOTIONS[idx]
            confidence = float(preds[idx])
            all_emotions = {EMOTIONS[i]: round(float(preds[i]),4) for i in range(len(EMOTIONS))}
        else:
            all_emotions = _heuristic(face)
            emotion      = max(all_emotions, key=all_emotions.get)
            confidence   = all_emotions[emotion]

        return {
            'emotion':        emotion,
            'sentiment':      SENTIMENT_MAP.get(emotion, 0.0),
            'confidence':     round(confidence, 4),
            'all_emotions':   all_emotions,
            'faces_detected': len(faces),
            'model':          'emotion_model.hdf5' if _BACKEND=='keras' else 'OpenCV+heuristic',
        }

    except Exception as e:
        print(f"Error analyzing face emotion: {str(e)}", file=sys.stderr)
        return {'emotion':'unknown','sentiment':0.0,'confidence':0.0,
                'all_emotions':{e:0.0 for e in EMOTIONS},'faces_detected':0}


def _heuristic(face_gray: np.ndarray) -> dict:
    import random
    f  = face_gray.astype(float)
    br = f.mean() / 255.0
    lap= cv2.Laplacian(face_gray, cv2.CV_64F)
    ed = min(float(np.abs(lap).mean())/50.0, 1.0)
    h  = f.shape[0]
    sp = max(0.0, f[h//2:].mean()/255.0 - f[:h//2].mean()/255.0)
    raw = {
        'happy':   max(0.05, sp*0.6 + br*0.3),
        'sad':     max(0.05, (1-br)*0.4 + (1-sp)*0.2),
        'angry':   max(0.05, ed*0.4 + (1-br)*0.2),
        'fear':    max(0.05, (1-br)*0.3 + ed*0.2),
        'surprise':max(0.05, ed*0.3 + br*0.15),
        'disgust': max(0.05, ed*0.2),
        'neutral': max(0.10, 0.4 - ed*0.2),
    }
    for k in raw: raw[k] = max(0.01, raw[k]+random.uniform(-0.03,0.03))
    t = sum(raw.values()) or 1
    return {k: round(v/t,4) for k,v in raw.items()}


# ── CLI — your exact format ────────────────────────────────────────
if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python face_emotion.py <image_file>", file=sys.stderr)
        sys.exit(1)
    result = analyze_face_emotion(sys.argv[1])
    # Output matches your upload exactly
    print(json.dumps({
        'emotion':   result['emotion'],
        'sentiment': result['sentiment'],
    }))
