import time
import random
import urllib.parse as urlparse
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

class GoogleEnricher:
    def __init__(self, headless=True):
        self.headless = headless
        self.driver = None

    def setup_driver(self):
        """Initializes the Selenium driver with bot detection evasion."""
        try:
            options = Options()
            if self.headless:
                options.add_argument("--headless=new")
            
            options.add_argument("--disable-gpu")
            options.add_argument("--no-sandbox")
            options.add_argument("--disable-dev-shm-usage")
            options.add_argument("--disable-blink-features=AutomationControlled")
            options.add_argument("--start-maximized")
            
            # Use a realistic User-Agent
            user_agents = [
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
                "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            ]
            options.add_argument(f"user-agent={random.choice(user_agents)}")
            
            service = Service(ChromeDriverManager().install())
            self.driver = webdriver.Chrome(service=service, options=options)
            
            # Further bot detection evasion
            self.driver.execute_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined});")
            
            return True
        except Exception as e:
            print(f"❌ Failed to setup driver: {e}")
            return False

    def clean_google_url(self, url):
        """Extracts the real destination URL from Google's redirect URL."""
        if not url:
            return None
        if "google.com/url" in url:
            try:
                parsed = urlparse.urlparse(url)
                captured_url = urlparse.parse_qs(parsed.query).get('q')
                if captured_url:
                    return captured_url[0]
            except Exception:
                pass
        return url

    def find_website(self, business_name, address=""):
        """Searches Google for a business and attempts to find its website link."""
        if not self.driver:
            if not self.setup_driver():
                return None

        try:
            # Construct a precise search query
            search_query = f"{business_name} {address} website"
            encoded_query = urlparse.quote(search_query)
            url = f"https://www.google.com/search?q={encoded_query}"
            
            print(f"SEARCHING: {search_query}")
            self.driver.get(url)
            
            # Wait for results to load
            time.sleep(random.uniform(2.5, 4.0))
            
            # Comprehensive list of selectors for the "Website" button in Knowledge Panels
            # Google frequently updates these, so we use multiple strategies
            website_selectors = [
                "a[aria-label^='Website']",
                "a[data-tooltip='Visit website']",
                "a[jsname='UWckNb']", # Common JS name for the button
                "a.ab_button", # Action Button class
                "//a[contains(@href, 'http') and .//span[contains(text(), 'Website')]]",
                "//a[contains(@href, 'http') and contains(., 'Website')]",
                "//div[text()='Website']/parent::a"
            ]
            
            for selector in website_selectors:
                try:
                    if selector.startswith("//"):
                        element = self.driver.find_element(By.XPATH, selector)
                    else:
                        element = self.driver.find_element(By.CSS_SELECTOR, selector)
                    
                    if element:
                        raw_url = element.get_attribute("href")
                        final_url = self.clean_google_url(raw_url)
                        if final_url and "google.com" not in final_url:
                            print(f"FOUND: {final_url}")
                            return final_url
                except:
                    continue

            # Fallback: Check the first organic result if it looks like a direct match
            # (Sometimes there's no Knowledge Panel but the first result is the official site)
            try:
                first_result = self.driver.find_element(By.CSS_SELECTOR, "h3")
                parent_a = first_result.find_element(By.XPATH, "./parent::a")
                organic_url = self.clean_google_url(parent_a.get_attribute("href"))
                
                # Basic check to avoid social media or directories as "official" websites
                forbidden_domains = ['facebook.com', 'instagram.com', 'yelp.com', 'tripadvisor.com', 'yandex.ru', 'yellowpages.com']
                if organic_url and not any(d in organic_url for d in forbidden_domains):
                    print(f"INFO: Found via organic result: {organic_url}")
                    return organic_url
            except:
                pass

            print(f"NOT FOUND: No website found for {business_name}")
            return None

        except Exception as e:
            print(f"ERROR: {e}")
            return None

    def close(self):
        if self.driver:
            try:
                self.driver.quit()
            except:
                pass

if __name__ == "__main__":
    # Test cases
    enricher = GoogleEnricher(headless=False) # Keep it visible for testing
    try:
        results = []
        test_shops = [
            {"name": "Glamora Beauty", "address": "Istanbul"},
            {"name": "Vogue Kuaför", "address": "Istanbul"}
        ]
        
        for shop in test_shops:
            site = enricher.find_website(shop['name'], shop['address'])
            results.append({"shop": shop['name'], "website": site})
            time.sleep(2) # Delay between searches
            
        print("\n--- TEST RESULTS ---")
        for res in results:
            print(f"{res['shop']}: {res['website']}")
            
    finally:
        enricher.close()
