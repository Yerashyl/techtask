import os
import json
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

API_KEY = os.getenv("CRM_UPLOAD_API_KEY")
BASE_URL = os.getenv("RETAILCRM_URL")

with open('mock_orders.json', 'r', encoding='utf-8') as f:
    orders = json.load(f)


def transform(order):
    return {
        key: value
        for key, value in order.items()
        if key not in ["orderType", "status", "delivery", "paymentType"]
    }


if not API_KEY or not BASE_URL:
    print("Error: CRM_UPLOAD_API_KEY or RETAILCRM_URL not found in .env")
    exit(1)

clean_orders = [transform(o) for o in orders]


response = requests.post(
    f"{BASE_URL}/api/v5/orders/upload",
    data={
        "apiKey": API_KEY,
        "orders": json.dumps(clean_orders)
    }
)

print(response.status_code)
print(response.json())