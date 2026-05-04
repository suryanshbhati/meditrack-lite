from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.tree import DecisionTreeClassifier
from sklearn.pipeline import Pipeline
import os

app = Flask(__name__)
CORS(app)

# ===== LOAD OR TRAIN MODEL =====
MODEL_PATH = 'model.pkl'

if os.path.exists(MODEL_PATH):
    model = joblib.load(MODEL_PATH)
    print("✅ Model loaded from file")
else:
    print("⚠️  No model found. Training demo model...")

    training_data = [
        ("chest pain shortness of breath palpitations", "Cardiologist"),
        ("severe headache dizziness blurred vision", "Neurologist"),
        ("skin rash itching redness bumps", "Dermatologist"),
        ("joint pain swelling stiffness knee", "Orthopedist"),
        ("stomach pain nausea vomiting diarrhea bloating", "Gastroenterologist"),
        ("cough breathing difficulty wheezing", "Pulmonologist"),
        ("anxiety depression mood swings insomnia", "Psychiatrist"),
        ("weight gain fatigue cold intolerance thyroid", "Endocrinologist"),
        ("vision problems eye pain redness", "Ophthalmologist"),
        ("ear pain hearing loss nasal congestion", "ENT Specialist"),
        ("fever body ache general weakness", "General Physician"),
        ("irregular periods abdominal cramps", "Gynecologist"),
        ("frequent urination burning urination", "Urologist"),
    ]

    X_train = [item[0] for item in training_data]
    y_train = [item[1] for item in training_data]

    model = Pipeline([
        ('tfidf', TfidfVectorizer(ngram_range=(1, 2), max_features=5000)),
        ('clf',   DecisionTreeClassifier(max_depth=10, random_state=42))
    ])

    model.fit(X_train, y_train)
    joblib.dump(model, MODEL_PATH)
    print("✅ Demo model trained and saved")


@app.route('/predict', methods=['POST'])
def predict():
    data     = request.get_json()
    symptoms = data.get('symptoms', '')

    if not symptoms:
        return jsonify({'error': 'No symptoms provided'}), 400

    try:
        proba   = model.predict_proba([symptoms])[0]
        classes = model.classes_

        top_indices    = np.argsort(proba)[::-1][:3]
        specializations = []
        confidences     = []

        for idx in top_indices:
            if proba[idx] > 0.01:
                specializations.append(classes[idx])
                confidences.append(round(float(proba[idx]) * 100, 1))

        urgent_keywords = ['severe', 'chest pain', 'breathing difficulty',
                           'unconscious', 'bleeding', 'stroke']
        urgency = 'high' if any(kw in symptoms.lower() for kw in urgent_keywords) else 'medium'

        return jsonify({
            'specializations': specializations,
            'confidence':       confidences,
            'reasoning':        f"Based on your symptoms, we recommend consulting a {specializations[0]}.",
            'urgency':          urgency,
            'disclaimer':       'This is an AI recommendation only. Please consult a qualified doctor for proper diagnosis.'
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'AI service running', 'model': 'loaded'})


# ✅ SINGLE entry point — works for both local and Render
if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(host='0.0.0.0', port=port, debug=False)