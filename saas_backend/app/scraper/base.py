from abc import ABC, abstractmethod
from typing import List, Dict, Any, Callable

class BaseScraper(ABC):
    def __init__(self, emit_event: Callable[[str, str, str], None]):
        self.emit_event = emit_event
        
    def log(self, type: str, code: str, message: str):
        if self.emit_event:
            self.emit_event(type, code, message)

    @abstractmethod
    def scrape(self, query: str, location: str, max_results: int) -> List[Dict[str, Any]]:
        """Core scraping execution"""
        pass
        
    @abstractmethod
    def stop(self):
        """Signal the scraper to stop gracefully"""
        pass
        
    @abstractmethod
    def close(self):
        """Cleanup resources"""
        pass
