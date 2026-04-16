import os
import time
import requests
import logging
from dotenv import load_dotenv

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()

API_KEY = os.getenv("RETAILCRM_API_KEY")
BASE_URL = os.getenv("RETAILCRM_URL")
BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
CHAT_ID = os.getenv("TELEGRAM_CHAT_ID")

if not all([API_KEY, BASE_URL, BOT_TOKEN, CHAT_ID]):
    logger.error("Missing required environment variables in .env")
    exit(1)

TELEGRAM_URL = f"https://api.telegram.org/bot{BOT_TOKEN}/sendMessage"

# Track processed orders to avoid duplicate alerts
processed_orders = set()


def send_telegram(text, parse_mode="Markdown"):
    try:
        response = requests.post(TELEGRAM_URL, json={
            "chat_id": CHAT_ID,
            "text": text,
            "parse_mode": parse_mode
        }, timeout=10)
        response.raise_for_status()
        logger.info(f"Telegram alert sent: {text[:50]}...")
    except Exception as e:
        logger.error(f"Failed to send Telegram message: {e}")


def fetch_orders():
    try:
        # Corrected URL construction
        url = f"{BASE_URL.rstrip('/')}/api/v5/orders"
        
        # FIX: Using X-API-KEY header and Mozilla User-Agent to avoid 500 rejection
        headers = {
            "X-API-KEY": API_KEY,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        
        response = requests.get(
            url,
            headers=headers,
            params={
                "limit": 20
            },
            timeout=15
        )
        response.raise_for_status()
        data = response.json()
        
        if not data.get("success"):
            logger.warning(f"RetailCRM API returned error: {data}")
            return []
            
        return data.get("orders", [])
    except Exception as e:
        logger.error(f"Error fetching orders from RetailCRM: {e}")
        return []


def main():
    logger.info("Starting Techtask Telegram Bot...")
    
    # Startup Diagnostic Message
    send_telegram("🤖 *Bot is now online!*\nMonitoring RetailCRM for large orders (>50,000 ₸)...")

    # Optional: Pre-populate processed_orders with current orders
    try:
        initial_orders = fetch_orders()
        for o in initial_orders:
            processed_orders.add(o.get("id"))
        logger.info(f"Initialized with {len(processed_orders)} existing orders.")
    except Exception as e:
        logger.error(f"Failed initial order fetch: {e}")

    while True:
        try:
            orders = fetch_orders()

            for order in orders:
                order_id = order.get("id")
                total = order.get("totalSumm", 0)

                if order_id in processed_orders:
                    continue

                # Threshold check: > 50,000 ₸
                if total and float(total) > 50000:
                    text = (
                        f"💰 *Новый крупный заказ!*\n\n"
                        f"💵 *Сумма:* {total} ₸\n"
                        f"🆔 *ID:* `{order_id}`\n"
                        f"👤 *Клиент:* {order.get('firstName', '')} {order.get('lastName', '')}\n"
                        f"📞 *Телефон:* {order.get('phone', 'N/A')}"
                    )
                    send_telegram(text)

                processed_orders.add(order_id)

        except Exception as e:
            logger.error(f"Main loop error: {e}")

        time.sleep(15)  # Check every 15 seconds


if __name__ == "__main__":
    main()