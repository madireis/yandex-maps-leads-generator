import sys
import os
from datetime import datetime

# Add current directory to path so app.* imports work
sys.path.append(os.getcwd())

from app.scraper.yandex import YandexScraper

def emit_event(evt_type, code, msg):
    timestamp = datetime.now().strftime("%H:%M:%S")
    # Color coding based on type
    color = ""
    if evt_type == "success": color = "✅ "
    elif evt_type == "error": color = "❌ "
    elif evt_type == "warning": color = "⚠️ "
    else: color = "🔹 "
    
    print(f"[{timestamp}] {color}{code}: {msg}")

def main():
    query = "cafe"
    location = "istanbul"
    
    # IMPORTANT: headless=False so you can see the browser!
    scraper = YandexScraper(emit_event, headless=False)
    
    try:
        scraper.setup_driver()
        print(f"\n--- STARTING DEBUG SCRAPE ---")
        print(f"Query: {query} | Location: {location}")
        print("Note: Browser window is visible. Watch it in parallel with these logs.\n")
        
        # Test with a larger batch to see scrolling and more extractions
        results = scraper.scrape(query, location, max_results=30)
        
        print(f"\n--- SCRAPE COMPLETE ---")
        print(f"Successfully extracted {len(results)} results.")
        for i, r in enumerate(results):
            print(f"{i+1}. {r.get('name')} | Phone: {r.get('phone', 'N/A')} | Coord: {r.get('coordinates', 'N/A')}")
            
    except Exception as e:
        print(f"\nFATAL ERROR: {e}")
        import traceback
        traceback.print_exc()
    finally:
        print("\nBrowser will close in 10 seconds. Check the window now!")
        import time
        time.sleep(10)
        scraper.close()

if __name__ == "__main__":
    main()
