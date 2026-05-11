import sys
import os
from datetime import datetime

# Add saas_backend to path so we can import from app
sys.path.append(os.path.join(os.getcwd(), "saas_backend"))

from app.scraper.yandex import YandexScraper

def test_scraper():
    def dummy_log(event_type, code, message):
        print(f"[{event_type.upper()}] {code}: {message}")

    print("--- Starting Scraper Test ---")
    scraper = YandexScraper(
        emit_event=dummy_log,
        headless=True, # Set to False if you want to see the browser
        speed=3
    )

    try:
        scraper.setup_driver()
        print("Driver setup successful. Searching...")
        
        # Test with a small query
        results = scraper.scrape("coffee shop", "Moscow", max_results=5)
        
        print("\n--- Test Results ---")
        print(f"Total results found: {len(results)}")
        for i, res in enumerate(results):
            print(f"{i+1}. {res.get('name')} - {res.get('address')}")
            
    except Exception as e:
        print(f"ERROR during test: {str(e)}")
        import traceback
        traceback.print_exc()
    finally:
        scraper.close()
        print("--- Test Finished ---")

if __name__ == "__main__":
    test_scraper()
