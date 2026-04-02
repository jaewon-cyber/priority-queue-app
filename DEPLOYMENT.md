# Deployment Guide (Vercel + Future Supabase)

This project is currently a Next.js app with a local SQLite database (`shop.db`) and Python-based ML inference.

## 1) Local Prerequisites

- Node.js 20+ and npm
- Python 3.10+
- Project root contains:
  - `shop.db`
  - `ml/model.pkl`

## 2) Local Setup

1. Install JavaScript dependencies:
   ```bash
   npm install
   ```
2. Create and activate Python virtual environment:
   - Windows PowerShell:
     ```powershell
     python -m venv .venv
     .venv\Scripts\Activate.ps1
     ```
3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## 3) Test the End-to-End ML Flow

1. Select a customer on `/select-customer`.
2. Place one or more orders on `/place-order`.
3. Go to `/warehouse/priority`.
4. Click **Execute ML Pipeline**.
5. Confirm rows appear in the priority table.

If rows do not appear:
- Verify unfulfilled orders exist in `orders` that are not in `shipments`.
- Re-run pipeline from the Priority Queue button.

## 4) Vercel Deployment (Current SQLite Version)

You can deploy the app, but note these caveats:

- `shop.db` on Vercel is effectively read-only unless copied to `/tmp`.
- This app already includes a `/tmp` fallback in `app/lib/db.js`.
- Python execution from server actions is not a reliable production pattern on Vercel.

### Steps

1. Push repo to GitHub.
2. Import project in Vercel.
3. Framework preset: Next.js.
4. Build command: `npm run build`.
5. Output: default Next.js output.
6. Deploy.

## 5) Recommended Production Direction (Supabase)

For assignment-quality production deployment, migrate from SQLite to Supabase Postgres:

1. Create Supabase project.
2. Recreate tables (`customers`, `orders`, `order_items`, `shipments`, `products`, `order_predictions`).
3. Replace direct SQLite queries in server components/actions with Supabase queries.
4. Move ML scoring to a separate job runner (scheduled worker/cron), writing predictions back to Supabase.
5. Configure environment variables in Vercel:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only)

## 6) Suggested Submission Notes

When you submit:
- Include your live app URL.
- Mention that scoring is triggered from the Priority Queue page.
- Include your CRISP-DM notebook (`ml/ml_pipeline.ipynb`).
