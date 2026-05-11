import time
import random
import hashlib
import os
from datetime import datetime
from typing import List, Dict, Any, Callable
import urllib.parse as urlparse

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.keys import Keys
from selenium.common.exceptions import (
    NoSuchElementException,
    TimeoutException,
    ElementClickInterceptedException,
    StaleElementReferenceException
)
from webdriver_manager.chrome import ChromeDriverManager

import re
from app.scraper.base import BaseScraper

class YandexScraper(BaseScraper):
    def __init__(self, emit_event: Callable[[str, str, str], None], check_control: Callable[[], str] = None, on_result: Callable[[Dict[str, Any]], None] = None, headless: bool = True, speed: int = 3, scroll_attempts: int = 8, scroll_delay: float = 1.2):
        super().__init__(emit_event)
        self.driver = None
        self.check_control = check_control
        self.on_result = on_result
        self.headless = headless
        self.speed = max(1, min(5, speed))
        self.processed_ids = set()
        self.scroll_step = 800
        self.scroll_delay = scroll_delay
        self.max_scroll_attempts = scroll_attempts
        self.stop_requested = False
        self.paused = False
        self.debug_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "static", "debug")
        os.makedirs(self.debug_dir, exist_ok=True)
        self.setup_driver()
        # Speed-based delays from main.py
        self.delays = {
            1: {'min': 2.0, 'max': 3.5, 'extract': 3},
            2: {'min': 1.5, 'max': 2.5, 'extract': 2},
            3: {'min': 1.0, 'max': 2.0, 'extract': 1.5},
            4: {'min': 0.4, 'max': 1.0, 'extract': 0.6},
            5: {'min': 0.2, 'max': 0.5, 'extract': 0.3}
        }

    def request_pause(self): self.paused = True
    def request_resume(self): self.paused = False
    def stop(self): self.stop_requested = True
    
    def wait_if_paused(self):
        while self.paused and not self.stop_requested:
            if self.check_control:
                signal = self.check_control()
                if signal == "resume": self.paused = False
                if signal == "stop": self.stop_requested = True
            time.sleep(0.5)
        
        if self.check_control:
            signal = self.check_control()
            if signal == "pause": self.paused = True
            if signal == "stop": self.stop_requested = True

    def smart_delay(self, delay_type='normal'):
        if self.stop_requested: return
        self.wait_if_paused()
        
        if self.speed == 5:
            # In super fast mode, we rely purely on reactive waits
            return

        if delay_type == 'extract':
            delay = self.delays[self.speed]['extract']
        elif delay_type == 'short':
            delay = max(0.3, self.delays[self.speed]['min'] * 0.5)
        else:
            delay_range = self.delays[self.speed]
            delay = random.uniform(delay_range['min'], delay_range['max'])
        
        time.sleep(delay)

    def wait_for_element(self, selector, timeout=5):
        """Reactive wait for an element to appear"""
        try:
            return WebDriverWait(self.driver, timeout).until(
                EC.presence_of_element_located((By.CSS_SELECTOR, selector))
            )
        except:
            return None

    def wait_until_stable(self, check_fn, timeout=3):
        """Wait until a condition is met (reactive stability)"""
        start = time.time()
        while time.time() - start < timeout:
            if check_fn(): return True
            if self.stop_requested: break
            time.sleep(0.1)
        return False

    def setup_driver(self):
        try:
            options = Options()
            if self.headless: 
                options.add_argument("--headless=new")
                options.add_argument("--window-size=1920,1080")
            
            # Performance optimizations
            options.add_argument("--disable-gpu")
            options.add_argument("--no-sandbox")
            options.add_argument("--disable-dev-shm-usage")
            options.add_argument("--disable-blink-features=AutomationControlled")
            options.add_argument("--start-maximized")
            options.add_argument("--disable-extensions")
            options.add_argument("--disable-notifications")
            options.add_argument("--disable-popup-blocking")
            options.add_argument("--disable-3d-apis")
            options.add_argument("--disable-webgl")
            options.add_argument("--disable-renderer-backgrounding")
            options.add_argument("--disable-backgrounding-occluded-windows")
            
            # Use normal strategy to prevent renderer timeouts on heavy sites like Yandex
            options.page_load_strategy = 'normal'
            
            # Using neutral language for better international results
            options.add_argument("--lang=en-US")
            
            options.add_experimental_option("excludeSwitches", ["enable-automation"])
            options.add_experimental_option("useAutomationExtension", False)
            
            # Speed optimizations from main.py
            prefs = {
                "profile.default_content_setting_values.notifications": 2,
                "profile.managed_default_content_settings.images": 2 if self.speed > 2 else 1,
                "profile.managed_default_content_settings.javascript": 1,
                "intl.accept_languages": "en-US,en"
            }
            options.add_experimental_option("prefs", prefs)
            
            user_agents = [
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36"
            ]
            options.add_argument(f'user-agent={random.choice(user_agents)}')
            
            try:
                # First try: Use Selenium 4's built-in ChromeDriverManager (most reliable in Docker)
                from selenium.webdriver.chrome.service import Service as ChromeService
                from selenium.webdriver.chrome.options import Options as ChromeOptions
                service = ChromeService()
                self.driver = webdriver.Chrome(service=service, options=options)
            except Exception as driver_err:
                # Second try: Use webdriver_manager explicitly  
                self.log("warning", "DRIVER_FALLBACK", f"Built-in driver failed ({driver_err}), trying webdriver-manager...")
                try:
                    from webdriver_manager.chrome import ChromeDriverManager
                    service = Service(ChromeDriverManager().install())
                    self.driver = webdriver.Chrome(service=service, options=options)
                except Exception as wdm_err:
                    # Third try: Use system chromedriver directly
                    self.log("warning", "DRIVER_FALLBACK2", f"WDM failed ({wdm_err}), trying system chromedriver...")
                    service = Service("/usr/bin/chromedriver")
                    self.driver = webdriver.Chrome(service=service, options=options)
            
            self.driver.execute_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined});")
            
            # Set timeouts - increased for stability and heavy map loads
            self.driver.set_page_load_timeout(60)
            self.driver.set_script_timeout(60)
            
            self.log("info", "DRIVER_READY", "Driver initialized")
        except Exception as e:
            self.log("error", "DRIVER_ERROR", f"Driver setup failed: {str(e)}")
            raise

    def close(self):
        if self.driver:
            try: self.driver.quit()
            except: pass

    def get_shop_id(self, shop_element):
        """Generate unique ID for a shop element (main.py logic)"""
        try:
            # Try to get existing ID
            shop_id = shop_element.get_attribute('data-id') or \
                     shop_element.get_attribute('data-log-id') or \
                     shop_element.get_attribute('data-object')
            
            if shop_id:
                return str(shop_id)
            
            # Generate ID from text content
            try:
                title = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__title').text.strip()
                address_node = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__address')
                address = address_node.text.strip()
                unique_string = f"{title}|{address}"
                return hashlib.md5(unique_string.encode()).hexdigest()[:20]
            except:
                # Fallback: use outerHTML hash
                html = shop_element.get_attribute('outerHTML')[:200]
                return hashlib.md5(html.encode()).hexdigest()[:20]
        except:
            return f"shop_{int(time.time() * 1000)}"

    def get_shop_name_from_listing(self, shop_element):
        try:
            title = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__title').text.strip()
            return title
        except:
            try:
                title = shop_element.find_element(By.CSS_SELECTOR, '.search-snippet-view__title').text.strip()
                return title
            except:
                return "Unknown Shop"

    def get_shop_address_from_listing(self, shop_element):
        try: return shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__address').text.strip()
        except: return None

    def extract_from_listing(self, shop_element) -> Dict[str, Any]:
        """Fast path: Extract data directly from search result snippet"""
        data = {'phone': "", 'website': ""}
        try:
            data['name'] = self.get_shop_name_from_listing(shop_element)
            data['address'] = self.get_shop_address_from_listing(shop_element)
            
            # Rating
            try:
                rating_el = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__rating')
                data['rating'] = rating_el.text.strip()
            except:
                try:
                    rating_el = shop_element.find_element(By.CSS_SELECTOR, '.business-rating-badge-view__rating')
                    data['rating'] = rating_el.text.strip()
                except: pass
            
            # Reviews count
            try:
                reviews_el = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__rating-count')
                text = reviews_el.text
                data['reviews_count'] = "".join(filter(str.isdigit, text))
            except: pass
            
            # Category
            try:
                cat_el = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__categories')
                data['category'] = cat_el.text.strip()
            except: pass
            
            data['scraped_at'] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        except: pass
        return data

    def find_all_shop_elements_fast(self):
        try:
            if self.speed < 4: time.sleep(0.5)
            shop_elements = self.driver.find_elements(By.CSS_SELECTOR, 'li.search-snippet-view')
            loaded_shops = []
            for element in shop_elements:
                try:
                    # Quick filter
                    cls = element.get_attribute("class") or ""
                    if "placeholder" in cls: continue
                    
                    # Skip collections or ads based on body class
                    body = element.find_elements(By.CSS_SELECTOR, '.search-snippet-view__body')
                    if body:
                        b_cls = body[0].get_attribute('class') or ""
                        if '_type_collection' in b_cls or '_type_ad' in b_cls:
                            continue
                    
                    # Secondary check for collection-specific views
                    if element.find_elements(By.CSS_SELECTOR, '.search-collection-snippet-view'):
                        continue

                    loaded_shops.append(element)
                except StaleElementReferenceException:
                    continue
            return loaded_shops
        except Exception:
            return []

    def click_shop_fast(self, shop_element, shop_name, shop_id=None):
        """Click on a shop element, with stale-element recovery if shop_id is provided"""
        try:
            # 1. Try to use the element we have
            try:
                self.driver.execute_script("arguments[0].scrollIntoView({behavior: 'instant', block: 'center'});", shop_element)
            except StaleElementReferenceException:
                if not shop_id: raise
                # Re-find if stale
                self.log("info", "STALE_RECOVERY", f"Re-finding {shop_name}...")
                shop_element = self.driver.find_element(By.CSS_SELECTOR, f"li.search-snippet-view[data-id='{shop_id}'], li.search-snippet-view[data-log-id='{shop_id}']")
                self.driver.execute_script("arguments[0].scrollIntoView({behavior: 'instant', block: 'center'});", shop_element)

            # 2. Perform the click
            try:
                # Try title link first ( cleaner navigation)
                title_link = shop_element.find_element(By.CSS_SELECTOR, '.search-snippet-view__link-overlay, .search-snippet-view__title, a[href*="/org/"]')
                try: title_link.click()
                except: self.driver.execute_script("arguments[0].click();", title_link)
            except:
                # Fallback to whole card click
                try: shop_element.click()
                except: self.driver.execute_script("arguments[0].click();", shop_element)
            
            if self.speed < 5: self.smart_delay('short')
            return True
        except Exception as e:
            self.log("error", "ACTION_CLICK_FAIL", f"Failed to click {shop_name}: {e}")
            return False

    def ensure_overview_tab_fast(self):
        """Force return to 'About' tab (Aggressive Turkish + Photo Escape)"""
        try:
            # 1. Photo/Gallery Viewer Escape (High Priority)
            curr_url = self.driver.current_url.lower()
            if any(k in curr_url for k in ['/photos', '/fotograf', '/gallery', '/album']):
                self.log("warning", "DEBUG_NAV", "Stuck in Photos! Forcing escape...")
                
                # Try clicking the back arrow inside the panel (Found in user screenshot)
                try:
                    back_btn = self.driver.find_element(By.CSS_SELECTOR, '.map-org-panel-view__back, .back-button')
                    self.driver.execute_script("arguments[0].click();", back_btn)
                    time.sleep(0.8)
                except: pass
                
                # If still in photos, try clicking the business name title to reset
                try:
                    title = self.driver.find_element(By.CSS_SELECTOR, 'h1.orgpage-header-view__header, h1.business-title-view__title')
                    self.driver.execute_script("arguments[0].click();", title)
                    time.sleep(0.5)
                except: pass

            # 2. Tab Verification & Switching
            try:
                # Get all tabs
                tabs = self.driver.find_elements(By.CSS_SELECTOR, '[role="tab"]')
                for tab in tabs:
                    text = tab.text.lower()
                    # If this is the About/Overview tab, click it if not selected
                    if any(k in text for k in ["genel", "hakkında", "overview", "обзор", "about"]):
                        if tab.get_attribute("aria-selected") != "true":
                            self.driver.execute_script("arguments[0].click();", tab)
                            time.sleep(0.5)
                        return True
            except: pass
            
            # 3. Fallback: Just click the first tab if we are still lost
            try:
                first_tab = self.driver.find_element(By.CSS_SELECTOR, '[role="tab"]:first-child')
                self.driver.execute_script("arguments[0].click();", first_tab)
            except: pass
            
        except: pass
        return True

    def extract_basic_info(self, panel) -> Dict[str, str]:
        """Extract basic shop info (Scoped to panel)"""
        data: Dict[str, str] = {'address': ""}
        try:
            # Name (updated selectors for current Yandex Maps DOM)
            name_selectors = [
                'h1.orgpage-header-view__title',
                'h1.orgpage-header-view__header',
                'h1.business-title-view__title',
                '.card-header-view__title',
                'h1'
            ]
            for selector in name_selectors:
                try:
                    element = panel.find_element(By.CSS_SELECTOR, selector)
                    text = element.text.strip()
                    if text:
                        data['name'] = text
                        break
                except: continue
            
            # Address (updated selectors for current Yandex Maps DOM)
            address_selectors = [
                '.business-contacts-view__address',
                '.orgpage-header-view__address',
                '.business-contacts-view__address-link',
                '[itemprop="address"]',
                '.business-address-view__address',
                '.business-overview-view__address',
                '.business-contacts-view__value',
                '[class*="address-view__address"]',
                '.card-item-view__content[data-type="address"]'
            ]
            for selector in address_selectors:
                try:
                    address_elems = panel.find_elements(By.CSS_SELECTOR, selector)
                    for elem in address_elems:
                        text = elem.text.strip()
                        if text and len(text) > 5:
                            data['address'] = text
                            break
                    if data['address']: break
                except: continue
            
            # Regex Fallback for Address (Multilingual)
            if not data['address']:
                try:
                    body_text = self.driver.find_element(By.TAG_NAME, "body").text
                    import re
                    # Supports English, Turkish, Russian
                    addr_match = re.search(r'(?:Adres|Address|Адрес)\n(.*?)\n', body_text)
                    if addr_match:
                        data['address'] = addr_match.group(1).strip()
                except: pass
            
            # Category (updated selectors)
            try:
                cat_selectors = [
                    'a.orgpage-categories-info-view__link',
                    '.business-header-category-view__category',
                    '.orgpage-header-view__category',
                    '[class*="category"]'
                ]
                for sel in cat_selectors:
                    try:
                        cat_els = panel.find_elements(By.CSS_SELECTOR, sel)
                        if cat_els:
                            text = cat_els[0].text.strip()
                            if text:
                                data['category'] = text
                                break
                    except: continue
            except: pass
        except: pass
        return data

    def extract_contact_info(self, panel) -> Dict[str, str]:
        """Extract contact information (Scoped to panel)"""
        data = {'phone': "", 'website': ""}
        phones = []
        try:
            # 1. Try to click "Show phone" / "Telefonu göster" button (updated selectors)
            try:
                reveal_selectors = [
                    '.card-phones-view__more-wrapper',
                    '.card-phones-view__more',
                    'button[class*="phone-reveal"]',
                    '.business-phones-view__show-button',
                    '[class*="phones-view__more"]'
                ]
                for sel in reveal_selectors:
                    btns = self.driver.find_elements(By.CSS_SELECTOR, sel)
                    for btn in btns:
                        try:
                            self.driver.execute_script("arguments[0].click();", btn)
                            time.sleep(0.6)
                            # Only need to click one "Show" button
                            break
                        except: continue
            except: pass

            # 2. Collect phones (updated selectors for current Yandex Maps DOM)
            p_sels = [
                '.card-phones-view__phone-number',
                '.card-phones-view__number',
                '[itemprop="telephone"]',
                '.business-phones-view__phone-number',
                '.business-phones-view__phone',
                '.business-phones-view__phone-list'
            ]
            for selector in p_sels:
                elements = panel.find_elements(By.CSS_SELECTOR, selector)
                for elem in elements:
                    raw_text = elem.text.strip()
                    if not raw_text: continue
                    if any(c.isdigit() for c in raw_text):
                        if raw_text not in phones: phones.append(raw_text)
            
            # Regex Fallback for Phone (International + Local 444/0850)
            if not phones:
                try:
                    body_text = self.driver.find_element(By.TAG_NAME, "body").text
                    import re
                    # Match international formats (+90...)
                    intl_matches = re.findall(r'\+\d{1,3}[\s\-]?\d{3}[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}', body_text)
                    # Match 444 and 0850 formats (Turkey specific)
                    local_matches = re.findall(r'\b(444\s?\d{1}\s?\d{3}|444\s?\d{4}|0850\s?\d{3}\s?\d{2}\s?\d{2})\b', body_text)
                    
                    for pm in (intl_matches + local_matches):
                        if pm not in phones: phones.append(pm)
                except: pass
            
            if phones: data['phone'] = ' | '.join(phones[:2])
            
            # 3. Website (updated selectors)
            try:
                w_sels = [
                    'a.business-urls-view__link',
                    '.business-urls-view__link',
                    '[itemprop="url"]',
                    '.business-urls-view__text',
                    'a[class*="urls-view__link"]'
                ]
                for sel in w_sels:
                    w_els = panel.find_elements(By.CSS_SELECTOR, sel)
                    for w in w_els:
                        hr = w.get_attribute('href')
                        if hr and 'http' in hr:
                            # Filter out yandex internal links
                            if 'yandex' not in hr.lower() and 'ya.ru' not in hr.lower():
                                data['website'] = hr
                                break
                    if data['website']: break
                
                # Regex Fallback for Website
                if not data['website']:
                    try:
                        body_text = self.driver.find_element(By.TAG_NAME, "body").text
                        import re
                        # Look for www.domain.com or domain.com.tr
                        www_match = re.search(r'\b(www\.[a-zA-Z0-9-]+\.[a-zA-Z0-9.-]+)\b', body_text)
                        if not www_match:
                            www_match = re.search(r'\b([a-zA-Z0-9-]+\.(?:com\.tr|org\.tr|net\.tr|info|biz|site|online))\b', body_text)
                            
                        if www_match:
                            data['website'] = "https://" + www_match.group(1).strip()
                    except: pass
            except: pass
            
        except: pass
        return data

    def extract_social_links(self, panel) -> Dict[str, str]:
        """Extract social media links with high-precision parsing for Yandex Maps markup"""
        socials = {}
        try:
            # Scroll both the panel and the whole window to ensure visibility
            try:
                self.driver.execute_script('arguments[0].scrollTop = arguments[0].scrollHeight', panel)
                self.driver.execute_script('window.scrollTo(0, document.body.scrollHeight)')
                time.sleep(2.0) # Wait longer for lazy loading
            except: pass
            
            # Strategy 1: User's exact markup containers
            selectors = [
                '.business-contacts-view__social-button a',
                '.card-feature-view__main-content a[itemprop="sameAs"]',
                '.business-contacts-view__social-button',
                'a[aria-label*="Sosyal"]',
                'a[aria-label*="Social"]'
            ]
            
            social_btns = []
            for sel in selectors:
                found = self.driver.find_elements(By.CSS_SELECTOR, sel)
                if found:
                    social_btns.extend(found)
            
            # Remove duplicates while preserving order
            seen_elements = set()
            unique_btns = []
            for btn in social_btns:
                if btn not in seen_elements:
                    unique_btns.append(btn)
                    seen_elements.add(btn)
            
            self.log("info", "SOCIAL_SCAN", f"Found {len(unique_btns)} candidate elements")

            for btn in unique_btns:
                try:
                    url = btn.get_attribute('href')
                    if not url or 'http' not in url: 
                        # Try to find a link inside if we grabbed the container
                        inner_link = btn.find_element(By.TAG_NAME, 'a')
                        url = inner_link.get_attribute('href')
                    
                    if not url or 'http' not in url: continue
                    
                    # Normalize labels for platform detection
                    aria = (btn.get_attribute('aria-label') or '').lower()
                    title = (btn.get_attribute('title') or '').lower()
                    text = (btn.text or '').lower()
                    label = f"{aria} {title} {text} {url}".lower()
                    
                    self.log("info", "SOCIAL_LINK_DATA", f"Link: {url[:30]} | Label: {aria[:20]}")
                    
                    if 'facebook' in label or 'fb.com' in url: socials['facebook'] = url
                    elif 'instagram' in label or 'instagr' in url: socials['instagram'] = url
                    elif 'twitter' in label or 'x.com' in url: socials['twitter'] = url
                    elif 'youtube' in label: socials['youtube'] = url
                    elif 'linkedin' in label: socials['linkedin'] = url
                    elif 't.me' in url or 'telegram' in label: socials['telegram'] = url
                    elif 'vk.com' in url or 'vkontakte' in label: socials['vk'] = url
                    elif 'wa.me' in url or 'whatsapp' in label: socials['whatsapp'] = url
                    elif 'tiktok' in label or 'tiktok.com' in url: socials['tiktok'] = url
                except:
                    continue
        except Exception as e:
            self.log("warning", "SOCIAL_EXTRACT_ERR", f"Error: {str(e)[:30]}")
            
        if socials:
            self.log("success", "SOCIALS_FOUND", f"Extracted {len(socials)} social links: {list(socials.keys())}")
            
        return socials

    def extract_metadata(self, panel) -> Dict[str, str]:
        """Extract metadata (Scoped to panel)"""
        data: Dict[str, str] = {
            'rating': "",
            'reviews_count': "",
            'opening_hours': ""
        }
        try:
            # 1. Rating
            rating_selectors = [
                '.business-rating-badge-view__rating-text',
                'span.business-rating-badge-view__rating-value',
                '.business-rating-badge-view__rating-value',
                '.business-rating-badge-view__rating',
                '[class*="rating-badge-view__rating-text"]',
                '[class*="rating-badge-view__rating"]',
                '[class*="rating-value"]'
            ]
            
            # Try aria-label first as it often contains the most precise data
            try:
                star_elems = panel.find_elements(By.CSS_SELECTOR, '.business-rating-badge-view__stars')
                for star_el in star_elems:
                    label = star_el.get_attribute('aria-label')
                    if label:
                        import re
                        match = re.search(r'(\d+[.,]\d+)', label)
                        if match:
                            data['rating'] = match.group(1).replace(',', '.')
                            break
            except: pass

            if data['rating'] == "":
                for sel in rating_selectors:
                    try:
                        rating_elems = panel.find_elements(By.CSS_SELECTOR, sel)
                        if rating_elems:
                            txt = rating_elems[0].text.strip()
                            import re
                            match = re.search(r'(\d+[.,]\d+)', txt)
                            if match:
                                data['rating'] = match.group(1).replace(',', '.')
                                break
                    except: continue
            
            # 2. Hours
            hours_selectors = [
                '.business-working-status-view',
                '.business-working-status-view__text',
                '.business-card-working-status-view__text',
                '[class*="working-status"]'
            ]
            for sel in hours_selectors:
                try:
                    hours_elems = panel.find_elements(By.CSS_SELECTOR, sel)
                    if hours_elems:
                        txt = hours_elems[0].text.strip()
                        if txt:
                            data['opening_hours'] = txt
                            break
                except: continue
            
            # 3. Reviews count
            reviews_selectors = [
                '.business-header-rating-view__text',
                '.business-rating-amount-view',
                '[class*="reviews-count"]',
                '.business-rating-badge-view__rating-count',
                '[class*="rating-amount"]'
            ]
            for sel in reviews_selectors:
                try:
                    rev_elems = panel.find_elements(By.CSS_SELECTOR, sel)
                    if rev_elems:
                        # Also check aria-label for reviews
                        label = rev_elems[0].get_attribute('aria-label')
                        if label:
                            digits = ''.join(filter(str.isdigit, label))
                            if digits:
                                data['reviews_count'] = digits
                                break
                        
                        digits = ''.join(filter(str.isdigit, rev_elems[0].text))
                        if digits:
                            data['reviews_count'] = digits
                            break
                except: continue
                
        except: pass
        return data

    def extract_data_ultrafast(self, target_name: str) -> Dict[str, Any]:
        """High-velocity panel extraction with state-change detection"""
        shop_data = {
            'name': target_name,
            'phone': "",
            'website': "",
            'address': "",
            'rating': "",
            'reviews_count': "",
            'opening_hours': "",
            'category': ""
        }
        try:
            # 1. Acquire current Panel (Prioritize detail card classes)
            panel_selector = '.business-card-view, .card-view__content, .sidebar-view__panel, div.scroll__container'
            panel = None
            try:
                panel = WebDriverWait(self.driver, 3.0).until(
                    EC.visibility_of_element_located((By.CSS_SELECTOR, panel_selector))
                )
            except: 
                self.log("warning", "NAV_ERROR", f"Panel not visible for {target_name}")
                return shop_data

            # 2. STATE CHANGE DETECTION: Wait until panel title reflects target_name
            # This is critical to avoid "ratings all the same" issue
            verify_start = time.time()
            title_match = False
            while time.time() - verify_start < 1.5:
                try:
                    title_el = panel.find_element(By.CSS_SELECTOR, 'h1.orgpage-header-view__title, h1.orgpage-header-view__header, h1.business-title-view__title, h1')
                    curr_title = title_el.text.strip().lower()
                    
                    # Fuzzy match
                    if target_name.lower() in curr_title or curr_title in target_name.lower():
                        title_match = True
                        break
                except: pass
                time.sleep(0.2)
            
            if not title_match:
                self.log("warning", "HYDRATION_LAG", f"Title mismatch: Expected {target_name}")

            # 3. Streamlined extraction pass
            self.ensure_overview_tab_fast()
            time.sleep(0.5) # Wait for tab content to hydrate
            
            shop_data.update(self.extract_basic_info(panel))
            shop_data.update(self.extract_contact_info(panel))
            shop_data.update(self.extract_metadata(panel))
            shop_data['social_media'] = self.extract_social_links(panel)
            
            shop_data['scraped_at'] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            
            # Final sanity check: If rating or address is missing after deep scan, it might be extreme lag
            if shop_data.get('rating') == "" and self.speed < 5:
                time.sleep(0.3)
                shop_data.update(self.extract_metadata(panel))
                
        except Exception as e:
            self.log("warning", "EXTRACTION_FAIL", f"Failed: {str(e)[:30]}")
        return shop_data

    def close_panel_fast(self):
        try:
            try:
                body = self.driver.find_element(By.TAG_NAME, 'body')
                body.send_keys(Keys.ESCAPE)
                time.sleep(0.15 if self.speed >= 5 else 0.4)
            except: pass
            return True
        except: return True

    def scrape(self, query: str, location: str, max_results: int = 200, fields: List[str] = None) -> List[Dict[str, Any]]:
        self.log("info", "SEARCH_START", f"Searching for {query} in {location}")
        search_url = f"https://yandex.ru/maps/?text={query.replace(' ', '+')}+{location.replace(' ', '+')}"
        max_retries = 3
        search_success = False
        
        for attempt in range(max_retries):
            try:
                if attempt > 0:
                    self.log("info", "SEARCH_RETRY", f"Search attempt {attempt+1}...")
                try:
                    self.driver.get(search_url)
                except Exception as load_err:
                    # "Timed out receiving message from renderer" is a TimeoutException
                    # from Yandex's heavy JS/map. The DOM is partially loaded and usable.
                    # Stop the stalled renderer and continue to wait for results.
                    err_msg = str(load_err)
                    if "timeout" in err_msg.lower() or "renderer" in err_msg.lower():
                        self.log("warning", "PAGE_LOAD_TIMEOUT", "Page load timed out – stopping renderer and continuing...")
                        try:
                            self.driver.execute_script("window.stop();")
                        except Exception:
                            pass
                    else:
                        raise  # Re-raise non-timeout errors to outer except

                # Wait for search results container (Reactive)
                try:
                    WebDriverWait(self.driver, 15).until(
                        EC.presence_of_element_located((By.CSS_SELECTOR, '.search-list-view__list, li.search-snippet-view'))
                    )
                    # Short stabilization wait
                    time.sleep(0.5 if self.speed >= 5 else 1.2)
                except Exception:
                    pass
                search_success = True
                break
            except Exception as e:
                if attempt < max_retries - 1:
                    self.log("warning", "SEARCH_ATTEMPT_FAIL", f"Attempt {attempt+1} failed: {str(e)[:50]}")
                    time.sleep(2)
                else:
                    self.log("error", "SEARCH_ERROR", f"Search failed after {max_retries} attempts: {e}")
                    return []
        
        if not search_success:
            return []

        all_results = []
        scroll_attempts_no_new = 0
        consecutive_no_new_batches = 0
        max_consecutive_empty = 2
        
        while (max_results <= 0 or len(all_results) < max_results) and scroll_attempts_no_new < self.max_scroll_attempts and consecutive_no_new_batches < max_consecutive_empty and not self.stop_requested:
            self.wait_if_paused()
            
            # Anti-bot detection check (Simplified text check)
            try:
                body_text = self.driver.find_element(By.TAG_NAME, "body").text
                if len(body_text) < 100 or "robot" in body_text.lower():
                    self.log("error", "BLOCK_DETECTED", "Anti-bot screen detected!")
                    break
            except: pass

            # Get current visible shops
            shops = self.find_all_shop_elements_fast()
            if not shops:
                scroll_attempts_no_new += 1
                time.sleep(1)
                continue

            new_shops_in_batch = False
            for shop in shops:
                if self.stop_requested or (max_results > 0 and len(all_results) >= max_results): break
                self.wait_if_paused()
                
                try:
                    shop_id = self.get_shop_id(shop)
                    if shop_id in self.processed_ids: continue
                    
                    name_from_listing = self.get_shop_name_from_listing(shop)
                    address_from_listing = self.get_shop_address_from_listing(shop)
                    
                    # --- BRANCHING LOGIC ---
                    needs_deep_scan = False
                    
                    # Normalize fields for matching
                    normalized_fields = [f.strip().lower() for f in fields] if fields else []
                    
                    if fields:
                        # If user wants social media or hours, we MUST click
                        deep_fields = ["social media", "hours", "phone", "website", "socials"]
                        if any(df in normalized_fields for df in deep_fields):
                            needs_deep_scan = True
                    else:
                        # No fields specified means "everything", so deep scan
                        needs_deep_scan = True

                    shop_data = {}
                    
                    if not needs_deep_scan:
                        # L1 Path: Fast snippet extraction
                        shop_data = self.extract_from_listing(shop)
                        # Add metadata
                        shop_data.update({'query': query, 'location': location, 'shop_id': shop_id})
                    else:
                        # L2 Path: Deep panel extraction
                        self.log("info", "ACTION_DEEP", f"Extracting: {name_from_listing}")
                        if self.click_shop_fast(shop, name_from_listing, shop_id):
                            # Reactively wait for panel to change content (avoid previous shop data)
                            shop_data = self.extract_data_ultrafast(name_from_listing)
                            
                            if shop_data:
                                # Fallback address
                                if not shop_data.get('address') and address_from_listing:
                                    shop_data['address'] = address_from_listing
                                    
                                if not shop_data.get('address'):
                                    shop_data['address'] = ""
                                    
                                shop_data.update({'query': query, 'location': location, 'shop_id': shop_id})
                            
                            self.close_panel_fast()
                    
                    if shop_data and shop_data.get('name'):
                        # --- Apply Field Filtering (Final Pass) ---
                        if fields:
                            ui_to_internal = {
                                "name": "name", "address": "address", "phone": "phone",
                                "website": "website", "rating": "rating", "reviews": "reviews_count",
                                "hours": "opening_hours", "category": "category", "social media": "social_media",
                                "socials": "social_media"
                            }
                            # Basic metadata that ALWAYS stays
                            allowed_keys = {'query', 'location', 'shop_id', 'name', 'scraped_at', 'brand_color', 'logo_url', 'phone', 'website', 'social_media'}
                            
                            for f in normalized_fields:
                                internal = ui_to_internal.get(f, f)
                                allowed_keys.add(internal)
                            
                            # Strict Pruning
                            shop_data = {k: v for k, v in shop_data.items() if k in allowed_keys}

                        all_results.append(shop_data)
                        self.processed_ids.add(shop_id)
                        new_shops_in_batch = True
                        
                        if self.on_result:
                            try: self.on_result(shop_data)
                            except: pass
                        else:
                            self.log("success", "SHOP_EXTRACTED", f"Done: {name_from_listing}")
                    
                    if needs_deep_scan and self.speed < 5:
                        self.smart_delay('short')
                        
                except StaleElementReferenceException:
                    # If we hit stale here, we move to next scroll batch
                    break 
                except Exception as e:
                    self.log("warning", "SHOP_ERROR", f"Error: {str(e)[:30]}")
                    continue
            
            if new_shops_in_batch:
                scroll_attempts_no_new = 0
                consecutive_no_new_batches = 0
                scroll_amount = self.scroll_step * (1 + (self.speed / 10))
                self.driver.execute_script(f"window.scrollBy(0, {scroll_amount});")
                time.sleep(self.scroll_delay * (0.8 if self.speed > 3 else 1))
            else:
                scroll_attempts_no_new += 1
                consecutive_no_new_batches += 1
                if scroll_attempts_no_new <= 2:
                    self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight * 0.8);")
                    time.sleep(self.scroll_delay * 1.5)
                elif scroll_attempts_no_new == 3:
                    self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
                    time.sleep(self.scroll_delay * 2)
                
        self.log("success", "SEARCH_COMPLETE", f"Total extracted: {len(all_results)}")
        return all_results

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

    def is_brand_match(self, name: str, url: str) -> bool:
        """Heuristic check to see if domain name matches business name."""
        try:
            domain = urlparse.urlparse(url).netloc.lower().replace("www.", "")
            domain_core = domain.split('.')[0]
            
            # Clean name and domain for matching (remove all non-alphanumeric)
            clean_name = "".join(e for e in name.lower() if e.isalnum())
            clean_domain = "".join(e for e in domain_core if e.isalnum())
            
            # 1. Exact match (e.g. pizzahut -> pizza-hut.com)
            if clean_name in clean_domain or clean_domain in clean_name:
                return True
                
            # 2. Tokenized match (e.g. "Luxury Florist" -> luxury-florist.com)
            name_tokens = [t for t in name.lower().split() if len(t) > 2]
            match_count = sum(1 for t in name_tokens if t in clean_domain)
            if match_count >= 1 and len(name_tokens) > 0:
                return True
                
            return False
        except:
            return False

    def discover_website_via_google(self, name: str, address: str = None, use_tabs: bool = True) -> tuple:
        """Deep Search fallback using Google Knowledge Panel extraction. Returns (url, is_closed)"""
        try:
            # Construct a precise search query
            # We use name + address but also a second attempt if first fails
            search_query = f"{name} {address or ''}"
            encoded_query = urlparse.quote(search_query)
            url = f"https://www.google.com/search?q={encoded_query}"
            
            self.log("info", "WEBSITE_DISCOVERY", f"Searching Google for: {search_query}")
            
            # Handle tab switching
            original_window = self.driver.current_window_handle
            if use_tabs:
                self.driver.execute_script("window.open('about:blank', '_blank');")
                new_window = self.driver.window_handles[-1]
                self.driver.switch_to.window(new_window)
            
            self.driver.get(url)
            
            # Wait for results to hydrate - Google is fast but panel takes a moment
            time.sleep(random.uniform(2.5, 3.5))
            
            # Check for "Permanently Closed" status
            is_closed = False
            closed_selectors = [
                "//span[contains(text(), 'Permanently closed')]",
                "//span[contains(text(), 'Kalıcı olarak kapalı')]",
                "//div[contains(text(), 'permanently closed')]",
                ".hBA2d.Shyhc", 
                "span.hBA2d",
                "//span[contains(@class, 'hBA2d') and contains(., 'closed')]"
            ]
            
            for sel in closed_selectors:
                try:
                    el = self.driver.find_element(By.XPATH, sel) if sel.startswith("//") else self.driver.find_element(By.CSS_SELECTOR, sel)
                    if el and el.is_displayed():
                        is_closed = True
                        self.log("warning", "CLOSED_FOUND", f"Business marked as CLOSED")
                        break
                except: continue

            discovered_url = ""
            forbidden_domains = [
                'facebook.com', 'instagram.com', 'yelp.com', 'tripadvisor.com', 
                'yandex.', 'ya.ru', 'yellowpages.com', 'foursquare.com',
                'twitter.com', 'youtube.com', 'linkedin.com', 'pinterest.com',
                'google.com', 'apple.com'
            ]

            # 1. PRIORITY: Knowledge Panel Buttons (The "Thingy" on the right)
            # These are the most reliable as Google verifies them
            kp_selectors = [
                "a.n1obkb.mI8Pwc",         # Specific action button classes found in testing
                "a[data-dtype='d9_l']",    # Common Google Business Button
                "a[jsname='UWckNb']",      # Another common JS identifier
                "div.PZP5jd a",            # Knowledge panel container
                "a.ab_button",             # Classic action button class
                "a.CL9Ubb",                # Modern button class
                "//a[.//div[contains(text(), 'Website') or contains(text(), 'Web sitesi')]]",
                "//a[contains(@aria-label, 'Website') or contains(@aria-label, 'Web sitesi')]"
            ]
            
            for selector in kp_selectors:
                try:
                    element = self.driver.find_element(By.XPATH, selector) if selector.startswith("//") else self.driver.find_element(By.CSS_SELECTOR, selector)
                    if element and element.is_displayed():
                        raw_url = element.get_attribute("href")
                        final_url = self.clean_google_url(raw_url)
                        
                        if final_url:
                            # For Knowledge Panel, we are more lenient with social media
                            # because if Google lists it as the "Website", it's the primary presence.
                            discovered_url = final_url
                            self.log("success", "KP_FOUND", f"Found via Knowledge Panel: {discovered_url}")
                            break
                except: continue

            # 2. SECONDARY: Organic Results with Verification
            if not discovered_url and not is_closed:
                # Look for links associated with H3 titles (Classic Organic)
                # Google structure: <a href="..."><br><h3>...</h3></a> or similar
                try:
                    organic_containers = self.driver.find_elements(By.CSS_SELECTOR, "div.g, div.yuRUbf")
                    for container in organic_containers[:3]: # Only top 3 for "100% sure"
                        try:
                            link_el = container.find_element(By.TAG_NAME, "a")
                            organic_url = self.clean_google_url(link_el.get_attribute("href"))
                            
                            if organic_url and not any(d in organic_url.lower() for d in forbidden_domains):
                                # Verification Step: 100% certainty check
                                if self.is_brand_match(name, organic_url):
                                    discovered_url = organic_url
                                    self.log("success", "ORGANIC_MATCH", f"Verified match: {discovered_url}")
                                    break
                                else:
                                    self.log("info", "ORGANIC_SKIP", f"Skipping unverified link: {organic_url}")
                        except: continue
                except: pass

            # Cleanup: Close discovery tab and return
            if use_tabs:
                if len(self.driver.window_handles) > 1:
                    self.driver.close()
                self.driver.switch_to.window(original_window)
            
            return discovered_url, is_closed

        except Exception as e:
            self.log("warning", "DISCOVERY_FAIL", f"Failed: {str(e)[:50]}")
            # Emergency window recovery
            try:
                while len(self.driver.window_handles) > 1:
                    self.driver.switch_to.window(self.driver.window_handles[-1])
                    self.driver.close()
                self.driver.switch_to.window(self.driver.window_handles[0])
            except: pass
            return "", False

    def discover_website_via_search(self, name: str, phone: str = None, address: str = None) -> str:
        """Deep Search fallback using Phone or Name+Address"""
        try:
            query = ""
            if phone and len(phone.strip()) > 5:
                # Phone number search is the most accurate global key
                query = phone.strip()
            else:
                # Localized keywords for Turkey as discussed
                clean_name = name.split('|')[0].strip()
                query = f"{clean_name} {address or ''} websitesi".strip()
            
            self.log("info", "WEBSITE_DISCOVERY", f"Searching for: {query}")
            
            # Open new tab to preserve current map state
            self.driver.execute_script("window.open('about:blank', '_blank');")
            new_window = self.driver.window_handles[-1]
            self.driver.switch_to.window(new_window)
            
            search_url = f"https://yandex.com.tr/search/?text={query.replace(' ', '+')}"
            self.driver.get(search_url)
            
            # Wait for results to hydrate
            time.sleep(2.5)
            
            # Common directory exclusions to find the ACTUAL business site
            exclusions = [
                'yandex', 'google', 'facebook', 'instagram', 'twitter', 'linkedin', 
                'yellowpages', 'bulurum', 'firmarehberi', 'tripadvisor', 'foursquare',
                'youtube', 'vimeo', 'apple.com', 'ya.ru', 'vk.com', 'whatsapp', 'wa.me'
            ]
            
            # Common Yandex Search result selectors
            selectors = [
                'a.link.link_theme_normal', 
                'a.serp-item__title-link', 
                'a[class*="organic__url"]',
                'h2 a'
            ]
            
            discovered_url = ""
            for selector in selectors:
                links = self.driver.find_elements(By.CSS_SELECTOR, selector)
                for link in links:
                    try:
                        href = link.get_attribute('href')
                        if href and 'http' in href:
                            h_lower = href.lower()
                            # Ensure it's not a directory or social network
                            if not any(ex in h_lower for ex in exclusions):
                                # Basic domain validation: should not be too long or contains query params usually
                                if 'search?' not in h_lower and 'click' not in h_lower:
                                    discovered_url = href
                                    break
                    except: continue
                if discovered_url: break
            
            # Cleanup: Close discovery tab and return to maps
            self.driver.close()
            self.driver.switch_to.window(self.driver.window_handles[0])
            return discovered_url
        except Exception as e:
            self.log("warning", "DISCOVERY_FAIL", f"Failed: {str(e)[:30]}")
            # Emergency window recovery
            try:
                while len(self.driver.window_handles) > 1:
                    self.driver.switch_to.window(self.driver.window_handles[-1])
                    self.driver.close()
                self.driver.switch_to.window(self.driver.window_handles[0])
            except: pass
            return ""
