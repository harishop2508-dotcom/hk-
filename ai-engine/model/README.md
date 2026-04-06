# Emotion Model

## Required File
Place your pre-trained Keras model here:
```
ai-engine/model/emotion_model.hdf5
```

## Model Specs (matching face_emotion.py)
- Input:  48x48 grayscale face image
- Output: 7 emotion classes
- Labels: angry, disgust, fear, happy, sad, surprise, neutral
- Format: HDF5 (Keras .hdf5)

## Download Pre-trained Models

### Option 1 — FER2013 trained model
```bash
# Download from HuggingFace
pip install huggingface_hub
python -c "
from huggingface_hub import hf_hub_download
hf_hub_download('prithivMLmods/Facial-Emotion-Detection-SSD', 
                filename='model.hdf5',
                local_dir='./model')
"
```

### Option 2 — Train your own (FER2013 dataset)
```python
from keras.models import Sequential
from keras.layers import Conv2D, MaxPooling2D, Flatten, Dense, Dropout

model = Sequential([
    Conv2D(64, (3,3), activation='relu', input_shape=(48,48,1)),
    MaxPooling2D(2,2),
    Conv2D(128, (3,3), activation='relu'),
    MaxPooling2D(2,2),
    Flatten(),
    Dense(512, activation='relu'),
    Dropout(0.5),
    Dense(7, activation='softmax')  # 7 emotions
])
model.compile(optimizer='adam', loss='categorical_crossentropy', metrics=['accuracy'])
model.save('model/emotion_model.hdf5')
```

## Fallback
If model/emotion_model.hdf5 is not found, the system automatically falls back
to OpenCV Haar Cascade + pixel heuristics (no model file needed).
