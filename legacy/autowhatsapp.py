import pywhatkit as kit
import time
from datetime import datetime
from PIL import Image
import os
from typing import List

class WhatsAppPyWhatKitBot:
    def __init__(self, wait_time: int = 15):
        """
        Initialize bot using pywhatkit
        Note: Requires WhatsApp Web to be logged in
        wait_time: seconds to wait before sending (for web to load)
        """
        self.wait_time = wait_time
    
    def send_image_and_text_separately(self, phone_number: str, image_path: str, message: str):
        """
        Send image (no caption) and then send message as separate bubbles
        """
        try:
            # 1. Send image (no caption)
            print(f"--- Sending Image to {phone_number} ---")
            print("Opening browser... please wait and keep it in focus.")
            kit.sendwhats_image(
                phone_number, 
                image_path, 
                caption="", 
                wait_time=45, # Very long wait time to ensure loading
                tab_close=False
            )
            
            # Defensive delay to allow WhatsApp to process the image attachment
            print("Image attached. Waiting 10 seconds for upload...")
            time.sleep(10) 
            
            # 2. Send text message
            print(f"--- Sending Text to {phone_number} ---")
            kit.sendwhatmsg_instantly(
                phone_number,
                message,
                wait_time=20,
                tab_close=False
            )
            
            print(f"DONE: Message sequence triggered for {phone_number}")
            return True
            
        except Exception as e:
            print(f"Error sending to {phone_number}: {str(e)}")
            return False
    
    def broadcast_to_multiple(self, numbers: List[str], image_path: str, 
                              text_message: str, caption: str = None,
                              delay_between: int = 30):
        """Send to multiple numbers with delay between each"""
        for i, number in enumerate(numbers, 1):
            print(f"Sending to {number} ({i}/{len(numbers)})")
            success = self.send_image_then_text(number, image_path, text_message, caption)
            if success:
                print(f"Waiting {delay_between} seconds before next number...")
                time.sleep(delay_between)

# Usage Example
if __name__ == "__main__":
    # Initialize the bot
    bot = WhatsAppPyWhatKitBot(wait_time=20)

    # Test numbers provided by user
    phone_numbers = [
        "+905511409136",
        "+905314916075"
    ]


    print(f"Broadcasting to {len(phone_numbers)} numbers.")

    for i, number in enumerate(phone_numbers, 1):
        print(f"Sending to {number} ({i}/{len(phone_numbers)})")
        
        # Message to send
        message = """📢 RAKİPSİZ FİYAT 📢

📦 HAZIR STOK: 2000 ADET

🎨 RENK SEÇENEKLERİ:
MAVİ – KIRMIZI – SİYAH – ANTRASİT – TURKUAZ – AÇIK KAHVE

📐 BEDENLER: S – M – L – XL – XXL (5’Lİ SERİ)

💰 ADET FİYATI: 160 TL

📌 SADECE TOPTAN SATIŞ"""
        
        # Send separately (Image first, then Text)
        success = bot.send_image_and_text_separately(
            phone_number=number,
            image_path="c:/Users/champ/Downloads/postt.png", 
            message=message
        )

        if success:
            delay = 20 # Delay between different numbers
            print(f"Waiting {delay} seconds before next number...")
            time.sleep(delay)

