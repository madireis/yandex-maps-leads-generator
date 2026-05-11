import webbrowser
import time
import pyautogui
import os
from io import BytesIO
from PIL import Image
import win32clipboard
from typing import List

class ManualWhatsAppBot:
    def __init__(self, wait_time: int = 20):
        self.wait_time = wait_time

    def send_to_clipboard(self, image_path: str):
        """Copies an image to the Windows clipboard"""
        image = Image.open(image_path)
        output = BytesIO()
        image.convert("RGB").save(output, "BMP")
        data = output.getvalue()[14:]
        output.close()

        win32clipboard.OpenClipboard()
        try:
            win32clipboard.EmptyClipboard()
            win32clipboard.SetClipboardData(win32clipboard.CF_DIB, data)
        finally:
            win32clipboard.CloseClipboard()

    def send_message(self, phone_number: str, image_path: str, message: str):
        """Sends image and message using the Clipboard + Paste method"""
        try:
            # 1. Prepare Image on Clipboard
            print(f"Copying image to clipboard: {image_path}")
            self.send_to_clipboard(image_path)

            # 2. Open WhatsApp Web to the specific number
            url = f"https://web.whatsapp.com/send?phone={phone_number}"
            print(f"Opening WhatsApp for {phone_number}...")
            webbrowser.open(url)

            # 3. Wait for the page to load and focus the message box
            print(f"Waiting {self.wait_time} seconds for page to load...")
            time.sleep(self.wait_time)

            # 4. Paste the image (Ctrl + V)
            print("Pasting image...")
            pyautogui.hotkey('ctrl', 'v')
            time.sleep(2) # Wait for the paste preview to appear

            # 5. Type the message
            print("Typing message...")
            # We use a trick: copy the message to clipboard too, or just type it
            # Typing multi-line messages with pyautogui is slow, so let's paste it
            self.copy_text_to_clipboard(message)
            pyautogui.hotkey('ctrl', 'v')
            time.sleep(1)

            # 6. Press Enter to send
            print("Sending...")
            pyautogui.press('enter')
            time.sleep(2)
            
            print(f"DONE: Sent to {phone_number}")
            return True

        except Exception as e:
            print(f"Error: {e}")
            return False

    def copy_text_to_clipboard(self, text: str):
        win32clipboard.OpenClipboard()
        try:
            win32clipboard.EmptyClipboard()
            win32clipboard.SetClipboardText(text, win32clipboard.CF_UNICODETEXT)
        finally:
            win32clipboard.CloseClipboard()

if __name__ == "__main__":
    bot = ManualWhatsAppBot(wait_time=20)

    # Filtered mobile numbers from Büyükçekmece boutique data
    phone_numbers = [
        "+905444786862",
        "+905533088060",
        "+905372682309"
    ]



    message = """📢 RAKİPSİZ FİYAT 📢

📦 HAZIR STOK: 2000 ADET

🎨 RENK SEÇENEKLERİ:
MAVİ – KIRMIZI – SİYAH – ANTRASİT – TURKUAZ – AÇIK KAHVE

📐 BEDENLER: S – M – L – XL – XXL (5’Lİ SERİ)

💰 ADET FİYATI: 160 TL

📌 SADECE TOPTAN SATIŞ"""

    image_path = "c:/Users/champ/Downloads/postt.png"

    for number in phone_numbers:
        success = bot.send_message(number, image_path, message)
        if success:
            print("Waiting 10 seconds before next contact...")
            time.sleep(10)
