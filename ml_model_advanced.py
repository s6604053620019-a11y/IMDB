import pandas as pd
import numpy as np
import xgboost as xgb
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.metrics import mean_squared_error, r2_score
import matplotlib.pyplot as plt

def build_advanced_model(file_path):
    print(f"Building Advanced XGBoost model using {file_path}...")
    df = pd.read_csv(file_path)
    
    # 1. Feature Engineering: One-Hot Encoding for Genre
    df['Genre'] = df['Genre'].apply(lambda x: eval(x) if isinstance(x, str) else x)
    genres_expanded = df['Genre'].explode()
    genre_dummies = pd.get_dummies(genres_expanded, prefix='Genre').groupby(level=0).sum()
    df = pd.concat([df, genre_dummies], axis=1)
    
    # 2. Feature Selection
    numerical_features = ['Year', 'Runtime_Minutes', 'Votes', 'Revenue_Millions', 'Metascore']
    genre_features = list(genre_dummies.columns)
    features = numerical_features + genre_features
    
    X = df[features]
    y = df['Rating']
    
    # 3. Split data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # 4. XGBoost with GridSearchCV
    print("Tuning XGBoost hyperparameters...")
    param_grid = {
        'n_estimators': [100, 200],
        'learning_rate': [0.01, 0.1],
        'max_depth': [3, 5, 7],
        'subsample': [0.8, 1.0]
    }
    
    xgbr = xgb.XGBRegressor(objective='reg:squarederror', random_state=42)
    grid_search = GridSearchCV(estimator=xgbr, param_grid=param_grid, cv=3, n_jobs=-1, scoring='r2')
    grid_search.fit(X_train, y_train)
    
    best_model = grid_search.best_estimator_
    print(f"Best Parameters: {grid_search.best_params_}")
    
    # 5. Predictions
    y_pred = best_model.predict(X_test)
    
    # 6. Evaluation
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"\nAdvanced XGBoost Evaluation:")
    print(f"Mean Squared Error: {mse:.4f}")
    print(f"R-squared: {r2:.4f}")
    
    # 7. Importance Plot (Top 15)
    importance = best_model.feature_importances_
    feat_importance = pd.Series(importance, index=features).sort_values(ascending=False).head(15)
    
    plt.figure(figsize=(10, 8))
    feat_importance.plot(kind='barh', color='orangered')
    plt.title('Top 15 Feature Importances (XGBoost)')
    plt.xlabel('Importance Score')
    plt.tight_layout()
    plt.savefig('feature_importance_advanced.png')
    plt.close()
    
    # Actual vs Predicted
    plt.figure(figsize=(10, 6))
    plt.scatter(y_test, y_pred, alpha=0.5, color='darkblue')
    plt.plot([y.min(), y.max()], [y.min(), y.max()], 'k--', lw=2)
    plt.title('Actual vs Predicted Ratings (XGBoost)')
    plt.xlabel('Actual Rating')
    plt.ylabel('Predicted Rating')
    plt.savefig('actual_vs_predicted_advanced.png')
    plt.close()
    
    return best_model

if __name__ == "__main__":
    build_advanced_model("IMDB-Movie-Data-Cleaned.csv")
