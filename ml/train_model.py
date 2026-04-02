import pandas as pd
import numpy as np
import pickle
import os
import requests
from dotenv import load_dotenv
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer

# Load environment variables
load_dotenv('.env.local')
supabase_url = os.getenv('SUPABASE_URL')
supabase_key = os.getenv('SUPABASE_ANON_KEY')

if not supabase_url or not supabase_key:
    print("Error: Supabase config not found.")
    exit(1)

headers = {
    "apikey": supabase_key,
    "Authorization": f"Bearer {supabase_key}"
}

# Ensure directories exist
os.makedirs('ml', exist_ok=True)

# Fetch orders using REST API
print("Fetching data from Supabase...")
o_resp = requests.get(f"{supabase_url}/rest/v1/orders?select=*", headers=headers)
o_resp.raise_for_status()
df_orders = pd.DataFrame(o_resp.json())

c_resp = requests.get(f"{supabase_url}/rest/v1/customers?select=customer_id,gender,city,state,customer_segment,loyalty_tier", headers=headers)
c_resp.raise_for_status()
df_customers = pd.DataFrame(c_resp.json())

# Join tables
df = pd.merge(df_orders, df_customers, on='customer_id', how='inner')

# Simple training for is_fraud
target = 'is_fraud'
numeric_features = ['order_total', 'order_subtotal', 'tax_amount', 'shipping_fee']
categorical_features = ['payment_method', 'device_type', 'ip_country', 'customer_segment', 'loyalty_tier']

# Clean up any NaN in target
df = df.dropna(subset=[target])

X = df[numeric_features + categorical_features]
y = df[target]

preprocessor = ColumnTransformer(
    transformers=[
        ('num', Pipeline(steps=[
            ('imputer', SimpleImputer(strategy='median')),
            ('scaler', StandardScaler())
        ]), numeric_features),
        ('cat', Pipeline(steps=[
            ('imputer', SimpleImputer(strategy='constant', fill_value='missing')),
            ('onehot', OneHotEncoder(handle_unknown='ignore'))
        ]), categorical_features)
    ])

model = Pipeline(steps=[('preprocessor', preprocessor),
                      ('classifier', RandomForestClassifier(n_estimators=50, random_state=42))])

model.fit(X, y)

# Save model
with open('ml/model.pkl', 'wb') as f:
    pickle.dump(model, f)
print("Saved ml/model.pkl")

