import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

def build_recommender(file_path):
    print(f"Building Content-Based Movie Recommender from {file_path}...")
    df = pd.read_csv(file_path)
    
    # Combine relevant features for recommendation
    df['Genre_Clean'] = df['Genre'].apply(lambda x: " ".join(eval(x) if isinstance(x, str) else x).lower())
    df['Director_Clean'] = df['Director'].apply(lambda x: str(x).lower().replace(" ", ""))
    df['Actors_Clean'] = df['Actors'].apply(lambda x: str(x).lower().replace(" ", "").replace(",", " "))
    
    # Create the 'soup' of metadata
    df['soup'] = df['Genre_Clean'] + " " + df['Director_Clean'] + " " + df['Actors_Clean'] + " " + df['Description'].str.lower()
    
    tfidf = TfidfVectorizer(stop_words='english')
    tfidf_matrix = tfidf.fit_transform(df['soup'])
    
    cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)
    
    def get_recommendations(title, cosine_sim=cosine_sim):
        indices = pd.Series(df.index, index=df['Title']).drop_duplicates()
        if title not in indices:
            return f"Movie '{title}' not found."
            
        idx = indices[title]
        sim_scores = list(enumerate(cosine_sim[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        sim_scores = sim_scores[1:6] # Top 5 similar
        
        movie_indices = [i[0] for i in sim_scores]
        return df['Title'].iloc[movie_indices].tolist()

    # Test
    test_movie = "Guardians of the Galaxy"
    results = get_recommendations(test_movie)
    print(f"\nTop 5 Recommendations for '{test_movie}':")
    for i, m in enumerate(results):
        print(f"{i+1}. {m}")
        
    return get_recommendations

if __name__ == "__main__":
    build_recommender("IMDB-Movie-Data-Cleaned.csv")
