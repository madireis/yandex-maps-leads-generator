import sys
import os
import time
from datetime import datetime

# Add current directory to path
sys.path.append(os.getcwd())

from app.scraper.yandex import YandexScraper

def emit_event(t, c, m):
    if c == "SHOP_EXTRACTED":
        print(f"[{datetime.now().strftime('%H:%M:%S')}] ✅ Extracted: {m}")

def main():
    query = "restaurant"
    location = "istanbul"
    
    # Path B: Deep Extraction (With Socials)
    print("\n--- BENCHMARK: DEEP SCAN (WITH SOCIALS) ---")
    scraper = YandexScraper(emit_event, headless=True, speed=5)
    
    try:
        scraper.setup_driver()
        start_time = time.time()
        
        # We pass Social Media to trigger Path B (the click/panel)
        results = scraper.scrape(query, location, max_results=3, fields=["Name", "Social Media"])
        
        end_time = time.time()
        total_time = end_time - start_time
        avg_time = total_time / len(results) if results else 0
        
        print(f"\n--- RESULTS ---")
        print(f"Total Results: {len(results)}")
        print(f"Total Time: {total_time:.2f}s")
        print(f"Average Time per Result: {avg_time:.2f}s")
        
    finally:
        scraper.close()

if __name__ == "__main__":
    main()
