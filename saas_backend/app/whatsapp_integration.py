import webbrowser
import time
import os
import threading
from typing import List, Dict

try:
    import pyautogui
    import win32clipboard
    from PIL import Image
    from io import BytesIO
    HAS_GUI = True
except Exception:
    HAS_GUI = False

try:
    import pywhatkit as kit
    HAS_KIT = True
except Exception:
    HAS_KIT = False

class WhatsAppIntegrator:
    def __init__(self, log_callback=None):
        self.log_callback = log_callback
        self.stop_event = threading.Event()

    def log(self, message, msg_type="info"):
        if self.log_callback:
            self.log_callback(message, msg_type)
        else:
            print(f"[{msg_type.upper()}] {message}")

    def send_to_clipboard(self, image_path):
        """Copies an image to the Windows clipboard"""
        if not HAS_GUI:
            self.log("Clipboard not available in this environment", "error")
            return False
        try:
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
            return True
        except Exception as e:
            self.log(f"Clipboard Error: {e}", "error")
            return False

    def copy_text_to_clipboard(self, text):
        if not HAS_GUI:
            self.log("Clipboard not available in this environment", "error")
            return
        try:
            win32clipboard.OpenClipboard()
            try:
                win32clipboard.EmptyClipboard()
                win32clipboard.SetClipboardText(text, win32clipboard.CF_UNICODETEXT)
            finally:
                win32clipboard.CloseClipboard()
        except Exception as e:
            self.log(f"Text Clipboard Error: {e}", "error")

    def run_manual_send(self, phone_number, message, image_path=None, wait_time=20):
        if not HAS_GUI:
            self.log("Manual send requires a Windows GUI environment", "error")
            return False
        try:
            if image_path:
                self.log(f"Copying image to clipboard: {image_path}")
                if not self.send_to_clipboard(image_path):
                    return False

            url = f"https://web.whatsapp.com/send?phone={phone_number}"
            self.log(f"Opening WhatsApp for {phone_number}...")
            webbrowser.open(url)

            self.log(f"Waiting {wait_time}s for page load...")
            for _ in range(wait_time):
                if self.stop_event.is_set(): return False
                time.sleep(1)

            if image_path:
                self.log("Pasting image...")
                pyautogui.hotkey('ctrl', 'v')
                time.sleep(2)

            self.log("Typing message...")
            self.copy_text_to_clipboard(message)
            pyautogui.hotkey('ctrl', 'v')
            time.sleep(1)

            self.log("Sending...")
            pyautogui.press('enter')
            time.sleep(2)
            
            return True
        except Exception as e:
            self.log(f"Manual Send Error: {e}", "error")
            return False

    def run_pywhatkit_send(self, phone_number, message, image_path=None, wait_time=20):
        if not HAS_KIT:
            self.log("PyWhatKit not installed", "error")
            return False
        try:
            if image_path:
                self.log(f"Sending image + text via PyWhatKit to {phone_number}")
                kit.sendwhats_image(
                    phone_number, 
                    image_path, 
                    caption=message, 
                    wait_time=wait_time,
                    tab_close=False
                )
            else:
                self.log(f"Sending text via PyWhatKit to {phone_number}")
                kit.sendwhatmsg_instantly(
                    phone_number,
                    message,
                    wait_time=wait_time,
                    tab_close=False
                )
            return True
        except Exception as e:
            self.log(f"PyWhatKit Error: {e}", "error")
            return False
