"""
YANDEX MAPS SCRAPER PRO - ULTIMATE EDITION
Modern Matrix-Style UI, Super Fast, Smart Stopping
"""
import tkinter as tk
from tkinter import ttk, scrolledtext, messagebox
import threading
import queue
import time
import random
import pandas as pd
import json
import os
from datetime import datetime
import hashlib
import sv_ttk
import darkdetect
import webbrowser
from tkinter import font as tkfont
from crm_manager import CRMManager
from whatsapp_integration import WhatsAppIntegrator
from google_enricher import GoogleEnricher

# Selenium imports
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.common.exceptions import (
    NoSuchElementException,
    TimeoutException,
    ElementClickInterceptedException,
    StaleElementReferenceException
)
from selenium.webdriver.common.action_chains import ActionChains
from selenium.webdriver.common.keys import Keys
from webdriver_manager.chrome import ChromeDriverManager


class FastYandexScraper:
    """Ultra-fast scraper with intelligent stopping"""
    
    def __init__(self, headless=False, speed=3, log_callback=None, status_callback=None):
        self.driver = None
        self.headless = headless
        self.speed = max(1, min(5, speed))
        self.log = log_callback or (lambda msg, typ="info": print(f"[{typ}] {msg}"))
        self.status = status_callback or (lambda msg: None)
        self.processed_ids = set()
        self.scroll_step = 800
        self.scroll_delay = 1.2
        self.max_scroll_attempts = 6
        self.stop_requested = False
        self.paused = False
        self.setup_driver()
    
    def setup_driver(self):
        """Setup Chrome driver with optimizations"""
        try:
            options = Options()
            
            if self.headless:
                options.add_argument("--headless=new")
            
            # Performance optimizations
            options.add_argument("--disable-gpu")
            options.add_argument("--no-sandbox")
            options.add_argument("--disable-dev-shm-usage")
            options.add_argument("--disable-blink-features=AutomationControlled")
            options.add_argument("--start-maximized")
            options.add_argument("--disable-extensions")
            options.add_argument("--disable-notifications")
            options.add_argument("--disable-popup-blocking")
            
            # Cache and memory optimizations
            options.add_argument("--memory-pressure-off")
            options.add_argument("--disable-background-timer-throttling")
            options.add_argument("--disable-renderer-backgrounding")
            options.add_argument("--disable-backgrounding-occluded-windows")
            
            # Use normal strategy to prevent renderer timeouts on heavy sites like Yandex
            options.page_load_strategy = 'normal'
            
            # Using neutral language for better international results
            options.add_argument("--lang=en-US")
            
            # Anti-detection
            options.add_experimental_option("excludeSwitches", ["enable-automation"])
            options.add_experimental_option("useAutomationExtension", False)
            
            # Speed optimizations
            prefs = {
                "profile.default_content_setting_values.notifications": 2,
                "profile.managed_default_content_settings.images": 2 if self.speed > 2 else 1,
                "profile.managed_default_content_settings.javascript": 1,
                "profile.managed_default_content_settings.plugins": 2,
                "profile.managed_default_content_settings.popups": 2,
                "profile.managed_default_content_settings.geolocation": 2,
                "profile.managed_default_content_settings.media_stream": 2,
            }
            options.add_experimental_option("prefs", prefs)
            
            # Random user agent
            user_agents = [
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36"
            ]
            options.add_argument(f'user-agent={random.choice(user_agents)}')
            
            # Speed-based delays (faster for higher speeds)
            self.delays = {
                1: {'min': 2.0, 'max': 3.5, 'extract': 3},
                2: {'min': 1.5, 'max': 2.5, 'extract': 2},
                3: {'min': 1.0, 'max': 2.0, 'extract': 1.5},
                4: {'min': 0.7, 'max': 1.5, 'extract': 1},
                5: {'min': 0.5, 'max': 1.0, 'extract': 0.7}
            }
            
            service = Service(ChromeDriverManager().install())
            self.driver = webdriver.Chrome(service=service, options=options)
            
            # Hide automation
            self.driver.execute_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined});")
            
            # Set timeouts - increased for stability and heavy map loads
            self.driver.set_page_load_timeout(60)
            self.driver.set_script_timeout(60)
            
            self.log("🚀 Driver initialized (Normal Mode)", "success")
            
        except Exception as e:
            self.log(f"❌ Driver setup failed: {e}", "error")
            raise
    
    def request_stop(self):
        """Request scraper to stop"""
        self.stop_requested = True
    
    def request_pause(self):
        """Request scraper to pause"""
        self.paused = True
    
    def request_resume(self):
        """Request scraper to resume"""
        self.paused = False
    
    def is_stopped(self):
        """Check if stop requested"""
        return self.stop_requested
    
    def wait_if_paused(self):
        """Wait if scraper is paused"""
        while self.paused and not self.stop_requested:
            time.sleep(0.5)
    
    def set_scroll_settings(self, step, delay, attempts):
        """Update scrolling settings"""
        self.scroll_step = int(step)
        self.scroll_delay = float(delay)
        self.max_scroll_attempts = int(attempts)
    
    def smart_delay(self, delay_type='normal'):
        """Intelligent delay based on speed setting"""
        if self.stop_requested:
            return
            
        self.wait_if_paused()
        
        if delay_type == 'extract':
            delay = self.delays[self.speed]['extract']
        elif delay_type == 'short':
            delay = max(0.3, self.delays[self.speed]['min'] * 0.5)
        else:
            delay_range = self.delays[self.speed]
            delay = random.uniform(delay_range['min'], delay_range['max'])
        
        time.sleep(delay)
    
    def search_yandex(self, query, location):
        """Navigate to search results with retry logic"""
        search_url = f"https://yandex.ru/maps/?text={query.replace(' ', '+')}+{location.replace(' ', '+')}"
        max_retries = 3
        
        for attempt in range(max_retries):
            try:
                self.log(f"🔍 Searching: '{query}' in '{location}' (Attempt {attempt+1})", "info")
                self.driver.get(search_url)
                # Faster initial load wait based on speed
                time.sleep(6 if self.speed >= 4 else 8)
                return True
            except Exception as e:
                if attempt < max_retries - 1:
                    self.log(f"⚠️ Search attempt {attempt+1} failed: {str(e)[:50]}... Retrying", "warning")
                    time.sleep(2)
                else:
                    self.log(f"❌ Search failed after {max_retries} attempts: {e}", "error")
                    return False
    
    def get_shop_id(self, shop_element):
        """Generate unique ID for a shop element"""
        try:
            # Try to get existing ID
            shop_id = shop_element.get_attribute('data-id') or \
                     shop_element.get_attribute('data-log-id') or \
                     shop_element.get_attribute('data-object')
            
            if shop_id:
                return shop_id
            
            # Generate ID from text content
            try:
                title = shop_element.find_element(
                    By.CSS_SELECTOR, '.search-business-snippet-view__title'
                ).text.strip()
                address = shop_element.find_element(
                    By.CSS_SELECTOR, '.search-business-snippet-view__address'
                ).text.strip()
                unique_string = f"{title}|{address}"
                return hashlib.md5(unique_string.encode()).hexdigest()[:20]
            except:
                # Fallback: use outerHTML hash
                html = shop_element.get_attribute('outerHTML')[:200]
                return hashlib.md5(html.encode()).hexdigest()[:20]
                
        except Exception as e:
            # Last resort: timestamp
            return f"shop_{int(time.time() * 1000)}"
    
    def get_shop_name_from_listing(self, shop_element):
        """Get shop name from listing (before clicking)"""
        try:
            title = shop_element.find_element(
                By.CSS_SELECTOR, '.search-business-snippet-view__title'
            ).text.strip()
            return title
        except:
            try:
                # Alternative selector
                title = shop_element.find_element(
                    By.CSS_SELECTOR, '.search-snippet-view__title'
                ).text.strip()
                return title
            except:
                return "Unknown Shop"
    
    def find_all_shop_elements_fast(self):
        """Fast find all loaded shop elements"""
        try:
            # Quick wait
            time.sleep(1)
            shop_elements = self.driver.find_elements(By.CSS_SELECTOR, 'li.search-snippet-view')
            
            # Quick filter
            loaded_shops = []
            for element in shop_elements:
                try:
                    # Quick check if it's a placeholder
                    if "placeholder" not in element.get_attribute("class"):
                        loaded_shops.append(element)
                except StaleElementReferenceException:
                    continue
            
            return loaded_shops
        except Exception as e:
            return []
    
    def click_shop_fast(self, shop_element, shop_name):
        """Fast click shop and open details"""
        try:
            # Quick scroll into view
            self.driver.execute_script(
                "arguments[0].scrollIntoView({behavior: 'instant', block: 'center'});", 
                shop_element
            )
            
            # Quick click
            try:
                shop_element.click()
            except:
                self.driver.execute_script("arguments[0].click();", shop_element)
            
            self.smart_delay('short')
            return True
            
        except Exception as e:
            self.log(f"⚠️ Click failed for {shop_name[:30]}...: {str(e)[:50]}", "warning")
            return False
    
    def ensure_overview_tab_fast(self):
        """Fast method to ensure Overview tab is active"""
        try:
            # Quick check for already selected overview
            try:
                selected_tab = self.driver.find_element(By.CSS_SELECTOR, '[role="tab"][aria-selected="true"]')
                if "overview" in selected_tab.get_attribute("class").lower() or "обзор" in selected_tab.text.lower():
                    return True
            except:
                pass
            
            # Try to click overview quickly
            overview_selectors = [
                '.tabs-select-view__title._name_overview',
                '[aria-label*="Overview"]',
                '[aria-label*="Обзор"]',
                'a[href*="/org/"]',
                '[role="tab"]:first-child'
            ]
            
            for selector in overview_selectors:
                try:
                    tab = WebDriverWait(self.driver, 2).until(
                        EC.element_to_be_clickable((By.CSS_SELECTOR, selector))
                    )
                    tab.click()
                    self.smart_delay('short')
                    return True
                except:
                    continue
            
            return True  # Continue even if overview not found
            
        except Exception as e:
            return True  # Continue anyway
    
    def extract_data_ultrafast(self, shop_name_from_listing):
        """Ultra-fast data extraction"""
        shop_data = {'name': shop_name_from_listing}  # Always include the shop name
        
        try:
            # Parallel extraction attempts
            extraction_attempts = [
                self.extract_basic_info,
                self.extract_contact_info,
                self.extract_metadata
            ]
            
            for extractor in extraction_attempts:
                if self.stop_requested:
                    break
                extracted = extractor()
                shop_data.update(extracted)
            
            shop_data['scraped_at'] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            
            return shop_data
            
        except Exception as e:
            return shop_data  # Return at least the shop name
    
    def extract_basic_info(self):
        """Extract basic shop info"""
        data = {}
        try:
            # Name (already have from listing, but try to get better one)
            name_selectors = ['h1.orgpage-header-view__header', 'h1.business-title-view__title', 'h1']
            for selector in name_selectors:
                try:
                    element = self.driver.find_element(By.CSS_SELECTOR, selector)
                    text = element.text.strip()
                    if text and len(text) > 2:
                        data['name'] = text
                        break
                except:
                    continue
            
            # Address
            address_selectors = ['.business-contacts-view__address', '[itemprop="address"]']
            for selector in address_selectors:
                try:
                    element = self.driver.find_element(By.CSS_SELECTOR, selector)
                    data['address'] = element.text.strip()
                    break
                except:
                    continue
            
            # Category
            category_selectors = ['.business-header-category-view__category', '[class*="category"]']
            for selector in category_selectors:
                try:
                    element = self.driver.find_element(By.CSS_SELECTOR, selector)
                    data['category'] = element.text.strip()
                    break
                except:
                    continue
                    
        except:
            pass
        
        return data
    
    def extract_contact_info(self):
        """Extract contact information"""
        data = {}
        try:
            # Phone
            phones = []
            try:
                phone_elements = self.driver.find_elements(By.CSS_SELECTOR, '.card-phones-view__number, [itemprop="telephone"]')
                for elem in phone_elements:
                    text = elem.text.strip()
                    clean_text = text.replace('Show phone', '').replace('Show', '').replace('Показать телефон', '').strip()
                    if clean_text and any(c.isdigit() for c in clean_text):
                        if clean_text not in phones:
                            phones.append(clean_text)
            except:
                pass
            
            if phones:
                data['phone'] = ' | '.join(phones[:2])
            
            # Website
            try:
                website_elem = self.driver.find_element(By.CSS_SELECTOR, '.business-urls-view__link, [itemprop="url"]')
                href = website_elem.get_attribute('href')
                if href and ('http://' in href or 'https://' in href):
                    data['website'] = href
            except:
                pass
                
        except:
            pass
        
        return data
    
    def extract_metadata(self):
        """Extract metadata"""
        data = {}
        try:
            # Rating
            try:
                rating_elem = self.driver.find_element(By.CSS_SELECTOR, '.business-rating-badge-view__rating-text')
                data['rating'] = rating_elem.text.strip()
            except:
                pass
            
            # Hours
            try:
                hours_elem = self.driver.find_element(By.CSS_SELECTOR, '.business-card-working-status-view__text')
                data['opening_hours'] = hours_elem.text.strip()
            except:
                pass
            
            # Reviews
            try:
                reviews_elem = self.driver.find_element(By.CSS_SELECTOR, '.business-rating-amount-view')
                data['reviews'] = reviews_elem.text.strip()
            except:
                pass
                
        except:
            pass
        
        return data
    
    def close_panel_fast(self):
        """Fast panel closing"""
        try:
            # Try Escape key first (fastest)
            try:
                body = self.driver.find_element(By.TAG_NAME, 'body')
                body.send_keys(Keys.ESCAPE)
                time.sleep(0.3)
                return True
            except:
                pass
            
            # Try clicking on map coordinates
            try:
                self.driver.execute_script("document.elementFromPoint(100, 100).click();")
                time.sleep(0.3)
                return True
            except:
                pass
            
            return True  # Return True anyway
            
        except:
            return True
    
    def smart_scroll_for_new_shops(self, previous_ids, current_shops):
        """Smart scrolling that stops when no new shops found"""
        new_shops_found = False
        
        # Check if any new shops
        for shop in current_shops:
            try:
                shop_id = self.get_shop_id(shop)
                if shop_id not in previous_ids:
                    new_shops_found = True
                    break
            except:
                continue
        
        return new_shops_found
    
    def scrape_search(self, query, location, max_shops=200):
        """Ultra-fast smart scrolling with intelligent stopping"""
        if self.stop_requested:
            return []
            
        self.status(f"Searching: {query} in {location}")
        self.processed_ids.clear()
        
        if not self.search_yandex(query, location):
            return []
        
        all_results = []
        scroll_attempts_no_new = 0
        consecutive_no_new_batches = 0
        max_consecutive_empty = 2  # Stop after 2 batches with no new data
        
        self.log(f"🚀 Starting ultra-fast scrape for '{query}' in '{location}'", "info")
        
        while (len(all_results) < max_shops and 
               scroll_attempts_no_new < self.max_scroll_attempts and
               consecutive_no_new_batches < max_consecutive_empty and
               not self.stop_requested):
            
            self.wait_if_paused()
            
            # Find current shops
            current_shops = self.find_all_shop_elements_fast()
            if not current_shops:
                scroll_attempts_no_new += 1
                time.sleep(1)
                continue
            
            # Check for new shops
            previous_count = len(self.processed_ids)
            new_shops_in_batch = False
            
            # Process current batch
            for shop in current_shops:
                if self.stop_requested or len(all_results) >= max_shops:
                    break
                    
                self.wait_if_paused()
                
                try:
                    shop_id = self.get_shop_id(shop)
                    
                    # Skip if already processed
                    if shop_id in self.processed_ids:
                        continue
                    
                    # Get shop name from listing BEFORE clicking
                    shop_name_from_listing = self.get_shop_name_from_listing(shop)
                    
                    # Click and process
                    if self.click_shop_fast(shop, shop_name_from_listing):
                        # Ensure overview tab
                        self.ensure_overview_tab_fast()
                        
                        # Extract data (always includes shop name from listing)
                        shop_data = self.extract_data_ultrafast(shop_name_from_listing)
                        
                        if shop_data:
                            # Add metadata
                            shop_data.update({
                                'query': query,
                                'location': location,
                                'shop_index': len(all_results) + 1,
                                'shop_id': shop_id,
                                'source': 'ultrafast_scrape'
                            })
                            
                            all_results.append(shop_data)
                            self.processed_ids.add(shop_id)
                            new_shops_in_batch = True
                            
                            # Quick log
                            name = shop_data.get('name', 'Unknown')[:25]
                            self.log(f"✓ {len(all_results)}. {name}", "success")
                        
                        # Close panel fast
                        self.close_panel_fast()
                        
                        # Quick delay
                        self.smart_delay()
                    
                except Exception as e:
                    self.log(f"⚠️ Shop error: {str(e)[:40]}", "warning")
                    self.close_panel_fast()
                    continue
            
            # Update scroll logic based on results
            if new_shops_in_batch:
                scroll_attempts_no_new = 0
                consecutive_no_new_batches = 0
                
                # Dynamic scroll step based on speed
                scroll_amount = self.scroll_step * (1 + (self.speed / 10))
                self.driver.execute_script(f"window.scrollBy(0, {scroll_amount});")
                time.sleep(self.scroll_delay * (0.8 if self.speed > 3 else 1))
            else:
                scroll_attempts_no_new += 1
                consecutive_no_new_batches += 1
                
                if scroll_attempts_no_new <= 2:
                    # Try bigger scroll
                    self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight * 0.8);")
                    time.sleep(self.scroll_delay * 1.5)
                elif scroll_attempts_no_new == 3:
                    # Final attempt
                    self.log("🔄 Final scroll attempt...", "info")
                    self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
                    time.sleep(self.scroll_delay * 2)
                else:
                    # No new shops found
                    self.log(f"⏹️ No new shops found after {scroll_attempts_no_new} attempts", "info")
        
        # Stop conditions
        if scroll_attempts_no_new >= self.max_scroll_attempts:
            self.log("🏁 Stopped: Maximum scroll attempts reached", "success")
        elif consecutive_no_new_batches >= max_consecutive_empty:
            self.log("🏁 Stopped: Multiple batches with no new data", "success")
        elif self.stop_requested:
            self.log("⏹️ Stopped by user", "warning")
        
        self.log(f"✅ Completed: {len(all_results)} shops for '{query}' in '{location}'", "success")
        return all_results
    
    def close(self):
        """Close browser"""
        if self.driver:
            try:
                self.driver.quit()
            except:
                pass


class MatrixUI:
    """Modern Matrix-style UI with floating effects"""
    
    def __init__(self, root):
        self.root = root
        self.root.title("NeoScraper v3.0 - Matrix Edition")
        self.root.geometry("1200x900")
        
        # Matrix colors
        self.matrix_green = "#00ff41"
        self.matrix_dark = "#0a0a0a"
        self.matrix_light = "#1a1a1a"
        self.matrix_blue = "#0088ff"
        self.matrix_purple = "#9d00ff"
        
        # Configure styles
        self.setup_styles()
        
        # Create main container with matrix background
        self.main_container = tk.Frame(root, bg=self.matrix_dark)
        self.main_container.pack(fill=tk.BOTH, expand=True)
        
        # Add matrix rain effect in background
        self.canvas = tk.Canvas(self.main_container, bg=self.matrix_dark, highlightthickness=0)
        self.canvas.pack(fill=tk.BOTH, expand=True)
        
        # Create floating UI elements container
        self.ui_container = tk.Frame(self.canvas, bg='', bd=0)
        self.ui_window = self.canvas.create_window(0, 0, window=self.ui_container, anchor="nw", width=1200, height=900)
        
        # Setup UI
        self.setup_ui()
        
        # Start matrix rain animation
        self.setup_matrix_rain()
        
        # Update canvas size
        self.canvas.bind("<Configure>", self.on_canvas_resize)
    
    def setup_styles(self):
        """Setup custom matrix styles"""
        style = ttk.Style()
        
        # Configure colors
        self.root.configure(bg=self.matrix_dark)
        
        # Custom font
        self.matrix_font = ("Consolas", 10)
        self.title_font = ("Arial Black", 20)
        self.digital_font = ("Digital-7", 14)
        
    def setup_matrix_rain(self):
        """Create matrix code rain effect"""
        self.rain_chars = "01"
        self.rain_drops = []
        
        for _ in range(50):  # Number of raindrops
            x = random.randint(0, 1200)
            y = random.randint(-500, 0)
            length = random.randint(5, 30)
            speed = random.uniform(2, 8)
            brightness = random.randint(100, 255)
            color = f"#{brightness:02x}{255:02x}{brightness:02x}"
            
            drop = {
                'x': x,
                'y': y,
                'length': length,
                'speed': speed,
                'color': color,
                'chars': [random.choice(self.rain_chars) for _ in range(length)]
            }
            self.rain_drops.append(drop)
        
        self.animate_rain()
    
    def animate_rain(self):
        """Animate matrix rain"""
        self.canvas.delete("rain")
        
        for drop in self.rain_drops:
            # Move drop
            drop['y'] += drop['speed']
            
            # Reset if off screen
            if drop['y'] > 900:
                drop['y'] = random.randint(-500, 0)
                drop['x'] = random.randint(0, 1200)
            
            # Draw characters
            for i, char in enumerate(drop['chars']):
                y_pos = drop['y'] - (i * 15)
                if 0 < y_pos < 900:
                    # Calculate brightness gradient
                    brightness = int(255 * (i / drop['length']))
                    char_color = f"#{brightness:02x}{255:02x}{brightness:02x}"
                    
                    self.canvas.create_text(
                        drop['x'], y_pos,
                        text=char,
                        fill=char_color,
                        font=("Consolas", 12),
                        tags="rain"
                    )
        
        # Schedule next frame
        self.root.after(50, self.animate_rain)
    
    def on_canvas_resize(self, event):
        """Handle canvas resize"""
        self.canvas.itemconfig(self.ui_window, width=event.width, height=event.height)
    
    def setup_ui(self):
        """Setup the Matrix-style UI"""
        # Header with glow effect
        header_frame = tk.Frame(self.ui_container, bg=self.matrix_dark, height=80)
        header_frame.pack(fill=tk.X, pady=(20, 30))
        header_frame.pack_propagate(False)
        
        # Title with glow
        title_label = tk.Label(
            header_frame,
            text="POLAT ALEMDAR TOOL",
            font=("Arial Black", 28, "bold"),
            fg=self.matrix_green,
            bg=self.matrix_dark
        )
        title_label.pack(pady=10)
        
        # Subtitle
        subtitle_label = tk.Label(
            header_frame,
            text="YANDEX MAPS DATA EXTRACTION MATRIX",
            font=("Consolas", 12),
            fg=self.matrix_blue,
            bg=self.matrix_dark
        )
        subtitle_label.pack()
        
        # Main notebook with glow
        self.notebook = ttk.Notebook(self.ui_container)
        self.notebook.pack(fill=tk.BOTH, expand=True, padx=20, pady=(0, 20))
        
        # Style notebook
        style = ttk.Style()
        style.configure("TNotebook", background=self.matrix_dark, borderwidth=0)
        style.configure("TNotebook.Tab", 
                       background=self.matrix_light,
                       foreground=self.matrix_green,
                       padding=[20, 10],
                       font=("Consolas", 11, "bold"))
        style.map("TNotebook.Tab",
                 background=[("selected", self.matrix_green)],
                 foreground=[("selected", self.matrix_dark)])
        
        # Create tabs
        self.setup_search_tab()
        self.setup_results_tab()
        self.setup_playground_tab()
        self.setup_whatsapp_tab()
        self.setup_crm_tab()
        self.setup_settings_tab()
        
        # Control panel
        self.setup_control_panel()
        
        # Status bar
        self.setup_status_bar()
    
    def setup_search_tab(self):
        """Setup search tab with matrix style"""
        search_frame = tk.Frame(self.notebook, bg=self.matrix_dark)
        self.notebook.add(search_frame, text="🔍 SEARCH MATRIX")
        
        # Instructions with glow
        instructions = tk.Label(
            search_frame,
            text="ENTER KEYWORD-LOCATION PAIRS (SYNCHRONIZED MATRIX)",
            font=("Consolas", 11, "bold"),
            fg=self.matrix_blue,
            bg=self.matrix_dark,
            justify=tk.LEFT
        )
        instructions.pack(anchor=tk.W, padx=30, pady=(20, 15))
        
        # Dual pane container
        dual_frame = tk.Frame(search_frame, bg=self.matrix_dark)
        dual_frame.pack(fill=tk.BOTH, expand=True, padx=30, pady=(0, 20))
        
        # Left pane - Keywords
        left_pane = tk.Frame(dual_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
        left_pane.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, padx=(0, 10))
        
        tk.Label(
            left_pane,
            text="KEYWORDS MATRIX",
            font=("Consolas", 10, "bold"),
            fg=self.matrix_green,
            bg=self.matrix_light,
            padx=15,
            pady=10
        ).pack(anchor=tk.W)
        
        # Keywords text area with matrix style
        keywords_frame = tk.Frame(left_pane, bg=self.matrix_light)
        keywords_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=(0, 15))
        
        self.keywords_text = scrolledtext.ScrolledText(
            keywords_frame,
            height=12,
            font=("Consolas", 10),
            wrap=tk.WORD,
            bg="#111111",
            fg=self.matrix_green,
            insertbackground=self.matrix_green,
            selectbackground=self.matrix_blue,
            relief=tk.FLAT,
            borderwidth=1
        )
        self.keywords_text.pack(fill=tk.BOTH, expand=True)
        
        # Right pane - Locations
        right_pane = tk.Frame(dual_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
        right_pane.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True, padx=(10, 0))
        
        tk.Label(
            right_pane,
            text="LOCATIONS MATRIX",
            font=("Consolas", 10, "bold"),
            fg=self.matrix_green,
            bg=self.matrix_light,
            padx=15,
            pady=10
        ).pack(anchor=tk.W)
        
        # Locations text area
        locations_frame = tk.Frame(right_pane, bg=self.matrix_light)
        locations_frame.pack(fill=tk.BOTH, expand=True, padx=15, pady=(0, 15))
        
        self.locations_text = scrolledtext.ScrolledText(
            locations_frame,
            height=12,
            font=("Consolas", 10),
            wrap=tk.WORD,
            bg="#111111",
            fg=self.matrix_green,
            insertbackground=self.matrix_green,
            selectbackground=self.matrix_blue,
            relief=tk.FLAT,
            borderwidth=1
        )
        self.locations_text.pack(fill=tk.BOTH, expand=True)
        
        # Add default data with matrix style
        default_keywords = """CAFE
RESTAURANT
SHOP
PHARMACY
COFFEE
BAR
PIZZA
SUSHI
FASTFOOD"""
        
        default_locations = """MOSCOW
ST PETERSBURG
NOVOSIBIRSK
EKATERINBURG
KAZAN
NIZHNY NOVGOROD
CHELYABINSK
SAMARA
OMSK
ROSTOV"""
        
        self.keywords_text.insert('1.0', default_keywords)
        self.locations_text.insert('1.0', default_locations)
    
    def setup_results_tab(self):
        """Setup results tab with matrix style"""
        results_frame = tk.Frame(self.notebook, bg=self.matrix_dark)
        self.notebook.add(results_frame, text="📊 DATA STREAM")
        
        # Stats panel
        stats_frame = tk.Frame(results_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
        stats_frame.pack(fill=tk.X, padx=30, pady=(20, 15))
        
        stats_inner = tk.Frame(stats_frame, bg=self.matrix_light)
        stats_inner.pack(padx=15, pady=10)
        
        # Stats labels with digital style
        self.total_shops_label = tk.Label(
            stats_inner,
            text="TOTAL ENTRIES: 0",
            font=("Consolas", 12, "bold"),
            fg=self.matrix_green,
            bg=self.matrix_light
        )
        self.total_shops_label.pack(side=tk.LEFT, padx=20)
        
        self.current_search_label = tk.Label(
            stats_inner,
            text="ACTIVE: NONE",
            font=("Consolas", 10),
            fg=self.matrix_blue,
            bg=self.matrix_light
        )
        self.current_search_label.pack(side=tk.LEFT, padx=20)
        
        self.scroll_status_label = tk.Label(
            stats_inner,
            text="STATUS: IDLE",
            font=("Consolas", 10),
            fg=self.matrix_purple,
            bg=self.matrix_light
        )
        self.scroll_status_label.pack(side=tk.LEFT, padx=20)
        
        # Console output
        console_frame = tk.Frame(results_frame, bg=self.matrix_dark)
        console_frame.pack(fill=tk.BOTH, expand=True, padx=30, pady=(0, 15))
        
        tk.Label(
            console_frame,
            text="REAL-TIME DATA STREAM",
            font=("Consolas", 10, "bold"),
            fg=self.matrix_blue,
            bg=self.matrix_dark
        ).pack(anchor=tk.W, pady=(0, 5))
        
        self.console_text = scrolledtext.ScrolledText(
            console_frame,
            height=20,
            font=("Consolas", 9),
            wrap=tk.WORD,
            bg="#000000",
            fg=self.matrix_green,
            insertbackground=self.matrix_green,
            selectbackground=self.matrix_blue,
            relief=tk.FLAT,
            borderwidth=2
        )
        self.console_text.pack(fill=tk.BOTH, expand=True)
        
        # Control buttons
        btn_frame = tk.Frame(results_frame, bg=self.matrix_dark)
        btn_frame.pack(fill=tk.X, padx=30, pady=(0, 20))
        
        buttons = [
            ("💾 EXPORT CSV", self.export_csv, self.matrix_green),
            ("📁 EXPORT JSON", self.export_json, self.matrix_blue),
            ("📋 COPY STREAM", self.copy_console, self.matrix_purple),
            ("🗑️ CLEAR MATRIX", self.clear_results, "#ff4444")
        ]
        
        for text, command, color in buttons:
            btn = tk.Button(
                btn_frame,
                text=text,
                command=command,
                font=("Consolas", 9, "bold"),
                bg="#222222",
                fg=color,
                activebackground=color,
                activeforeground="#000000",
                relief=tk.RAISED,
                bd=2,
                padx=15,
                pady=8
            )
            btn.pack(side=tk.LEFT, padx=5)
    
    def setup_playground_tab(self):
        """Setup playground tab (Implemented by subclass)"""
        pass

    def setup_whatsapp_tab(self):
        """Setup whatsapp tab (Implemented by subclass)"""
        pass

    def setup_crm_tab(self):
        """Setup CRM tab (Implemented by subclass)"""
        pass

    def setup_settings_tab(self):
        """Setup settings tab"""
        settings_frame = tk.Frame(self.notebook, bg=self.matrix_dark)
        self.notebook.add(settings_frame, text="⚙️ SYSTEM CONFIG")
        
        # Create scrolling canvas
        canvas = tk.Canvas(settings_frame, bg=self.matrix_dark, highlightthickness=0)
        scrollbar = tk.Scrollbar(settings_frame, orient="vertical", command=canvas.yview, 
                                bg=self.matrix_light, troughcolor=self.matrix_dark)
        scrollable_frame = tk.Frame(canvas, bg=self.matrix_dark)
        
        scrollable_frame.bind(
            "<Configure>",
            lambda e: canvas.configure(scrollregion=canvas.bbox("all"))
        )
        
        canvas.create_window((0, 0), window=scrollable_frame, anchor="nw")
        canvas.configure(yscrollcommand=scrollbar.set)
        
        canvas.pack(side="left", fill="both", expand=True, padx=(30, 0), pady=20)
        scrollbar.pack(side="right", fill="y", padx=(0, 30), pady=20)
        
        # Settings sections
        sections = [
            ("PERFORMANCE MATRIX", [
                ("Scraping Speed (1-5):", "scale", 3, 1, 5),
                ("Max Shops per Search:", "entry", "200"),
                ("Headless Mode:", "check", False)
            ]),
            ("SCROLL CONFIGURATION", [
                ("Max Scroll Attempts:", "entry", "8"),
                ("Scroll Step (px):", "entry", "700"),
                ("Scroll Delay (s):", "entry", "1.2")
            ]),
            ("OUTPUT MATRIX", [
                ("Output Filename:", "entry", "yandex_data"),
                ("Auto-save:", "check", True),
                ("Output Folder:", "folder", os.getcwd())
            ])
        ]
        
        for section_title, settings in sections:
            section_frame = tk.Frame(scrollable_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
            section_frame.pack(fill=tk.X, pady=(0, 20))
            
            # Section title
            tk.Label(
                section_frame,
                text=section_title,
                font=("Consolas", 11, "bold"),
                fg=self.matrix_green,
                bg=self.matrix_light,
                padx=15,
                pady=10
            ).pack(anchor=tk.W)
            
            # Settings
            inner_frame = tk.Frame(section_frame, bg=self.matrix_light)
            inner_frame.pack(fill=tk.X, padx=15, pady=(0, 15))
            
            for i, (label, stype, default, *extra) in enumerate(settings):
                row = tk.Frame(inner_frame, bg=self.matrix_light)
                row.pack(fill=tk.X, pady=5)
                
                tk.Label(
                    row,
                    text=label,
                    font=("Consolas", 9),
                    fg=self.matrix_blue,
                    bg=self.matrix_light,
                    width=25,
                    anchor=tk.W
                ).pack(side=tk.LEFT)
                
                if stype == "entry":
                    var = tk.StringVar(value=default)
                    entry = tk.Entry(
                        row,
                        textvariable=var,
                        font=("Consolas", 9),
                        bg="#111111",
                        fg=self.matrix_green,
                        insertbackground=self.matrix_green,
                        relief=tk.FLAT,
                        width=15
                    )
                    entry.pack(side=tk.LEFT, padx=(0, 20))
                    setattr(self, f"{label.lower().replace(' ', '_').replace(':', '').replace('-', '_')}_var", var)
                
                elif stype == "scale":
                    var = tk.IntVar(value=default)
                    scale = tk.Scale(
                        row,
                        from_=extra[0],
                        to=extra[1],
                        variable=var,
                        orient=tk.HORIZONTAL,
                        length=200,
                        bg=self.matrix_light,
                        fg=self.matrix_green,
                        highlightbackground=self.matrix_light,
                        troughcolor="#222222"
                    )
                    scale.pack(side=tk.LEFT, padx=(0, 20))
                    setattr(self, f"{label.lower().replace(' ', '_').replace(':', '').replace('-', '_')}_var", var)
                
                elif stype == "check":
                    var = tk.BooleanVar(value=default)
                    check = tk.Checkbutton(
                        row,
                        variable=var,
                        bg=self.matrix_light,
                        activebackground=self.matrix_light,
                        selectcolor=self.matrix_dark
                    )
                    check.pack(side=tk.LEFT)
                    setattr(self, f"{label.lower().replace(' ', '_').replace(':', '').replace('-', '_')}_var", var)
                
                elif stype == "folder":
                    var = tk.StringVar(value=default)
                    folder_frame = tk.Frame(row, bg=self.matrix_light)
                    folder_frame.pack(side=tk.LEFT, fill=tk.X, expand=True)
                    
                    entry = tk.Entry(
                        folder_frame,
                        textvariable=var,
                        font=("Consolas", 9),
                        bg="#111111",
                        fg=self.matrix_green,
                        insertbackground=self.matrix_green,
                        relief=tk.FLAT
                    )
                    entry.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=(0, 5))
                    
                    btn = tk.Button(
                        folder_frame,
                        text="📁",
                        command=self.browse_folder,
                        font=("Consolas", 9),
                        bg="#222222",
                        fg=self.matrix_blue,
                        relief=tk.RAISED,
                        bd=2,
                        width=3
                    )
                    btn.pack(side=tk.RIGHT)
                    setattr(self, f"{label.lower().replace(' ', '_').replace(':', '').replace('-', '_')}_var", var)
    
    def setup_control_panel(self):
        """Setup control panel with floating effect"""
        control_frame = tk.Frame(self.ui_container, bg='')
        control_frame.pack(fill=tk.X, padx=30, pady=(0, 20))
        
        # Control buttons with glow
        controls = [
            ("▶️ INITIATE SCRAPE", self.start_scraping, self.matrix_green, True),
            ("⏸️ PAUSE MATRIX", self.pause_scraping, self.matrix_blue, False),
            ("⏹️ TERMINATE", self.stop_scraping, "#ff4444", False),
            ("🌓 MATRIX THEME", self.toggle_theme, self.matrix_purple, True),
            ("❓ SYSTEM INFO", self.show_help, "#ffaa00", True)
        ]
        
        for text, command, color, enabled in controls:
            btn = tk.Button(
                control_frame,
                text=text,
                command=command,
                font=("Consolas", 10, "bold"),
                bg="#222222",
                fg=color,
                activebackground=color,
                activeforeground="#000000",
                relief=tk.RAISED,
                bd=3,
                padx=20,
                pady=12,
                state=tk.NORMAL if enabled else tk.DISABLED
            )
            btn.pack(side=tk.LEFT, padx=5)
            
            # Store button references
            if "INITIATE" in text:
                self.start_btn = btn
            elif "PAUSE" in text:
                self.pause_btn = btn
            elif "TERMINATE" in text:
                self.stop_btn = btn
    
    def setup_status_bar(self):
        """Setup floating status bar"""
        status_frame = tk.Frame(self.ui_container, bg='')
        status_frame.pack(fill=tk.X, padx=30, pady=(0, 30))
        
        # Status indicator with pulse animation
        self.status_indicator = tk.Label(
            status_frame,
            text="● SYSTEM READY",
            font=("Consolas", 10, "bold"),
            fg=self.matrix_green,
            bg=self.matrix_dark
        )
        self.status_indicator.pack(side=tk.RIGHT)
        
        # Status text
        self.status_bar = tk.Label(
            status_frame,
            text="MATRIX INITIALIZED - AWAITING COMMANDS",
            font=("Consolas", 9),
            fg=self.matrix_blue,
            bg=self.matrix_dark,
            anchor=tk.W
        )
        self.status_bar.pack(side=tk.LEFT, fill=tk.X, expand=True)
        
        # Start status pulse animation
        self.pulse_status()
    
    def pulse_status(self):
        """Animate status indicator pulse"""
        current_color = self.status_indicator.cget("fg")
        
        if current_color == self.matrix_green:
            new_color = "#00cc00"  # Darker green
        else:
            new_color = self.matrix_green
        
        self.status_indicator.config(fg=new_color)
        self.root.after(1000, self.pulse_status)
    
    def browse_folder(self):
        """Browse for output folder"""
        from tkinter import filedialog
        folder = filedialog.askdirectory(title="SELECT OUTPUT FOLDER")
        if folder:
            self.output_folder_var.set(folder)
    
    # Placeholder methods - these will be implemented by YandexScraperUI
    def log_message(self, message, msg_type="info"):
        pass
    
    def start_scraping(self):
        pass
    
    def pause_scraping(self):
        pass
    
    def stop_scraping(self):
        pass
    
    def toggle_theme(self):
        pass
    
    def show_help(self):
        pass
    
    def export_csv(self):
        pass
    
    def export_json(self):
        pass
    
    def copy_console(self):
        pass
    
    def clear_results(self):
        pass


class YandexScraperUI(MatrixUI):
    def __init__(self):
        self.root = tk.Tk()
        super().__init__(self.root)
        
        # Data storage
        self.all_data = []
        self.is_running = False
        self.is_paused = False
        self.scraper = None
        self.message_queue = queue.Queue()
        
        # Thread control
        self.scraping_thread = None
        self.stop_event = threading.Event()
        
        # Lists and Filters
        self.blacklist = []
        self.crm = CRMManager()
        self.wa = WhatsAppIntegrator(log_callback=self.log_message)
        
        # Start message checking
        self.check_queue()
        
        # Center window
        self.center_window()
    
    def center_window(self):
        """Center the window on screen"""
        self.root.update_idletasks()
        width = self.root.winfo_width()
        height = self.root.winfo_height()
        x = (self.root.winfo_screenwidth() // 2) - (width // 2)
        y = (self.root.winfo_screenheight() // 2) - (height // 2)
        self.root.geometry(f'{width}x{height}+{x}+{y}')
    
    def log_message(self, message, msg_type="info"):
        """Add message to console with color coding"""
        colors = {
            "info": self.matrix_blue,
            "success": self.matrix_green,
            "warning": "#ffaa00",
            "error": "#ff4444"
        }
        
        timestamp = datetime.now().strftime("%H:%M:%S")
        formatted_msg = f"[{timestamp}] {message}\n"
        
        # Queue for thread-safe UI update
        self.message_queue.put((formatted_msg, colors.get(msg_type, self.matrix_blue)))
    
    def check_queue(self):
        """Check for messages in queue and update UI"""
        try:
            while True:
                message, color = self.message_queue.get_nowait()
                self.console_text.insert(tk.END, message)
                # Apply color to the last line
                start_index = self.console_text.index("end-2c linestart")
                end_index = self.console_text.index("end-1c")
                self.console_text.tag_add("colored", start_index, end_index)
                self.console_text.tag_config("colored", foreground=color)
                self.console_text.see(tk.END)
        except queue.Empty:
            pass
        finally:
            self.root.after(100, self.check_queue)
    
    def update_status(self, message, status_type="info"):
        """Update status bar and indicator"""
        colors = {
            "info": self.matrix_blue,
            "success": self.matrix_green,
            "warning": "#ffaa00",
            "error": "#ff4444",
            "active": "#00ffff"
        }
        
        self.status_bar.config(text=message)
        
        if status_type == "active":
            self.status_indicator.config(text="● SYSTEM ACTIVE", foreground=colors["active"])
        elif status_type == "success":
            self.status_indicator.config(text="● SYSTEM READY", foreground=colors["success"])
        else:
            self.status_indicator.config(text="● SYSTEM READY", foreground=colors["info"])
    
    def update_stats(self, total_shops, current_search):
        """Update statistics display"""
        self.total_shops_label.config(text=f"TOTAL ENTRIES: {total_shops}")
        self.current_search_label.config(text=f"ACTIVE: {current_search[:20]}" if current_search else "ACTIVE: NONE")
    
    def start_scraping(self):
        """Start the scraping process"""
        if self.is_running:
            return
        
        # Get keyword-location pairs
        keywords = [k.strip() for k in self.keywords_text.get('1.0', tk.END).strip().split('\n') if k.strip()]
        locations = [l.strip() for l in self.locations_text.get('1.0', tk.END).strip().split('\n') if l.strip()]
        
        if not keywords or not locations:
            self.log_message("ERROR: NO KEYWORDS OR LOCATIONS SPECIFIED", "error")
            return
        
        # Create pairs (keyword1+location1, keyword2+location2, etc.)
        pairs = []
        for i in range(min(len(keywords), len(locations))):
            pairs.append((keywords[i], locations[i]))
        
        # If more keywords than locations, use last location for remaining
        if len(keywords) > len(locations) and locations:
            last_location = locations[-1]
            for i in range(len(locations), len(keywords)):
                pairs.append((keywords[i], last_location))
        
        if not pairs:
            self.log_message("ERROR: NO VALID PAIRS FOUND", "error")
            return
        
        # Clear previous results if starting fresh
        if not self.all_data:
            self.console_text.delete('1.0', tk.END)
        
        # Start scraping in thread
        self.is_running = True
        self.is_paused = False
        self.stop_event.clear()
        
        # Update UI
        self.start_btn.config(state=tk.DISABLED)
        self.pause_btn.config(state=tk.NORMAL, text="⏸️ PAUSE MATRIX")
        self.stop_btn.config(state=tk.NORMAL)
        
        self.log_message(f"INITIALIZING SCRAPE MATRIX WITH {len(pairs)} PAIRS...", "info")
        self.update_status(f"PROCESSING {len(pairs)} DATA STREAMS...", "active")

    def setup_playground_tab(self):
        """Setup Playground tab for data refinement"""
        playground_frame = tk.Frame(self.notebook, bg=self.matrix_dark)
        self.notebook.add(playground_frame, text="🧪 PLAYGROUND")
        
        # Tools panel
        tools_frame = tk.Frame(playground_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
        tools_frame.pack(fill=tk.X, padx=30, pady=(20, 10))
        
        tk.Label(
            tools_frame, text="REFINEMENT TOOLS", font=("Consolas", 10, "bold"),
            fg=self.matrix_blue, bg=self.matrix_light, padx=15, pady=5
        ).pack(anchor=tk.W)
        
        btn_container = tk.Frame(tools_frame, bg=self.matrix_light)
        btn_container.pack(fill=tk.X, padx=15, pady=(0, 10))
        
        playground_btns = [
            ("📱 FILTER PHONES", self.filter_phones, self.matrix_green),
            ("🚫 BLACKLIST BRAND", self.blacklist_brand, "#ff4444"),
            ("🔍 FIND WEBSITES", self.find_websites, self.matrix_blue),
            ("🧹 CLEAR DUPS", self.clear_duplicates, self.matrix_purple),
            ("👥 MOVE TO CRM", self.move_to_crm, self.matrix_blue),
            ("♻️ REFRESH", self.refresh_playground, "#ffaa00"),
            ("💾 SAVE ALL", self.save_results, self.matrix_green)
        ]
        
        for text, cmd, color in playground_btns:
            btn = tk.Button(
                btn_container, text=text, command=cmd, font=("Consolas", 8, "bold"),
                bg="#222222", fg=color, relief=tk.RAISED, bd=2, padx=10, pady=5
            )
            btn.pack(side=tk.LEFT, padx=5)

        # Treeview for data
        tree_frame = tk.Frame(playground_frame, bg=self.matrix_dark)
        tree_frame.pack(fill=tk.BOTH, expand=True, padx=30, pady=10)
        
        # Style the Treeview
        style = ttk.Style()
        style.configure("Treeview", 
                        background="#111111", 
                        foreground=self.matrix_green, 
                        fieldbackground="#111111",
                        font=("Consolas", 9))
        style.map("Treeview", background=[("selected", self.matrix_blue)])
        
        self.playground_tree = ttk.Treeview(
            tree_frame, 
            columns=("Name", "Phone", "Address", "Website"),
            show="headings"
        )
        
        for col in ("Name", "Phone", "Address", "Website"):
            self.playground_tree.heading(col, text=col.upper())
            self.playground_tree.column(col, width=150)
            
        self.playground_tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        
        sb = ttk.Scrollbar(tree_frame, orient="vertical", command=self.playground_tree.yview)
        sb.pack(side=tk.RIGHT, fill=tk.Y)
        self.playground_tree.configure(yscrollcommand=sb.set)

    def setup_whatsapp_tab(self):
        """Setup WhatsApp automation tab"""
        whatsapp_frame = tk.Frame(self.notebook, bg=self.matrix_dark)
        self.notebook.add(whatsapp_frame, text="💬 WHATSAPP")
        
        # Config pane
        config_frame = tk.Frame(whatsapp_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
        config_frame.pack(fill=tk.BOTH, expand=True, padx=30, pady=20)
        
        # Template section
        tk.Label(
            config_frame, text="MESSAGE TEMPLATE", font=("Consolas", 11, "bold"),
            fg=self.matrix_green, bg=self.matrix_light, padx=20, pady=10
        ).pack(anchor=tk.W)
        
        self.wa_template_text = scrolledtext.ScrolledText(
            config_frame, height=10, font=("Consolas", 10),
            bg="#111111", fg=self.matrix_green, insertbackground=self.matrix_green,
            relief=tk.FLAT, bd=2
        )
        self.wa_template_text.pack(fill=tk.X, padx=20, pady=(0, 10))
        self.wa_template_text.insert('1.0', "📢 RAKİPSİZ FİYAT 📢\n\n📦 HAZIR STOK: 2000 ADET\n\n💰 ADET FİYATI: 160 TL")

        # Automation settings
        settings_frame = tk.Frame(config_frame, bg=self.matrix_light)
        settings_frame.pack(fill=tk.X, padx=20, pady=10)
        
        tk.Label(settings_frame, text="MODE:", fg=self.matrix_blue, bg=self.matrix_light).pack(side=tk.LEFT)
        self.wa_mode_var = tk.StringVar(value="MANUAL")
        ttk.Combobox(settings_frame, textvariable=self.wa_mode_var, values=["MANUAL", "PYWHATKIT"], width=15).pack(side=tk.LEFT, padx=10)
        
        tk.Label(settings_frame, text="DELAY (s):", fg=self.matrix_blue, bg=self.matrix_light).pack(side=tk.LEFT, padx=(20, 0))
        self.wa_delay_var = tk.StringVar(value="30")
        tk.Entry(settings_frame, textvariable=self.wa_delay_var, width=5, bg="#000", fg=self.matrix_green).pack(side=tk.LEFT, padx=10)

        # Control buttons
        wa_btn_frame = tk.Frame(config_frame, bg=self.matrix_light)
        wa_btn_frame.pack(fill=tk.X, padx=20, pady=20)
        
        tk.Button(
            wa_btn_frame, text="🚀 START CAMPAIGN", command=self.start_wa_campaign,
            font=("Consolas", 10, "bold"), bg="#222222", fg=self.matrix_green,
            relief=tk.RAISED, bd=3, padx=20, pady=10
        ).pack(side=tk.LEFT, padx=5)
        
        tk.Button(
            wa_btn_frame, text="⏹️ STOP", command=self.stop_wa_campaign,
            font=("Consolas", 10, "bold"), bg="#222222", fg="#ff4444",
            relief=tk.RAISED, bd=3, padx=20, pady=10
        ).pack(side=tk.LEFT, padx=5)

    def setup_crm_tab(self):
        """Setup CRM / Customer tab"""
        crm_frame = tk.Frame(self.notebook, bg=self.matrix_dark)
        self.notebook.add(crm_frame, text="👥 CRM")
        
        # Stats & Header
        header_frame = tk.Frame(crm_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
        header_frame.pack(fill=tk.X, padx=30, pady=20)
        
        self.crm_stats_label = tk.Label(
            header_frame, text="TOTAL CUSTOMERS: 0 | REACHED: 0 | CONVERSION: 0%",
            font=("Consolas", 11, "bold"), fg=self.matrix_green, bg=self.matrix_light,
            padx=20, pady=15
        )
        self.crm_stats_label.pack(side=tk.LEFT)
        
        # CRM Table
        tree_frame = tk.Frame(crm_frame, bg=self.matrix_dark)
        tree_frame.pack(fill=tk.BOTH, expand=True, padx=30, pady=(0, 20))
        
        self.crm_tree = ttk.Treeview(
            tree_frame, 
            columns=("Name", "Phone", "Status", "Last Contact"),
            show="headings"
        )
        
        for col in ("Name", "Phone", "Status", "Last Contact"):
            self.crm_tree.heading(col, text=col.upper())
            self.crm_tree.column(col, width=150)
            
        self.crm_tree.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        
        sb = ttk.Scrollbar(tree_frame, orient="vertical", command=self.crm_tree.yview)
        sb.pack(side=tk.RIGHT, fill=tk.Y)
        self.crm_tree.configure(yscrollcommand=sb.set)
        
        # CRM Controls
        controls_frame = tk.Frame(crm_frame, bg=self.matrix_light, bd=2, relief=tk.RIDGE)
        controls_frame.pack(fill=tk.X, padx=30, pady=(0, 20))
        
        tk.Label(
            controls_frame, text="SET STATUS:", font=("Consolas", 9, "bold"),
            fg=self.matrix_blue, bg=self.matrix_light, padx=10
        ).pack(side=tk.LEFT)
        
        status_options = [
            ("CONTACTED", "#0088ff"),
            ("INTERESTED", "#9d00ff"),
            ("SOLD", self.matrix_green),
            ("REJECTED", "#ff4444")
        ]
        
        for status, color in status_options:
            tk.Button(
                controls_frame, text=status, 
                command=lambda s=status: self.update_crm_status(s),
                font=("Consolas", 8, "bold"), bg="#222222", fg=color,
                relief=tk.RAISED, bd=2, padx=10, pady=5
            ).pack(side=tk.LEFT, padx=5, pady=5)

        tk.Button(
            controls_frame, text="♻️ REFRESH", 
            command=self.refresh_crm,
            font=("Consolas", 8, "bold"), bg="#222222", fg="#ffaa00",
            relief=tk.RAISED, bd=2, padx=10, pady=5
        ).pack(side=tk.RIGHT, padx=10)

    # Playground Method Implementations
    def filter_phones(self):
        self.log_message("CLEANING AND FILTERING PHONE NUMBERS...", "info")
        cleaned_data = []
        for item in self.all_data:
            phone = item.get('phone', 'no data')
            if phone != 'no data' and len(phone) > 5:
                # Remove spaces, dashes, etc.
                clean_phone = "".join(filter(str.isdigit, phone))
                if not clean_phone.startswith('+'):
                    # Assume TR (+90) if it looks like a local number
                    if len(clean_phone) == 10:
                        clean_phone = "+90" + clean_phone
                    elif len(clean_phone) == 11 and clean_phone.startswith('0'):
                        clean_phone = "+90" + clean_phone[1:]
                item['phone'] = clean_phone
                cleaned_data.append(item)
        
        self.all_data = cleaned_data
        self.refresh_playground()
        self.log_message(f"FILTERING COMPLETE. {len(self.all_data)} VALID CONTACTS REMAIN.", "success")

    def blacklist_brand(self):
        selection = self.playground_tree.selection()
        if not selection:
            messagebox.showinfo("SELECTION", "Please select a brand to blacklist")
            return
            
        for item_id in selection:
            values = self.playground_tree.item(item_id, 'values')
            brand_name = values[0]
            if brand_name not in self.blacklist:
                self.blacklist.append(brand_name)
                self.log_message(f"BLACKLISTED: {brand_name}", "warning")
        
        # Filter all_data
        self.all_data = [d for d in self.all_data if d.get('name') not in self.blacklist]
        self.refresh_playground()

    def clear_duplicates(self):
        self.log_message("ELIMINATING DUPLICATES...", "info")
        seen = set()
        unique_data = []
        for item in self.all_data:
            # Use name+address as unique key
            key = f"{item.get('name')}|{item.get('address')}"
            if key not in seen:
                seen.add(key)
                unique_data.append(item)
        
        removed = len(self.all_data) - len(unique_data)
        self.all_data = unique_data
        self.refresh_playground()
        self.log_message(f"CLEANUP COMPLETE. REMOVED {removed} DUPLICATES.", "success")

    def move_to_crm(self):
        selection = self.playground_tree.selection()
        items_to_move = []
        
        if selection:
            # Move only selected
            for item_id in selection:
                values = self.playground_tree.item(item_id, 'values')
                items_to_move.append({
                    "name": values[0],
                    "phone": values[1],
                    "address": values[2],
                    "website": values[3]
                })
        else:
            # Move ALL current data in playground
            items_to_move = self.all_data

        if not items_to_move:
            self.log_message("NO DATA TO MOVE", "warning")
            return

        added_count = 0
        for item in items_to_move:
            if self.crm.add_customer(item):
                added_count += 1
        
        self.log_message(f"CRM UPDATED: {added_count} NEW CUSTOMERS ADDED.", "success")
        self.refresh_crm()

    def find_websites(self):
        """Enrich listings with websites using GoogleEnricher"""
        selection = self.playground_tree.selection()
        items_to_enrich = []
        
        if selection:
            # Enrich only selected items
            for item_id in selection:
                values = self.playground_tree.item(item_id, 'values')
                # Find the matching dictionary in all_data
                for i, item in enumerate(self.all_data):
                    if item.get('name') == values[0] and item.get('address') == values[2]:
                        # Only enrich if website is missing
                        if not item.get('website') or item.get('website') == 'no data' or item.get('website') is None:
                            items_to_enrich.append((i, item))
                        break
        else:
            # Enrich ALL items in playground that are missing a website
            for i, item in enumerate(self.all_data):
                if not item.get('website') or item.get('website') == 'no data' or item.get('website') is None:
                    items_to_enrich.append((i, item))

        if not items_to_enrich:
            self.log_message("NO ITEMS NEED WEBSITE ENRICHMENT", "warning")
            return

        self.log_message(f"STARTING WEBSITE ENRICHMENT FOR {len(items_to_enrich)} ITEMS...", "active")
        
        def enrichment_thread():
            enricher = GoogleEnricher(headless=True)
            found_count = 0
            
            try:
                for idx, item in items_to_enrich:
                    self.log_message(f"SEARCHING WEBSITE FOR: {item['name']}...", "info")
                    website = enricher.find_website(item['name'], item.get('address', ''))
                    
                    if website:
                        # Directly update the item in all_data
                        self.all_data[idx]['website'] = website
                        found_count += 1
                        self.log_message(f"✅ FOUND WEBSITE FOR {item['name']}: {website}", "success")
                        # Update UI periodically or after each find
                        self.root.after(0, self.refresh_playground)
                    else:
                        self.log_message(f"❌ NO WEBSITE FOUND FOR {item['name']}", "warning")
                    
                    # Random delay between searches to avoid bot detection
                    time.sleep(random.uniform(2, 4))
                
                self.log_message(f"ENRICHMENT COMPLETE. {found_count} WEBSITES ADDED.", "success")
            finally:
                enricher.close()

        threading.Thread(target=enrichment_thread, daemon=True).start()

    def update_crm_status(self, status):
        """Update status of selected customers in CRM"""
        selection = self.crm_tree.selection()
        if not selection:
            messagebox.showinfo("SELECTION", "Please select customers to update status")
            return
            
        updated_count = 0
        for item_id in selection:
            values = self.crm_tree.item(item_id, 'values')
            phone = values[1]
            if self.crm.update_status(phone, status.capitalize()):
                updated_count += 1
        
        self.refresh_crm()
        self.log_message(f"CRM UPDATED: {updated_count} CUSTOMERS MARKED AS {status}.", "success")

    def refresh_playground(self):
        """Update playground table with current all_data"""
        self.playground_tree.delete(*self.playground_tree.get_children())
        for item in self.all_data:
            self.playground_tree.insert("", tk.END, values=(
                item.get('name', ''),
                item.get('phone', 'no data'),
                item.get('address', ''),
                item.get('website', '')
            ))

    def refresh_crm(self):
        """Update CRM table from database"""
        self.crm_tree.delete(*self.crm_tree.get_children())
        for cust in self.crm.customers:
            self.crm_tree.insert("", tk.END, values=(
                cust.get('name'),
                cust.get('phone'),
                cust.get('status'),
                cust.get('last_contact')
            ))
        
        total, contacted, conv = self.crm.get_stats()
        self.crm_stats_label.config(
            text=f"TOTAL CUSTOMERS: {total} | CONTACTED: {contacted} | CONVERSION: {conv:.1f}%"
        )

    # WhatsApp Method Implementations
    def start_wa_campaign(self):
        if not self.crm.customers:
            self.log_message("ERROR: CRM IS EMPTY. MOVE DATA TO CRM FIRST.", "error")
            return
            
        message = self.wa_template_text.get('1.0', tk.END).strip()
        if not message:
            self.log_message("ERROR: MESSAGE TEMPLATE IS EMPTY", "error")
            return

        mode = self.wa_mode_var.get()
        delay = int(self.wa_delay_var.get())
        
        # Get target list (e.g., only "New" customers)
        targets = [c for c in self.crm.customers if c['status'] == "New"]
        
        if not targets:
            self.log_message("NO 'NEW' CUSTOMERS FOUND IN CRM", "warning")
            return

        self.log_message(f"STARTING {mode} CAMPAIGN FOR {len(targets)} CONTACTS...", "active")
        
        # Run in separate thread to not freeze UI
        def campaign_thread():
            # Update status of targets in CRM
            for target in targets:
                # Use a specific image path if it exists, otherwise None
                # For this implementation, we'll try to find the image mentioned in the scripts
                img_path = "c:/Users/champ/Downloads/postt.png"
                if not os.path.exists(img_path):
                    img_path = None
                    self.log_message("Warning: postt.png not found in Downloads. Sending text only.", "warning")

                success = False
                if mode == "MANUAL":
                    success = self.wa.run_manual_send(target['phone'], message, img_path)
                else:
                    success = self.wa.run_pywhatkit_send(target['phone'], message, img_path)

                if success:
                    self.crm.update_status(target['phone'], "Contacted")
                    self.root.after(0, self.refresh_crm)
                
                time.sleep(delay)
            
            self.log_message("WHATSAPP CAMPAIGN COMPLETE", "success")

        threading.Thread(target=campaign_thread, daemon=True).start()

    def stop_wa_campaign(self):
        self.wa.stop_event.set()
        self.log_message("WHATSAPP CAMPAIGN TERMINATED", "error")
        
        # Start thread
        self.scraping_thread = threading.Thread(
            target=self.run_scraping,
            args=(pairs,),
            daemon=True
        )
        self.scraping_thread.start()
    
    def run_scraping(self, pairs):
        """Main scraping function"""
        try:
            # Initialize scraper with settings
            self.scraper = FastYandexScraper(
                headless=getattr(self, 'headless_mode_var', tk.BooleanVar(value=False)).get(),
                speed=getattr(self, 'scraping_speed_1_5_var', tk.IntVar(value=3)).get(),
                log_callback=self.log_message,
                status_callback=lambda msg: self.update_status(msg, "active")
            )
            
            # Apply scrolling settings
            self.scraper.set_scroll_settings(
                getattr(self, 'max_scroll_attempts_var', tk.StringVar(value="8")).get(),
                getattr(self, 'scroll_delay_s_var', tk.StringVar(value="1.2")).get(),
                getattr(self, 'max_scroll_attempts_var', tk.StringVar(value="8")).get()
            )
            
            total_pairs = len(pairs)
            total_shops = 0
            
            # Process each pair sequentially
            for pair_num, (keyword, location) in enumerate(pairs, 1):
                if self.stop_event.is_set() or self.scraper.is_stopped():
                    break
                
                self.log_message(f"\n{'='*60}", "info")
                self.log_message(f"PROCESSING PAIR {pair_num}/{total_pairs}: '{keyword}' IN '{location}'", "info")
                self.log_message(f"{'='*60}", "info")
                
                self.update_stats(total_shops, f"{keyword} - {location}")
                
                try:
                    # Scrape this pair
                    max_shops = int(getattr(self, 'max_shops_per_search_var', tk.StringVar(value="200")).get()) if getattr(self, 'max_shops_per_search_var', tk.StringVar(value="200")).get().isdigit() else 200
                    results = self.scraper.scrape_search(keyword, location, max_shops)
                    
                    if results:
                        total_shops += len(results)
                        self.all_data.extend(results)
                        
                        self.log_message(f"✓ COLLECTED {len(results)} ENTRIES", "success")
                        self.update_stats(total_shops, f"{keyword} - {location}")
                        
                        # Auto-save if enabled
                        if getattr(self, 'auto_save_var', tk.BooleanVar(value=True)).get():
                            self.auto_save()
                    else:
                        self.log_message(f"✗ NO DATA FOUND FOR THIS PAIR", "warning")
                        
                except Exception as e:
                    self.log_message(f"ERROR: {str(e)}", "error")
                
                # Small delay between pairs if not stopped
                if pair_num < total_pairs and not self.stop_event.is_set():
                    time.sleep(1)
            
            # Final save
            if self.all_data and not self.stop_event.is_set():
                self.log_message(f"\n{'='*60}", "success")
                self.log_message(f"✅ SCRAPE MATRIX COMPLETE!", "success")
                self.log_message(f"TOTAL ENTRIES: {total_shops}", "success")
                self.log_message(f"TOTAL PAIRS PROCESSED: {total_pairs}", "success")
                self.log_message(f"{'='*60}", "success")
                
                self.save_results()
                
            elif not self.stop_event.is_set():
                self.log_message(f"\n⚠️ NO DATA COLLECTED", "warning")
                
        except Exception as e:
            self.log_message(f"CRITICAL ERROR: {str(e)}", "error")
        finally:
            self.cleanup_scraping()
    
    def pause_scraping(self):
        """Pause/resume scraping"""
        if not self.is_running:
            return
        
        if not self.is_paused:
            # Pause
            self.is_paused = True
            if self.scraper:
                self.scraper.request_pause()
            self.pause_btn.config(text="▶️ RESUME MATRIX")
            self.log_message("MATRIX PAUSED", "warning")
            self.update_status("MATRIX PAUSED", "warning")
        else:
            # Resume
            self.is_paused = False
            if self.scraper:
                self.scraper.request_resume()
            self.pause_btn.config(text="⏸️ PAUSE MATRIX")
            self.log_message("MATRIX RESUMED", "success")
            self.update_status("PROCESSING DATA STREAMS...", "active")
    
    def stop_scraping(self):
        """Stop the scraping process"""
        if not self.is_running:
            return
        
        self.stop_event.set()
        self.is_running = False
        
        if self.scraper:
            self.scraper.request_stop()
        
        self.log_message("TERMINATION SEQUENCE INITIATED...", "warning")
        self.update_status("TERMINATING...", "warning")
        
        # Cleanup will happen in thread
    
    def cleanup_scraping(self):
        """Cleanup after scraping"""
        self.is_running = False
        self.is_paused = False
        
        # Update UI
        self.root.after(0, lambda: self.start_btn.config(state=tk.NORMAL))
        self.root.after(0, lambda: self.pause_btn.config(state=tk.DISABLED, text="⏸️ PAUSE MATRIX"))
        self.root.after(0, lambda: self.stop_btn.config(state=tk.DISABLED))
        self.root.after(0, lambda: self.update_status("MATRIX READY", "success"))
        
        if self.scraper:
            self.scraper.close()
    
    def auto_save(self):
        """Auto-save current data"""
        if not self.all_data:
            return
        
        try:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            folder = getattr(self, 'output_folder_var', tk.StringVar(value=os.getcwd())).get()
            filename = f"{getattr(self, 'output_filename_var', tk.StringVar(value='yandex_data')).get()}_autosave_{timestamp}"
            full_path = os.path.join(folder, filename)
            
            df = pd.DataFrame(self.all_data)
            df.to_csv(f"{full_path}.csv", index=False, encoding='utf-8-sig')
            df.to_json(f"{full_path}.json", orient='records', force_ascii=False, indent=2)
            
            self.log_message(f"AUTO-SAVED: {len(self.all_data)} ENTRIES", "success")
        except Exception as e:
            self.log_message(f"AUTO-SAVE ERROR: {e}", "error")
    
    def save_results(self):
        """Save final results"""
        if not self.all_data:
            self.log_message("NO DATA TO SAVE", "warning")
            return
        
        try:
            folder = getattr(self, 'output_folder_var', tk.StringVar(value=os.getcwd())).get()
            filename = getattr(self, 'output_filename_var', tk.StringVar(value='yandex_data')).get()
            full_path = os.path.join(folder, filename)
            
            df = pd.DataFrame(self.all_data)
            
            # Save both formats
            df.to_csv(f"{full_path}.csv", index=False, encoding='utf-8-sig')
            df.to_json(f"{full_path}.json", orient='records', force_ascii=False, indent=2)
            
            self.log_message(f"✅ DATA SAVED:", "success")
            self.log_message(f"  CSV: {full_path}.csv", "success")
            self.log_message(f"  JSON: {full_path}.json", "success")
            
            # Show summary
            summary = f"\n📊 DATA MATRIX SUMMARY:\n"
            summary += f"Total entries: {len(self.all_data)}\n"
            summary += f"Data columns: {', '.join(df.columns.tolist())}\n"
            summary += f"Time range: {df['scraped_at'].min()} to {df['scraped_at'].max()}\n"
            
            self.log_message(summary, "info")
            
            # Ask to open folder
            self.root.after(1000, lambda: self.ask_open_folder(folder))
            
        except Exception as e:
            self.log_message(f"SAVE ERROR: {e}", "error")
    
    def ask_open_folder(self, folder):
        """Ask to open folder"""
        if messagebox.askyesno("DATA SAVED", f"Saved {len(self.all_data)} records!\n\nOpen output folder?"):
            os.startfile(folder)
    
    def export_csv(self):
        """Export to CSV"""
        self.save_results()
    
    def export_json(self):
        """Export to JSON"""
        if not self.all_data:
            self.log_message("NO DATA TO EXPORT", "warning")
            return
        
        try:
            folder = getattr(self, 'output_folder_var', tk.StringVar(value=os.getcwd())).get()
            filename = f"{getattr(self, 'output_filename_var', tk.StringVar(value='yandex_data')).get()}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            full_path = os.path.join(folder, filename)
            
            df = pd.DataFrame(self.all_data)
            df.to_json(full_path, orient='records', force_ascii=False, indent=2)
            
            self.log_message(f"EXPORTED TO {filename}", "success")
            
            if messagebox.askyesno("EXPORT COMPLETE", f"Data exported to {filename}\n\nOpen folder?"):
                os.startfile(folder)
                
        except Exception as e:
            self.log_message(f"EXPORT ERROR: {e}", "error")
    
    def copy_console(self):
        """Copy console contents to clipboard"""
        content = self.console_text.get('1.0', tk.END)
        self.root.clipboard_clear()
        self.root.clipboard_append(content)
        self.log_message("CONSOLE STREAM COPIED", "success")
    
    def clear_results(self):
        """Clear all results"""
        if messagebox.askyesno("CLEAR MATRIX", "Clear all data and console?\n\nThis action cannot be reversed!"):
            self.all_data = []
            self.console_text.delete('1.0', tk.END)
            self.total_shops_label.config(text="TOTAL ENTRIES: 0")
            self.current_search_label.config(text="ACTIVE: NONE")
            self.scroll_status_label.config(text="STATUS: IDLE")
            self.log_message("MATRIX CLEARED", "info")
    
    def toggle_theme(self):
        """Toggle theme (simplified for matrix style)"""
        # Matrix theme is fixed, but we can toggle console colors
        current_fg = self.console_text.cget("fg")
        if current_fg == self.matrix_green:
            new_fg = self.matrix_blue
            theme_name = "BLUE MATRIX"
        elif current_fg == self.matrix_blue:
            new_fg = self.matrix_purple
            theme_name = "PURPLE MATRIX"
        else:
            new_fg = self.matrix_green
            theme_name = "GREEN MATRIX"
        
        self.console_text.config(fg=new_fg, insertbackground=new_fg)
        self.log_message(f"THEME SWITCHED TO {theme_name}", "info")
    
    def show_help(self):
        """Show help dialog"""
        help_text = """NEO-SCRAPER v3.0 - MATRIX EDITION

SYSTEM CAPABILITIES:
• Ultra-fast parallel data extraction
• Intelligent scroll stopping
• Real-time matrix visualization
• Multi-format export (CSV/JSON)

KEY FEATURES:
• Matrix-style UI with live animations
• Smart stopping when no new data found
• Always includes shop names in data
• Pause/Resume functionality
• Auto-save protection

PERFORMANCE TIPS:
• Speed 3-4 for optimal performance
• Start with small test batches
• Monitor console for real-time feedback
• Use headless mode for maximum speed

CONTROLS:
• INITIATE: Start scraping
• PAUSE/RESUME: Temporary pause
• TERMINATE: Emergency stop
• EXPORT: Save collected data

SYSTEM STATUS:
Green: Ready/Active
Blue: Processing
Red: Error/Stop
Cyan: Paused"""
        
        # Create custom help window
        help_window = tk.Toplevel(self.root)
        help_window.title("SYSTEM INFORMATION")
        help_window.geometry("600x500")
        help_window.configure(bg=self.matrix_dark)
        
        # Title
        tk.Label(
            help_window,
            text="SYSTEM INFORMATION MATRIX",
            font=("Consolas", 14, "bold"),
            fg=self.matrix_green,
            bg=self.matrix_dark,
            pady=10
        ).pack()
        
        # Text area
        text_area = scrolledtext.ScrolledText(
            help_window,
            wrap=tk.WORD,
            font=("Consolas", 9),
            bg="#000000",
            fg=self.matrix_green,
            relief=tk.FLAT,
            height=25
        )
        text_area.pack(fill=tk.BOTH, expand=True, padx=20, pady=(0, 20))
        text_area.insert('1.0', help_text)
        text_area.config(state=tk.DISABLED)
    
    def run(self):
        """Run the application"""
        self.root.mainloop()


def main():
    """Main entry point"""
    # Create and run application
    app = YandexScraperUI()
    app.run()


if __name__ == "__main__":
    main()