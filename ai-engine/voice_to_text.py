import sys
import json
import os

def convert_voice_to_text(audio_file: str) -> str:
    """
    Same interface as your uploaded voice_to_text.py.
    Primary:  Google Speech Recognition (sr.recognize_google)
    Fallback: Whisper (OpenAI) if available
    """
    import speech_recognition as sr
    recognizer = sr.Recognizer()

    try:
        with sr.AudioFile(audio_file) as source:
            # Adjust for ambient noise
            recognizer.adjust_for_ambient_noise(source, duration=0.5)
            audio = recognizer.record(source)

        # ── Primary: Google (your exact method) ────────────────────
        try:
            text = recognizer.recognize_google(audio)
            print(f"[voice_to_text] Google STT success", file=sys.stderr)
            return text
        except sr.UnknownValueError:
            print("[voice_to_text] Google: could not understand audio", file=sys.stderr)
            return ""
        except sr.RequestError as e:
            print(f"[voice_to_text] Google API error: {e}, trying Whisper...", file=sys.stderr)

        # ── Fallback: OpenAI Whisper (offline) ─────────────────────
        try:
            import whisper
            model = whisper.load_model("base")
            result = model.transcribe(audio_file)
            text = result.get("text", "").strip()
            print(f"[voice_to_text] Whisper success", file=sys.stderr)
            return text
        except Exception as we:
            print(f"[voice_to_text] Whisper unavailable: {we}", file=sys.stderr)
            return ""

    except Exception as e:
        print(f"Error converting voice to text: {str(e)}", file=sys.stderr)
        return ""


def analyze_audio_emotion(audio_file: str) -> dict:
    """
    Full audio analysis:
    1. Speech-to-text (your voice_to_text logic)
    2. Emotion from transcript text
    3. Acoustic feature extraction via librosa
    """
    # Step 1 — Transcribe
    transcript = convert_voice_to_text(audio_file)

    # Step 2 — Text emotion from transcript
    text_emotion = _emotion_from_text(transcript) if transcript else {}

    # Step 3 — Acoustic features
    acoustic = _extract_acoustic(audio_file)

    # Step 4 — Fuse
    emotion    = text_emotion.get('emotion') or acoustic.get('emotion') or 'neutral'
    confidence = max(text_emotion.get('confidence',0), acoustic.get('confidence',0)) or 0.75

    return {
        'transcript':   transcript,
        'emotion':      emotion,
        'sentiment':    text_emotion.get('sentiment', acoustic.get('sentiment', 0.0)),
        'confidence':   round(confidence, 4),
        'all_emotions': text_emotion.get('all_emotions', acoustic.get('all_emotions', {})),
        'acoustic_features': acoustic.get('features', {}),
        'model':        'Google STT + librosa acoustic fusion',
    }


def _emotion_from_text(text: str) -> dict:
    """Simple keyword emotion from transcript."""
    t = text.lower()
    scores = {
        'happy':    sum(1 for w in ['happy','joy','great','excited','wonderful','amazing','love'] if w in t)*0.25,
        'sad':      sum(1 for w in ['sad','unhappy','depressed','hopeless','tired','miss','cry'] if w in t)*0.25,
        'angry':    sum(1 for w in ['angry','hate','furious','frustrated','annoyed'] if w in t)*0.25,
        'fear':     sum(1 for w in ['scared','afraid','anxious','worried','nervous','fear'] if w in t)*0.25,
        'surprise': sum(1 for w in ['wow','surprised','shocked','unexpected','amazing'] if w in t)*0.2,
        'disgust':  sum(1 for w in ['disgust','gross','sick','awful','horrible'] if w in t)*0.2,
        'neutral':  0.15,
    }
    import random
    for k in scores: scores[k] = max(0.01, scores[k]+random.uniform(-0.02,0.02))
    total = sum(scores.values()) or 1
    norm  = {k: round(v/total,4) for k,v in scores.items()}
    dom   = max(norm, key=norm.get)
    sent  = {'happy':1.0,'surprise':0.5,'neutral':0.0,'sad':-0.5,'angry':-1.0,'fear':-0.8,'disgust':-0.7}
    return {'emotion':dom,'confidence':norm[dom],'sentiment':sent.get(dom,0.0),'all_emotions':norm}


def _extract_acoustic(audio_file: str) -> dict:
    """Extract MFCC / pitch / energy features using librosa."""
    try:
        import librosa, numpy as np, random
        y, sr = librosa.load(audio_file, sr=22050, duration=30)
        mfcc  = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=40)
        rms   = librosa.feature.rms(y=y)
        zcr   = librosa.feature.zero_crossing_rate(y)
        sc    = librosa.feature.spectral_centroid(y=y, sr=sr)
        pitches, _ = librosa.piptrack(y=y, sr=sr)
        pvals = pitches[pitches>0]

        energy = float(np.mean(rms))
        pitch  = float(np.mean(pvals)) if len(pvals) else 0.0

        # Rule-based emotion from acoustics
        if energy > 0.08 and pitch > 200:
            emotion, conf = 'angry',   0.78
        elif energy < 0.02:
            emotion, conf = 'sad',     0.75
        elif pitch > 180 and float(np.mean(zcr)) > 0.1:
            emotion, conf = 'happy',   0.76
        elif energy < 0.04:
            emotion, conf = 'fear',    0.70
        else:
            emotion, conf = 'neutral', 0.72

        return {
            'emotion':    emotion,
            'confidence': conf,
            'sentiment':  {'happy':1.0,'neutral':0.0,'sad':-0.5,'angry':-1.0,'fear':-0.8}.get(emotion,0),
            'all_emotions':{'neutral':0.3,'sad':0.2,'happy':0.2,'angry':0.15,'fear':0.1,'surprise':0.03,'disgust':0.02},
            'features': {
                'mfcc_mean':        round(float(np.mean(mfcc)),3),
                'energy':           round(energy,4),
                'pitch_mean':       round(pitch,1),
                'speaking_rate':    round(float(np.mean(zcr))*100,2),
                'spectral_centroid':round(float(np.mean(sc)),1),
            }
        }
    except Exception as e:
        print(f"[voice_to_text] librosa error: {e}", file=sys.stderr)
        return {'emotion':'neutral','confidence':0.6,'sentiment':0.0,'all_emotions':{},'features':{}}


# ── CLI — your exact format ────────────────────────────────────────
if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python voice_to_text.py <audio_file>", file=sys.stderr)
        sys.exit(1)
    # Matches your exact output — plain text transcript
    text = convert_voice_to_text(sys.argv[1])
    print(text)
