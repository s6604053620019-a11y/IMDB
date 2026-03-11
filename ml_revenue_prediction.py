import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor, StackingRegressor
from sklearn.metrics import mean_squared_error, r2_score
import xgboost as xgb
import matplotlib.pyplot as plt

def build_revenue_ai_model(file_path):
    print(f"Building Advanced Revenue Prediction AI using {file_path}...")
    df = pd.read_csv(file_path)
    
    # 0. Drop rows where Revenue is NaN (Target variable for this model)
    # We don't want to predict based on filled medians for the target
    df = df.dropna(subset=['Revenue_Millions'])
    
    # 1. Text Analysis on Description (Sentiment/Keyword Influence)
    tfidf = TfidfVectorizer(max_features=50, stop_words='english')
    description_features = tfidf.fit_transform(df['Description']).toarray()
    desc_cols = [f'Desc_{word}' for word in tfidf.get_feature_names_out()]
    df_desc = pd.DataFrame(description_features, columns=desc_cols)
    
    # 2. Genre Encoding
    df['Genre'] = df['Genre'].apply(lambda x: eval(x) if isinstance(x, str) else x)
    df_genres = pd.get_dummies(df['Genre'].explode(), prefix='Genre').groupby(level=0).sum()
    
    # 3. Combine All Features
    # Features: Runtime, Votes, Year, Metascore, Rating + Genre + Description
    X = pd.concat([df[['Runtime_Minutes', 'Votes', 'Year', 'Metascore', 'Rating']], df_genres, df_desc], axis=1)
    y = df['Revenue_Millions']
    
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    
    # 4. Ensemble Stacking (RF + XGBoost)
    print("Training Stacking Ensemble (RandomForest + XGBoost)...")
    estimators = [
        ('rf', RandomForestRegressor(n_estimators=100, random_state=42)),
        ('xgb', xgb.XGBRegressor(n_estimators=100, learning_rate=0.1, random_state=42))
    ]
    
    stack_model = StackingRegressor(
        estimators=estimators,
        final_estimator=GradientBoostingRegressor(random_state=42)
    )
    
    stack_model.fit(X_train, y_train)
    y_pred = stack_model.predict(X_test)
    
    # 5. Evaluation
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    
    print(f"\nRevenue Prediction (Ensemble) Evaluation:")
    print(f"Mean Squared Error: {mse:.4f}")
    print(f"R-squared: {r2:.4f}")
    
    # 6. Visualization
    plt.figure(figsize=(10, 6))
    plt.scatter(y_test, y_pred, alpha=0.5, color='forestgreen')
    plt.plot([y.min(), y.max()], [y.min(), y.max()], 'r--', lw=2)
    plt.title('Actual vs Predicted Revenue (Ensemble AI)')
    plt.xlabel('Actual Revenue (Millions)')
    plt.ylabel('Predicted Revenue (Millions)')
    plt.savefig('actual_vs_predicted_revenue.png')
    plt.close()
    
    print("Revenue analysis plot saved as actual_vs_predicted_revenue.png")

if __name__ == "__main__":
    build_revenue_ai_model("IMDB-Movie-Data-Cleaned.csv")
