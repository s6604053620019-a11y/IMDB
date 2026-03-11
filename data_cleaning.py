import pandas as pd
import numpy as np

def clean_imdb_data(file_path):
    print(f"Loading data from {file_path}...")
    df = pd.read_csv(file_path)
    
    # 1. Standardize column names (remove spaces)
    df.columns = [c.replace(' ', '_').replace('(', '').replace(')', '') for c in df.columns]
    
    # 2. Check for missing values
    print("Missing values before cleaning:")
    print(df.isnull().sum())
    
    # 3. Handle missing values
    # For Revenue, fill with median (robust to outliers)
    df['Revenue_Millions'] = df['Revenue_Millions'].fillna(df['Revenue_Millions'].median())
    
    # For Metascore, fill with mean
    df['Metascore'] = df['Metascore'].fillna(df['Metascore'].mean())
    
    # 4. Process Categorical Data (Optional but good for EDA)
    # Split Genre into a list
    df['Genre'] = df['Genre'].apply(lambda x: x.split(','))
    
    # 5. Summary of cleaning
    print("\nMissing values after cleaning:")
    print(df.isnull().sum())
    
    output_path = "IMDB-Movie-Data-Cleaned.csv"
    df.to_csv(output_path, index=False)
    print(f"\nCleaned data saved to {output_path}")
    return df

if __name__ == "__main__":
    clean_imdb_data("IMDB-Movie-Data.csv")
