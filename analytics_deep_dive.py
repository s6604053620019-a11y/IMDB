import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np

def deep_dive_analytics(file_path):
    print(f"Starting Deep Dive Analytics on {file_path}...")
    df = pd.read_csv(file_path)
    
    # 1. Director Performance (Top 10 by Rating, min 5 movies)
    director_stats = df.groupby('Director').agg({'Rating': 'mean', 'Revenue_Millions': 'sum', 'Title': 'count'})
    top_directors = director_stats[director_stats['Title'] >= 3].sort_values(by='Rating', ascending=False).head(10)
    
    plt.figure(figsize=(12, 6))
    sns.barplot(x=top_directors['Rating'], y=top_directors.index, palette='magma')
    plt.title('Top 10 Directors by Average Rating (Min 3 Movies)')
    plt.xlabel('Average Rating')
    plt.ylabel('Director')
    plt.tight_layout()
    plt.savefig('top_directors_rating.png')
    plt.close()
    
    # 2. Actor Impact (Individual actors from comma-separated list)
    # Explode actors to analyze individually
    df_actors = df.copy()
    df_actors['Actors'] = df_actors['Actors'].str.split(',')
    df_actors = df_actors.explode('Actors')
    df_actors['Actors'] = df_actors['Actors'].str.strip()
    
    actor_stats = df_actors.groupby('Actors').agg({'Rating': 'mean', 'Revenue_Millions': 'sum', 'Title': 'count'})
    top_actors_revenue = actor_stats.sort_values(by='Revenue_Millions', ascending=False).head(10)
    
    plt.figure(figsize=(12, 6))
    sns.barplot(x=top_actors_revenue['Revenue_Millions'], y=top_actors_revenue.index, palette='viridis')
    plt.title('Top 10 Actors by Total Revenue Generated')
    plt.xlabel('Total Revenue (Millions)')
    plt.ylabel('Actor')
    plt.tight_layout()
    plt.savefig('top_actors_revenue.png')
    plt.close()
    
    # 3. Genre Trends Over Time (2006-2016)
    # data_cleaning.py already split Genre into lists, but CSV saved it as string of list
    df['Genre'] = df['Genre'].apply(lambda x: eval(x) if isinstance(x, str) else x)
    df_genres = df.explode('Genre')
    
    genre_year = df_genres.groupby(['Year', 'Genre']).size().unstack().fillna(0)
    # Pick top 5 genres to plot for clarity
    top_5_genres = df_genres['Genre'].value_counts().head(5).index
    
    plt.figure(figsize=(14, 8))
    for genre in top_5_genres:
        plt.plot(genre_year.index, genre_year[genre], marker='o', label=genre)
    
    plt.title('Growth Trends of Top 5 Genres (2006-2016)')
    plt.xlabel('Year')
    plt.ylabel('Number of Movies Released')
    plt.legend()
    plt.grid(True, linestyle='--', alpha=0.6)
    plt.savefig('genre_trends_time.png')
    plt.close()
    
    # 4. Impact of Runtime on Revenue
    plt.figure(figsize=(10, 6))
    sns.regplot(x='Runtime_Minutes', y='Revenue_Millions', data=df, scatter_kws={'alpha':0.3}, line_kws={"color": "red"})
    plt.title('Relationship Between Runtime and Revenue')
    plt.xlabel('Runtime (Minutes)')
    plt.ylabel('Revenue (Millions)')
    plt.savefig('runtime_vs_revenue.png')
    plt.close()

    print("Deep Dive Analytics completed. Charts saved as PNG files.")

if __name__ == "__main__":
    deep_dive_analytics("IMDB-Movie-Data-Cleaned.csv")
