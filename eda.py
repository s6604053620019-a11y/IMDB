import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

def perform_eda(file_path):
    print(f"Performing EDA on {file_path}...")
    df = pd.read_csv(file_path)
    
    # Set the style for plots
    sns.set_theme(style="whitegrid")
    
    # 1. Distribution of Ratings
    plt.figure(figsize=(10, 6))
    sns.histplot(df['Rating'], bins=20, kde=True, color='skyblue')
    plt.title('Distribution of Movie Ratings')
    plt.xlabel('Rating')
    plt.ylabel('Frequency')
    plt.savefig('rating_distribution.png')
    plt.close()

    # 2. Revenue vs Rating (Scatter plot)
    plt.figure(figsize=(10, 6))
    sns.scatterplot(x='Rating', y='Revenue_Millions', data=df, alpha=0.5, color='coral')
    plt.title('Movie Rating vs Revenue')
    plt.xlabel('Rating')
    plt.ylabel('Revenue (Millions)')
    plt.savefig('rating_vs_revenue.png')
    plt.close()

    # 3. Number of Movies per Year
    plt.figure(figsize=(10, 6))
    sns.countplot(x='Year', data=df, palette='viridis')
    plt.title('Number of Movies Released per Year')
    plt.xlabel('Year')
    plt.ylabel('Count')
    plt.savefig('movies_per_year.png')
    plt.close()

    # 4. Correlation Heatmap (Numerical columns only)
    numerical_df = df.select_dtypes(include=['float64', 'int64'])
    plt.figure(figsize=(12, 8))
    sns.heatmap(numerical_df.corr(), annot=True, cmap='coolwarm', fmt=".2f")
    plt.title('Correlation Heatmap of Movie Features')
    plt.savefig('correlation_heatmap.png')
    plt.close()

    print("\nEDA plots saved as PNG files.")

if __name__ == "__main__":
    perform_eda("IMDB-Movie-Data-Cleaned.csv")
