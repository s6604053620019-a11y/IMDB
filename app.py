from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import joblib
import os

app = Flask(__name__)
CORS(app)  # Allow cross-origin requests from the frontend dashboard

# Disable cache to avoid serving stale results
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0

model = None
model_features = None

def load_artifacts():
    global model, model_features
    # Determine the directory where this script is located
    base_dir = os.path.dirname(os.path.abspath(__name__))
    model_path = os.path.join(base_dir, 'saved_model.pkl')
    features_path = os.path.join(base_dir, 'model_features.pkl')
    
    try:
        if os.path.exists(model_path) and os.path.exists(features_path):
            model = joblib.load(model_path)
            model_features = joblib.load(features_path)
            print("Successfully loaded ML model and features.")
        else:
            print(f"Warning: Model files not found in {base_dir}! Please run ml_model_refined.py first.")
    except Exception as e:
        print(f"Error loading model artifacts: {e}")

# Load on startup
load_artifacts()

@app.route('/model_performance', methods=['GET'])
def get_model_performance():
    try:
        base_dir = os.path.dirname(os.path.abspath(__name__))
        metrics_path = os.path.join(base_dir, 'performance_metrics.json')
        
        if os.path.exists(metrics_path):
            with open(metrics_path, 'r', encoding='utf-8') as f:
                import json
                data = json.load(f)
            return jsonify(data)
        else:
            return jsonify({"error": "performance_metrics.json not found. Run ml_model_refined.py first."}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/predict', methods=['POST'])
def predict():
    if model is None or model_features is None:
        return jsonify({"error": "Model not loaded on the server. Please check server logs."}), 500
        
    try:
        data = request.json
        print(f"Received data: {data}")
        
        # 1. Create a DataFrame for the input
        # Note: Scikit-learn expects the exact same columns used during training
        
        # Build an empty dataframe with correct columns
        input_df = pd.DataFrame(columns=model_features)
        
        # Fill required numerical features
        input_dict = {
            'Year': float(data.get('Year', 2016)),
            'Runtime_Minutes': float(data.get('Runtime_Minutes', 100)),
            'Votes': float(data.get('Votes', 100000)),
            'Revenue_Millions': float(data.get('Revenue_Millions', 50)),
            'Metascore': float(data.get('Metascore', 50))
        }
        
        # Add a single row initialized to 0
        input_df.loc[0] = 0
        
        # Add numeric values
        for key, value in input_dict.items():
            if key in input_df.columns:
                input_df.at[0, key] = value
                
        # Fill genres (One-Hot Encoding)
        # Expected from frontend: {"Genre": ["Action", "Sci-Fi"]}
        genres = data.get('Genre', [])
        for genre in genres:
            genre_col = f"Genre_{genre}"
            if genre_col in input_df.columns:
                input_df.at[0, genre_col] = 1
                
        # 2. Predict
        prediction = model.predict(input_df)[0]
        
        # 3. Format result
        result = {
            "prediction": round(float(prediction), 1)
        }
        
        return jsonify(result)
        
    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 400

if __name__ == '__main__':
    # Reload model if starting directly
    app.run(debug=True, port=5000)
