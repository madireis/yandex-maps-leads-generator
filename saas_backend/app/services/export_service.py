import pandas as pd
from typing import List, Dict

class ExportService:
    @staticmethod
    def export_csv(results: List[Dict], filepath: str):
        df = pd.DataFrame(results)
        df.to_csv(filepath, index=False, encoding='utf-8-sig')

    @staticmethod
    def export_json(results: List[Dict], filepath: str):
        df = pd.DataFrame(results)
        df.to_json(filepath, orient='records', force_ascii=False, indent=2)
