from app.scraper.yandex import YandexScraper
import sys

def run_debug():
    def log_cb(evt, code, msg):
        print(f"[{code}] {msg}")

    print("Starting hardened scraper debug...")
    scraper = YandexScraper(emit_event=log_cb, headless=True)
    
    try:
        scraper.setup_driver()
        # Using a term that often triggers ads/promotions
        scraper.scrape('cafe', 'New York', max_results=50)
    except Exception as e:
        print(f"\n!!! SCRAPER STOPPED BY DEBUG LOGIC !!!")
        print(f"Details: {str(e)}")
    finally:
        scraper.close()
        print("Debug session finished.")

if __name__ == "__main__":
    run_debug()
