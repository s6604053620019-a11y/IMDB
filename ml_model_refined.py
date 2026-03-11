import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, r2_score
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
import json
import numpy as np

def build_refined_model(file_path):
    print(f"Building Refined ML model using {file_path}...")
    df = pd.read_csv(file_path)
    
    # 1. Feature Engineering: One-Hot Encoding for Genre
    # Since Genre is a string of comma-separated values, we need to expand it
    # Note: data_cleaning.py already split Genre into lists, but CSV saves it as string representation '[...]'
    # Let's handle it properly here.
    df['Genre'] = df['Genre'].apply(lambda x: eval(x) if isinstance(x, str) else x)
    
    # Use pandas get_dummies on the exploded genres
    genres_expanded = df['Genre'].explode()
    genre_dummies = pd.get_dummies(genres_expanded, prefix='Genre').groupby(level=0).sum()
    
    # Combine with original dataframe
    df = pd.concat([df, genre_dummies], axis=1)
    
    # 2. Feature Selection (Including new Genre features)
    numerical_features = ['Year', 'Runtime_Minutes', 'Votes', 'Revenue_Millions', 'Metascore']
    genre_features = list(genre_dummies.columns)
    features = numerical_features + genre_features
    
    X = df[features]
    y = df['Rating']
    
    # 3. Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # 4. Hyperparameter Tuning using GridSearchCV
    print("Tuning hyperparameters (this may take a moment)...")
    param_grid = {
        'n_estimators': [100, 200],
        'max_depth': [None, 10, 20],
        'min_samples_split': [2, 5]
    }
    
    rf = RandomForestRegressor(random_state=42)
    grid_search = GridSearchCV(estimator=rf, param_grid=param_grid, cv=3, n_jobs=-1, scoring='r2')
    grid_search.fit(X_train, y_train)
    
    best_model = grid_search.best_estimator_
    print(f"Best Parameters: {grid_search.best_params_}")
    
    # 5. Predictions
    y_pred = best_model.predict(X_test)
    
    # 6. Evaluation
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"\nRefined Model Evaluation:")
    print(f"Mean Squared Error: {mse:.4f}")
    print(f"R-squared: {r2:.4f}")
    
    # 7. Feature Importance (Show top 15)
    importance = best_model.feature_importances_
    feat_importance = pd.Series(importance, index=features).sort_values(ascending=False).head(15)
    
    plt.figure(figsize=(10, 8))
    feat_importance.plot(kind='barh', color='darkcyan')
    plt.title('Top 15 Feature Importances (Refined Model)')
    plt.xlabel('Importance Score')
    plt.tight_layout()
    plt.savefig('feature_importance_refined.png')
    plt.close()
    
    print("\nRefined feature importance plot saved as feature_importance_refined.png")
    
    # Actual vs Predicted
    plt.figure(figsize=(10, 6))
    plt.scatter(y_test, y_pred, alpha=0.5, color='darkmagenta')
    plt.plot([y.min(), y.max()], [y.min(), y.max()], 'k--', lw=2)
    plt.title('Actual vs Predicted Ratings (Refined)')
    plt.xlabel('Actual Rating')
    plt.ylabel('Predicted Rating')
    plt.savefig('actual_vs_predicted_refined.png')
    plt.close()
    
    # 8. Export Model and Features for API
    print("Saving model and feature list for API...")
    joblib.dump(best_model, 'saved_model.pkl')
    joblib.dump(features, 'model_features.pkl')
    print("Model saved to saved_model.pkl")
    
    # 9. Dump chart data to JSON for frontend
    print("Preparing JSON payload for frontend interactive charts...")
    try:
        # Sample points to not overwhelm the frontend render
        MAX_POINTS = 300
        indices = np.random.choice(len(y_test), min(len(y_test), MAX_POINTS), replace=False)
        
        scatter_data = []
        for i in indices:
            # y_test is a pandas series, y_pred is a numpy array
            scatter_data.append({
                "x": round(float(y_test.iloc[i]), 2),  # Actual
                "y": round(float(y_pred[i]), 2)        # Predicted
            })
            
        feature_labels = feat_importance.index.tolist()
        feature_values = [round(float(v), 4) for v in feat_importance.values.tolist()]
        
        payload = {
            "mse": round(mse, 4),
            "r2": round(r2, 4),
            "scatter": scatter_data,
            "featureImportance": {
                "labels": feature_labels,
                "values": feature_values
            }
        }
        
        with open("performance_metrics.json", "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=4)
            
        print("Successfully exported chart data to performance_metrics.json")
    except Exception as e:
        print(f"Error exporting JSON payload: {e}")

    return best_model

if __name__ == "__main__":
    build_refined_model("IMDB-Movie-Data-Cleaned.csv")
