import os
import json
import time
import random
import hashlib
import threading
import uuid
from datetime import datetime
from threading import Lock

import pandas as pd
from fastapi import FastAPI, BackgroundTasks, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

# Selenium imports
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.common.exceptions import StaleElementReferenceException
from selenium.webdriver.common.keys import Keys
from webdriver_manager.chrome import ChromeDriverManager

app = FastAPI(title="Yandex Scraper API - Web Matrix Edition")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

templates = Jinja2Templates(directory="templates")

# Global job store for long-running scraping tasks
jobs: Dict[str, Dict[str, Any]] = {}
jobs_lock = Lock()

class ScrapeRequest(BaseModel):
    keywords: List[str]
    locations: List[str]
    speed: int = 3
    headless: bool = True
    max_shops: int = 200
    scroll_attempts: int = 8
    scroll_delay: float = 1.2

class FastYandexScraper:
    """Ultra-fast scraper with intelligent stopping, modified for web/API usage"""
    
    def __init__(self, job_id: str, headless=True, speed=3, scroll_attempts=8, scroll_delay=1.2):
        self.job_id = job_id
        self.driver = None
        self.headless = headless
        self.speed = max(1, min(5, speed))
        self.scroll_step = 800
        self.max_scroll_attempts = scroll_attempts
        self.scroll_delay = scroll_delay
        
        self.processed_ids = set()
        self.stop_requested = False
        self.paused = False
        
    def log(self, message, msg_type="info"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        formatted = f"[{timestamp}] {message}"
        with jobs_lock:
            if self.job_id in jobs:
                jobs[self.job_id]['logs'].append({'type': msg_type, 'message': formatted, 'timestamp': timestamp})

    def status(self, message, status_type="info"):
        with jobs_lock:
            if self.job_id in jobs:
                jobs[self.job_id]['status_text'] = message
                jobs[self.job_id]['status_type'] = status_type
                
    def setup_driver(self):
        """Setup Chrome driver with optimizations"""
        try:
            options = Options()
            
            if self.headless:
                options.add_argument("--headless=new")
            
            options.add_argument("--disable-gpu")
            options.add_argument("--no-sandbox")
            options.add_argument("--disable-dev-shm-usage")
            options.add_argument("--disable-blink-features=AutomationControlled")
            options.add_argument("--start-maximized")
            options.add_argument("--disable-extensions")
            options.add_argument("--disable-notifications")
            options.add_argument("--disable-popup-blocking")
            
            options.add_argument("--memory-pressure-off")
            options.add_argument("--disable-background-timer-throttling")
            options.add_argument("--disable-renderer-backgrounding")
            options.add_argument("--disable-backgrounding-occluded-windows")
            
            # Use normal strategy to prevent renderer timeouts on heavy sites like Yandex
            options.page_load_strategy = 'normal'
            
            # Using neutral language for better international results
            options.add_argument("--lang=en-US")
            options.add_experimental_option("excludeSwitches", ["enable-automation"])
            options.add_experimental_option("useAutomationExtension", False)
            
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
            
            user_agents = [
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36"
            ]
            options.add_argument(f'user-agent={random.choice(user_agents)}')
            
            self.delays = {
                1: {'min': 2.0, 'max': 3.5, 'extract': 3},
                2: {'min': 1.5, 'max': 2.5, 'extract': 2},
                3: {'min': 1.0, 'max': 2.0, 'extract': 1.5},
                4: {'min': 0.7, 'max': 1.5, 'extract': 1},
                5: {'min': 0.5, 'max': 1.0, 'extract': 0.7}
            }
            
            service = Service(ChromeDriverManager().install())
            self.driver = webdriver.Chrome(service=service, options=options)
            
            self.driver.execute_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined});")
            
            # Set timeouts - increased for stability and heavy map loads
            self.driver.set_page_load_timeout(60)
            self.driver.set_script_timeout(60)
            
            self.log("🚀 Driver initialized (Eager Mode)", "success")
            
        except Exception as e:
            self.log(f"❌ Driver setup failed: {e}", "error")
            raise
            
    def request_stop(self):
        self.stop_requested = True
    
    def request_pause(self):
        self.paused = True
    
    def request_resume(self):
        self.paused = False
        
    def wait_if_paused(self):
        while self.paused and not self.stop_requested:
            time.sleep(0.5)
            
    def smart_delay(self, delay_type='normal'):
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
        try:
            shop_id = shop_element.get_attribute('data-id') or \
                     shop_element.get_attribute('data-log-id') or \
                     shop_element.get_attribute('data-object')
            if shop_id:
                return shop_id
            
            title = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__title').text.strip()
            address = shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__address').text.strip()
            unique_string = f"{title}|{address}"
            return hashlib.md5(unique_string.encode()).hexdigest()[:20]
        except Exception:
            return f"shop_{int(time.time() * 1000)}"

    def get_shop_name_from_listing(self, shop_element):
        try:
            return shop_element.find_element(By.CSS_SELECTOR, '.search-business-snippet-view__title').text.strip()
        except:
            try:
                return shop_element.find_element(By.CSS_SELECTOR, '.search-snippet-view__title').text.strip()
            except:
                return "Unknown Shop"
                
    def find_all_shop_elements_fast(self):
        try:
            time.sleep(1)
            shop_elements = self.driver.find_elements(By.CSS_SELECTOR, 'li.search-snippet-view')
            loaded_shops = [el for el in shop_elements if "placeholder" not in el.get_attribute("class")]
            return loaded_shops
        except Exception:
            return []

    def click_shop_fast(self, shop_element, shop_name):
        try:
            self.driver.execute_script("arguments[0].scrollIntoView({behavior: 'instant', block: 'center'});", shop_element)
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
        try:
            try:
                selected_tab = self.driver.find_element(By.CSS_SELECTOR, '[role="tab"][aria-selected="true"]')
                if "overview" in selected_tab.get_attribute("class").lower() or "обзор" in selected_tab.text.lower():
                    return True
            except:
                pass
            
            overview_selectors = [
                '.tabs-select-view__title._name_overview',
                '[aria-label*="Overview"]',
                '[aria-label*="Обзор"]',
                'a[href*="/org/"]',
                '[role="tab"]:first-child'
            ]
            
            for selector in overview_selectors:
                try:
                    tab = WebDriverWait(self.driver, 2).until(EC.element_to_be_clickable((By.CSS_SELECTOR, selector)))
                    tab.click()
                    self.smart_delay('short')
                    return True
                except:
                    continue
            return True
        except Exception:
            return True
            
    def extract_data_ultrafast(self, shop_name_from_listing):
        shop_data = {'name': shop_name_from_listing}
        try:
            extraction_attempts = [
                self.extract_basic_info,
                self.extract_contact_info,
                self.extract_metadata
            ]
            
            for extractor in extraction_attempts:
                if self.stop_requested: break
                extracted = extractor()
                shop_data.update(extracted)
            
            shop_data['scraped_at'] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            return shop_data
        except Exception:
            return shop_data
            
    def extract_basic_info(self):
        data = {}
        try:
            for selector in ['h1.orgpage-header-view__header', 'h1.business-title-view__title', 'h1']:
                try:
                    text = self.driver.find_element(By.CSS_SELECTOR, selector).text.strip()
                    if text and len(text) > 2:
                        data['name'] = text
                        break
                except: continue
                
            for selector in ['.business-contacts-view__address', '[itemprop="address"]']:
                try:
                    data['address'] = self.driver.find_element(By.CSS_SELECTOR, selector).text.strip()
                    break
                except: continue
                
            for selector in ['.business-header-category-view__category', '[class*="category"]']:
                try:
                    data['category'] = self.driver.find_element(By.CSS_SELECTOR, selector).text.strip()
                    break
                except: continue
        except: pass
        return data

    def extract_contact_info(self):
        data = {}
        try:
            phones = []
            try:
                phone_elements = self.driver.find_elements(By.CSS_SELECTOR, '.card-phones-view__number, [itemprop="telephone"]')
                for elem in phone_elements:
                    text = elem.text.strip()
                    clean_text = text.replace('Show phone', '').replace('Show', '').replace('Показать телефон', '').strip()
                    if clean_text and any(c.isdigit() for c in clean_text) and clean_text not in phones:
                        phones.append(clean_text)
            except: pass
            
            if phones:
                data['phone'] = ' | '.join(phones[:2])
            
            try:
                website_elem = self.driver.find_element(By.CSS_SELECTOR, '.business-urls-view__link, [itemprop="url"]')
                href = website_elem.get_attribute('href')
                if href and ('http://' in href or 'https://' in href):
                    data['website'] = href
            except: pass
        except: pass
        return data
        
    def extract_metadata(self):
        data = {}
        try:
            try: data['rating'] = self.driver.find_element(By.CSS_SELECTOR, '.business-rating-badge-view__rating-text').text.strip()
            except: pass
            try: data['opening_hours'] = self.driver.find_element(By.CSS_SELECTOR, '.business-card-working-status-view__text').text.strip()
            except: pass
            try: data['reviews'] = self.driver.find_element(By.CSS_SELECTOR, '.business-rating-amount-view').text.strip()
            except: pass
        except: pass
        return data

    def close_panel_fast(self):
        try:
            try:
                self.driver.find_element(By.TAG_NAME, 'body').send_keys(Keys.ESCAPE)
                time.sleep(0.3)
                return True
            except: pass
            try:
                self.driver.execute_script("document.elementFromPoint(100, 100).click();")
                time.sleep(0.3)
                return True
            except: pass
            return True
        except: return True

    def scrape_search(self, query, location, max_shops=200):
        if self.stop_requested: return []
            
        self.status(f"Searching: {query} in {location}")
        self.processed_ids.clear()
        
        if not self.search_yandex(query, location):
            return []
        
        all_results = []
        scroll_attempts_no_new = 0
        consecutive_no_new_batches = 0
        max_consecutive_empty = 2
        
        self.log(f"🚀 Starting ultra-fast scrape for '{query}' in '{location}'", "info")
        
        while (len(all_results) < max_shops and 
               scroll_attempts_no_new < self.max_scroll_attempts and
               consecutive_no_new_batches < max_consecutive_empty and
               not self.stop_requested):
            
            self.wait_if_paused()
            current_shops = self.find_all_shop_elements_fast()
            if not current_shops:
                scroll_attempts_no_new += 1
                time.sleep(1)
                continue
            
            new_shops_in_batch = False
            for shop in current_shops:
                if self.stop_requested or len(all_results) >= max_shops: break
                self.wait_if_paused()
                
                try:
                    shop_id = self.get_shop_id(shop)
                    if shop_id in self.processed_ids: continue
                    
                    shop_name_from_listing = self.get_shop_name_from_listing(shop)
                    if self.click_shop_fast(shop, shop_name_from_listing):
                        self.ensure_overview_tab_fast()
                        shop_data = self.extract_data_ultrafast(shop_name_from_listing)
                        
                        if shop_data:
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
                            
                            name = shop_data.get('name', 'Unknown')[:25]
                            self.log(f"✓ {len(all_results)}. {name}", "success")
                            
                            with jobs_lock:
                                jobs[self.job_id]['results'].append(shop_data)
                                jobs[self.job_id]['total_shops'] = len(jobs[self.job_id]['results'])
                        
                        self.close_panel_fast()
                        self.smart_delay()
                        
                except Exception as e:
                    self.log(f"⚠️ Shop error: {str(e)[:40]}", "warning")
                    self.close_panel_fast()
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
                    self.log("🔄 Final scroll attempt...", "info")
                    self.driver.execute_script("window.scrollTo(0, document.body.scrollHeight);")
                    time.sleep(self.scroll_delay * 2)
                else:
                    self.log(f"⏹️ No new shops found after {scroll_attempts_no_new} attempts", "info")
        
        if scroll_attempts_no_new >= self.max_scroll_attempts:
            self.log("🏁 Stopped: Maximum scroll attempts reached", "success")
        elif consecutive_no_new_batches >= max_consecutive_empty:
            self.log("🏁 Stopped: Multiple batches with no new data", "success")
        elif self.stop_requested:
            self.log("⏹️ Stopped by user", "warning")
        
        self.log(f"✅ Completed: {len(all_results)} shops for '{query}' in '{location}'", "success")
        return all_results
    
    def close(self):
        if self.driver:
            try: self.driver.quit()
            except: pass

def background_scraping_task(job_id: str, request: ScrapeRequest):
    scraper = None
    try:
        with jobs_lock:
            jobs[job_id]['status'] = 'running'
            
        scraper = FastYandexScraper(
            job_id=job_id,
            headless=request.headless,
            speed=request.speed,
            scroll_attempts=request.scroll_attempts,
            scroll_delay=request.scroll_delay
        )
        
        with jobs_lock:
            jobs[job_id]['scraper'] = scraper
            
        scraper.setup_driver()
        
        pairs = []
        for i in range(min(len(request.keywords), len(request.locations))):
            pairs.append((request.keywords[i], request.locations[i]))
            
        if len(request.keywords) > len(request.locations) and request.locations:
            last_location = request.locations[-1]
            for i in range(len(request.locations), len(request.keywords)):
                pairs.append((request.keywords[i], last_location))
                
        for keyword, location in pairs:
            if scraper.stop_requested:
                break
            scraper.scrape_search(keyword, location, request.max_shops)
            
        with jobs_lock:
            jobs[job_id]['status'] = 'completed'
            jobs[job_id]['status_text'] = 'MATRIX COMPLETE'
            jobs[job_id]['status_type'] = 'success'
            
    except Exception as e:
        with jobs_lock:
            jobs[job_id]['status'] = 'failed'
            jobs[job_id]['status_text'] = f"CRITICAL ERROR: {str(e)}"
            jobs[job_id]['status_type'] = 'error'
    finally:
        if scraper:
            scraper.close()
        with jobs_lock:
            if job_id in jobs and 'scraper' in jobs[job_id]:
                del jobs[job_id]['scraper']

@app.get("/", response_class=HTMLResponse)
async def serve_ui(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/api/jobs")
async def create_job(request: ScrapeRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    
    with jobs_lock:
        jobs[job_id] = {
            'id': job_id,
            'status': 'initializing',
            'status_text': 'MATRIX INITIALIZED',
            'status_type': 'info',
            'logs': [],
            'results': [],
            'total_shops': 0,
            'scraper': None
        }
        
    background_tasks.add_task(background_scraping_task, job_id, request)
    return {"job_id": job_id}

@app.get("/api/jobs/{job_id}")
async def get_job_status(job_id: str, last_log_index: int = 0):
    with jobs_lock:
        if job_id not in jobs:
            return JSONResponse({"error": "Job not found"}, status_code=404)
            
        job = jobs[job_id]
        
        # Return only new logs
        new_logs = job['logs'][last_log_index:]
        
        return {
            "id": job['id'],
            "status": job['status'],
            "status_text": job['status_text'],
            "status_type": job['status_type'],
            "total_shops": job['total_shops'],
            "logs": new_logs,
            "next_log_index": last_log_index + len(new_logs)
        }

@app.get("/api/jobs/{job_id}/results")
async def get_job_results(job_id: str):
    with jobs_lock:
        if job_id not in jobs:
            return JSONResponse({"error": "Job not found"}, status_code=404)
        return jobs[job_id]['results']

@app.post("/api/jobs/{job_id}/pause")
async def pause_job(job_id: str):
    with jobs_lock:
        if job_id in jobs and jobs[job_id].get('scraper'):
            jobs[job_id]['scraper'].request_pause()
            jobs[job_id]['status'] = 'paused'
            return {"success": True}
    return {"success": False}

@app.post("/api/jobs/{job_id}/resume")
async def resume_job(job_id: str):
    with jobs_lock:
        if job_id in jobs and jobs[job_id].get('scraper'):
            jobs[job_id]['scraper'].request_resume()
            jobs[job_id]['status'] = 'running'
            return {"success": True}
    return {"success": False}

@app.post("/api/jobs/{job_id}/stop")
async def stop_job(job_id: str):
    with jobs_lock:
        if job_id in jobs and jobs[job_id].get('scraper'):
            jobs[job_id]['scraper'].request_stop()
            jobs[job_id]['status'] = 'stopped'
            return {"success": True}
    return {"success": False}

@app.get("/api/jobs/{job_id}/export/{format}")
async def export_job(job_id: str, format: str):
    with jobs_lock:
        if job_id not in jobs:
            return JSONResponse({"error": "Job not found"}, status_code=404)
        data = jobs[job_id]['results']
        
    if not data:
        return JSONResponse({"error": "No data to export"}, status_code=400)
        
    df = pd.DataFrame(data)
    os.makedirs("exports", exist_ok=True)
    
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    if format.lower() == "csv":
        filepath = f"exports/yandex_data_{timestamp}.csv"
        df.to_csv(filepath, index=False, encoding='utf-8-sig')
    else:
        filepath = f"exports/yandex_data_{timestamp}.json"
        df.to_json(filepath, orient='records', force_ascii=False, indent=2)
        
    return {"success": True, "filepath": os.path.abspath(filepath), "download_url": f"/api/download/{os.path.basename(filepath)}"}

@app.get("/api/download/{filename}")
async def download_file(filename: str):
    filepath = os.path.join("exports", filename)
    if os.path.exists(filepath):
        from fastapi.responses import FileResponse
        return FileResponse(filepath, filename=filename)
    return JSONResponse({"error": "File not found"}, status_code=404)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("web_scraper:app", host="127.0.0.1", port=8000, reload=True)
