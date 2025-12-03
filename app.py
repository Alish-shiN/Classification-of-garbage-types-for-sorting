import os
import tensorflow as tf
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.efficientnet import preprocess_input as efficientnet_preprocess 
from PIL import Image
import numpy as np
from flask import Flask, request, render_template, jsonify, url_for
from werkzeug.utils import secure_filename
import base64
import io

app = Flask(__name__)

MODEL_PATH = 'trash_classifier_best_model.h5' 
print(f"Loading a model from {MODEL_PATH}...")
model = load_model(MODEL_PATH)
print("The model has been uploaded successfully.")

preprocess_function = efficientnet_preprocess

CLASS_NAMES = ['battery', 'biological', 'cardboard', 'clothes', 'glass', 'metal', 'paper', 'plastic', 'shoes', 'trash']


def predict_from_image(img, model):
    img = img.resize((224, 224))
    x = np.array(img)
    x = np.expand_dims(x, axis=0)
    x = preprocess_function(x)
    preds = model.predict(x)[0]
    
    pred_class_index = np.argmax(preds)
    prediction_label = CLASS_NAMES[pred_class_index]
    confidence = float(preds[pred_class_index]) 
    
    return prediction_label, confidence


@app.route('/', methods=['GET'])
def index():
    return render_template('index.html')

@app.route('/predict_file', methods=['POST'])
def predict_file():
    if 'file' not in request.files:
        return "File not found"
    file = request.files['file']
    if file.filename == '':
        return "File not found"

    if file:
        filename = secure_filename(file.filename)
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(file_path)

        img = Image.open(file_path).convert('RGB')
        prediction, confidence = predict_from_image(img, model)

        display_image_path = os.path.join('uploads', filename)
        
        return render_template('result.html',
                               prediction=prediction,
                               confidence=f"{confidence*100:.2f}%",
                               image_path=display_image_path)
    return "Error"

@app.route('/predict_webcam', methods=['POST'])
def predict_webcam():
    data = request.get_json()
    image_data = data['image_data'].split(',')[1]
    
    img_bytes = base64.b64decode(image_data)
    
    img = Image.open(io.BytesIO(img_bytes)).convert('RGB')

    prediction, confidence = predict_from_image(img, model)
    
    return jsonify({
        'prediction': prediction,
        'confidence': f"{confidence*100:.2f}"
    })

if __name__ == '__main__':
    upload_path = os.path.join('static', 'uploads')
    if not os.path.exists(upload_path):
        os.makedirs(upload_path)
    app.config['UPLOAD_FOLDER'] = upload_path
    
    app.run(host='0.0.0.0', port=5000, debug=True)