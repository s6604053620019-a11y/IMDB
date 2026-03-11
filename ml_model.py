import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error, r2_score
import matplotlib.pyplot as plt
import seaborn as sns

def build_model(file_path):
    print(f"Building ML model using {file_path}...")
    df = pd.read_csv(file_path)
    
    # 1. Feature Selection
    # For simplicity, we'll use numerical features to predict Rating
    features = ['Year', 'Runtime_Minutes', 'Votes', 'Revenue_Millions', 'Metascore']
    X = df[features]
    y = df['Rating']
    
    # 2. Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # 3. Train Model (Random Forest Regressor)
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)
    
    # 4. Predictions
    y_pred = model.predict(X_test)
    
    # 5. Evaluation
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"\nModel Evaluation:")
    print(f"Mean Squared Error: {mse:.4f}")
    print(f"R-squared: {r2:.4f}")
    
    # 6. Feature Importance
    importance = model.feature_importances_
    feat_importance = pd.Series(importance, index=features).sort_values(ascending=False)
    
    plt.figure(figsize=(10, 6))
    feat_importance.plot(kind='barh', color='teal')
    plt.title('Feature Importance for Predicting Ratings')
    plt.xlabel('Importance Score')
    plt.savefig('feature_importance.png')
    plt.close()
    
    print("\nFeature importance plot saved as feature_importance.png")
    
    # Scatter plot of Actual vs Predicted
    plt.figure(figsize=(10, 6))
    plt.scatter(y_test, y_pred, alpha=0.5, color='purple')
    plt.plot([y.min(), y.max()], [y.min(), y.max()], 'k--', lw=2)
    plt.title('Actual vs Predicted Ratings')
    plt.xlabel('Actual Rating')
    plt.ylabel('Predicted Rating')
    plt.savefig('actual_vs_predicted.png')
    plt.close()
    
    print("Actual vs Predicted plot saved as actual_vs_predicted.png")

if __name__ == "__main__":
    build_model("IMDB-Movie-Data-Cleaned.csv")
