import os
import json
from datetime import datetime, timedelta
import random
import requests
from dotenv import load_dotenv
from supabase import create_client

# Load environment variables
load_dotenv()

# --- CONFIG ---
RETAILCRM_API_KEY = os.getenv("RETAILCRM_API_KEY")
RETAILCRM_URL = os.getenv("RETAILCRM_URL")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

# --- INIT ---
if not SUPABASE_URL or not SUPABASE_KEY:
    print("Error: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not found in .env")
    exit(1)

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


# --- 1. Fetch Orders (Mocking or API) ---
def fetch_mock_orders():
    """Reads from mock_orders.json as if it's coming from an API"""
    try:
        with open('mock_orders.json', 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error reading mock_orders.json: {e}")
        return []


# --- 2. Transformation ---
def transform(order, index):
    # Calculate total from items
    items = order.get("items", [])
    total = sum(item.get("initialPrice", 0) * item.get("quantity", 1) for item in items)
    
    # Generate a realistic date in the last 30 days
    days_ago = random.randint(0, 30)
    created_at = (datetime.now() - timedelta(days=days_ago)).isoformat()

    return {
        "id": str(index + 1), # Simple ID for mock data
        "first_name": order.get("firstName"),
        "last_name": order.get("lastName"),
        "phone": order.get("phone"),
        "created_at": created_at,
        "total": total
    }


# --- 3. Save to Supabase ---
def insert_orders(orders):
    if not orders:
        return

    try:
        # Clear existing data first to avoid ID conflicts during testing
        supabase.table("orders").delete().neq("id", "0").execute()
        
        # Insert in chunks if needed, but 50-100 is fine in one go
        response = supabase.table("orders").insert(orders).execute()
        return response
    except Exception as e:
        print(f"Error inserting into Supabase: {e}")
        return None


# --- MAIN ---
def main():
    print("Starting data upload...")
    raw_orders = fetch_mock_orders()
    
    if not raw_orders:
        print("No orders found to upload.")
        return

    clean_orders = [transform(o, i) for i, o in enumerate(raw_orders)]

    result = insert_orders(clean_orders)
    
    if result:
        print(f"Successfully uploaded {len(clean_orders)} orders to Supabase.")
    else:
        print("Upload failed.")


if __name__ == "__main__":
    main()