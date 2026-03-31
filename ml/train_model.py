import sqlite3
import pandas as pd
import numpy as np
import pickle
import os
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer

# Ensure directories exist
os.makedirs('ml', exist_ok=True)

# Load data - robust path
db_path = 'shop.db'
if not os.path.exists(db_path):
    print(f"Error: {db_path} not found.")
    exit(1)

conn = sqlite3.connect(db_path)
query = """
SELECT 
    o.*, 
    c.gender, c.city, c.state, c.customer_segment, c.loyalty_tier
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
"""
df = pd.read_sql(query, conn)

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

# Prepare order_predictions table for Warehouse UI
conn.execute("DROP TABLE IF EXISTS order_predictions")
conn.execute("""
CREATE TABLE order_predictions (
    order_id INTEGER PRIMARY KEY,
    late_delivery_probability REAL,
    predicted_late_delivery INTEGER,
    prediction_timestamp TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(order_id)
)
""")
conn.commit()
print("Created order_predictions table for warehouse queue.")
conn.close()
