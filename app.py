import os
import numpy as np
import tensorflow as tf
from flask import Flask, request, jsonify, render_template
from werkzeug.utils import secure_filename
from PIL import Image

app = Flask(__name__)

# Configure upload folder
UPLOAD_FOLDER = 'uploads'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload setup

# Load the pre-trained model
MODEL_PATH = 'Cuaca-Klasifikasi Cuaca-91.36.h5'
try:
    model = tf.keras.models.load_model(MODEL_PATH)
    print("Model loaded successfully!")
except Exception as e:
    print(f"Error loading model: {e}")
    model = None

# Class names as per requirement
CLASS_NAMES = ['Cerah', 'Berawan', 'Hujan', 'Mendung', 'Pelangi', 'Petir']

def prepare_image(image_path):
    # Load image and resize to target size (150x150 is common, but let's assume 150 based on typical models, can be adjusted)
    # If the user knows the input size, it should be updated here. Defaulting to 150x150.
    img = Image.open(image_path)
    img = img.convert('RGB')
    img = img.resize((224, 224))
    img_array = np.array(img)
    img_array = np.expand_dims(img_array, axis=0)
    img_array = img_array / 255.0  # Normalize if model expects it
    return img_array

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    if file:
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)

        if model is None:
             return jsonify({'error': 'Model not loaded'}), 500

        try:
            # Prepare image and predict
            img_array = prepare_image(filepath)
            predictions = model.predict(img_array)
            score = tf.nn.softmax(predictions[0])
            
            p_class = CLASS_NAMES[np.argmax(predictions[0])]
            confidence = 100 * np.max(score) # Or just np.max(predictions) depending on last layer

            # If the model ends with sigmoid/softmax, adjustments might be needed.
            # Assuming standard classification output.

            result = {
                'class': p_class,
                'confidence': float(confidence),
                'filename': filename
            }
            return jsonify(result)

        except Exception as e:
            return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
