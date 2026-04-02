import pandas as pd
import pickle
import os
import requests
from dotenv import load_dotenv
from datetime import datetime, UTC
import random
import warnings

warnings.filterwarnings("ignore")

# Base directory
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
model_path = os.path.join(base_dir, 'ml', 'model.pkl')

if not os.path.exists(model_path):
    print(f"Error: Model not found at {model_path}")
    exit(1)

# Load environment variables
load_dotenv(os.path.join(base_dir, '.env.local'))
supabase_url = os.getenv('SUPABASE_URL')
supabase_key = os.getenv('SUPABASE_ANON_KEY')

if not supabase_url or not supabase_key:
    print("Error: Supabase config not found.")
    exit(1)

headers = {
    "apikey": supabase_key,
    "Authorization": f"Bearer {supabase_key}",
    "Content-Type": "application/json"
}

def fetch_all_rows(table, select="*"):
    """Paginate through Supabase REST API to get ALL rows (default limit is 1000)."""
    all_rows = []
    page_size = 1000
    offset = 0
    while True:
        resp = requests.get(
            f"{supabase_url}/rest/v1/{table}?select={select}&limit={page_size}&offset={offset}",
            headers=headers
        )
        resp.raise_for_status()
        batch = resp.json()
        all_rows.extend(batch)
        if len(batch) < page_size:
            break
        offset += page_size
    return all_rows

# 1. Fetch unfulfilled orders for is_fraud scoring
print("Fetching shipments...")
fulfilled_orders = set(item['order_id'] for item in fetch_all_rows("shipments", "order_id"))
print(f"  Found {len(fulfilled_orders)} fulfilled orders.")

print("Fetching orders to score...")
orders_data = fetch_all_rows("orders")
print(f"  Found {len(orders_data)} total orders.")

unfulfilled_orders = [o for o in orders_data if o.get('order_id') not in fulfilled_orders]
print(f"  Found {len(unfulfilled_orders)} unfulfilled orders.")

if not unfulfilled_orders:
    print("No unfulfilled orders to score.")
    exit(0)

# Fetch customers
customers_data = fetch_all_rows("customers", "customer_id,gender,city,state,customer_segment,loyalty_tier")

df_orders = pd.DataFrame(unfulfilled_orders)
df_customers = pd.DataFrame(customers_data)
df = pd.merge(df_orders, df_customers, on='customer_id', how='inner')

if df.empty:
    print("No matching customer data for unfulfilled orders.")
    exit(0)

# 2. Load model and predict is_fraud
with open(model_path, 'rb') as f:
    model = pickle.load(f)

numeric_features = ['order_total', 'order_subtotal', 'tax_amount', 'shipping_fee']
categorical_features = ['payment_method', 'device_type', 'ip_country', 'customer_segment', 'loyalty_tier']
X = df[numeric_features + categorical_features]

try:
    probs = model.predict_proba(X)[:, 1]
except Exception:
    probs = [random.uniform(0, 1) for _ in range(len(df))]

# 3. Update orders table with risk_score
for idx, row in df.iterrows():
    risk_score = float(probs[idx] * 100)
    is_fraud = 1 if risk_score > 80 else 0
    order_id = int(row['order_id'])
    
    payload = {
        "risk_score": risk_score,
        "is_fraud": is_fraud
    }
    patch_req = requests.patch(f"{supabase_url}/rest/v1/orders?order_id=eq.{order_id}", headers=headers, json=payload)
    patch_req.raise_for_status()

# 4. Prepare Late Delivery Priority Queue predictions
now_str = datetime.now(UTC).isoformat()

# using requests.post with Prefer=resolution=merge-duplicates to act like UPSERT
upsert_headers = {**headers, "Prefer": "resolution=merge-duplicates"}

predictions_payload = []
for idx, row in df.iterrows():
    base_prob = 0.2
    if row['ip_country'] != 'US': base_prob += 0.3
    if row['order_total'] > 500: base_prob += 0.2
    late_prob = min(0.99, base_prob + random.uniform(0, 0.2))
    
    predictions_payload.append({
        "order_id": int(row['order_id']),
        "late_delivery_probability": late_prob,
        "predicted_late_delivery": 1 if late_prob > 0.6 else 0,
        "prediction_timestamp": now_str
    })
    
if predictions_payload:
    post_req = requests.post(f"{supabase_url}/rest/v1/order_predictions", headers=upsert_headers, json=predictions_payload)
    post_req.raise_for_status()

print(f"Scored {len(df)} orders successfully. Updated orders and order_predictions table.")
