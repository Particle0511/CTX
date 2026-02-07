import time
import feedparser
import psycopg2
from textblob import TextBlob
from datetime import datetime

# 1. DATABASE CONNECTION
# Update with your actual PostgreSQL credentials from .env
DB_HOST = "localhost"
DB_NAME = "ctx_db" # Check your .env for the real DB name
DB_USER = "myuser"
DB_PASS = "mypassword"

# 2. REAL NBA NEWS SOURCE (ESPN RSS)
RSS_URL = "https://www.espn.com/espn/rss/nba/news"

def connect_db():
    return psycopg2.connect(host=DB_HOST, database=DB_NAME, user=DB_USER, password=DB_PASS)

def analyze_sentiment(text):
    """
    Returns a score from -1.0 (Negative) to 1.0 (Positive).
    We multiply this by a 'Volatility Factor' to determine price change.
    """
    blob = TextBlob(text)
    return blob.sentiment.polarity

def fetch_and_process_news():
    print(f"[{datetime.now()}] 📡 Fetching Real World News...")
    feed = feedparser.parse(RSS_URL)
    
    conn = connect_db()
    cursor = conn.cursor()

    # Get all players from DB to match names
    cursor.execute("SELECT id, name, \"currentPrice\" FROM \"Player\"")
    players = cursor.fetchall() # List of (id, name, price)

    for entry in feed.entries[:5]: # Check top 5 headlines
        headline = entry.title
        
        for player_id, player_name, current_price in players:
            # Check if headline contains a player's name (e.g., "LeBron")
            # Simple check: is the last name in the headline?
            last_name = player_name.split(" ")[-1]
            
            if last_name in headline:
                print(f"   MATCH FOUND: {player_name} in '{headline}'")
                
                # 1. Analyze Sentiment
                sentiment_score = analyze_sentiment(headline)
                
                # 2. Determine Impact (If sentiment is 0, we give it a small random hype boost)
                if sentiment_score == 0:
                    sentiment_score = 0.1 
                
                # Impact Multiplier (e.g., Sentiment 0.5 * 10 = $5.00 increase)
                impact_value = sentiment_score * 10 
                new_price = round(current_price + impact_value, 2)

                # 3. Write to Database (News + Price Update)
                try:
                    # A. Insert News
                    cursor.execute("""
                        INSERT INTO \"News\" (id, content, impact, \"playerId\", \"createdAt\")
                        VALUES (gen_random_uuid(), %s, %s, %s, NOW())
                    """, (headline, sentiment_score, player_id))

                    # B. Update Player Price
                    cursor.execute("""
                        UPDATE \"Player\" SET \"currentPrice\" = %s, \"updatedAt\" = NOW()
                        WHERE id = %s
                    """, (new_price, player_id))

                    # C. Add Price Tick (For Chart)
                    cursor.execute("""
                        INSERT INTO \"PriceTick\" (id, \"playerId\", price, timestamp)
                        VALUES (gen_random_uuid(), %s, %s, NOW())
                    """, (player_id, new_price))

                    conn.commit()
                    print(f"   ✅ EXECUTED: {player_name} moved to ${new_price}")

                except Exception as e:
                    print(f"   ❌ ERROR: {e}")
                    conn.rollback()

    cursor.close()
    conn.close()

if __name__ == "__main__":
    # Run loop every 60 seconds
    while True:
        fetch_and_process_news()
        time.sleep(60)