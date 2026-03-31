# Vibe Code Priority Queue Application

This project is a complete Vibe Coded application for the Late Delivery Operations dashboard.

## Setup Instructions

1. Ensure the Python machine learning pipeline is initialized by ensuring `jobs/` and the actual `shop.db` are strictly defined inside the root directory one level up from `priority-queue-app`.
2. Install Javascript dependencies:
   ```bash
   npm install
   ```
3. Run the development environment:
   ```bash
   npm run dev
   ```
4. Access the web dashboard locally at `http://localhost:3000`.

## Manual QA Testing Checklist

Please execute this process manually to ensure everything connects effectively.

- [ ] **Data Debug**: Navigate securely to `/debug/schema` and ensure all rows (especially `customers` and `shipments`) render correctly straight from `shop.db`.
- [ ] **Customer Persona Login**: Open the root App, and use the "Select Customer" page to explicitly set a tracking cookie for your Persona.
- [ ] **Generate Live Order Data**: Navigate to the "Place Order" module. Select a sample `product` and specific quantity, and press Submit. This simulates placing a live cart order into the SQLite database.
- [ ] **Review Dashboard**: Bounce back to "Order History" or the custom "Dashboard" to visually verify that the newly mapped `order_total` and "Unfulfilled" statuses render accurately.
- [ ] **Perform Python Scoring Automation**: Without the frontend recalculating algorithms natively, dive to the "Run Scoring" page. Click "Execute ML Pipeline" to asynchronously spin up the Python `jobs/run_inference.py`. Verify you see a `Success` message returning probabilities!
- [ ] **Operations Check**: Head back to the **Priority Queue** tab. Watch the application intuitively stack the freshly processed `unfulfilled` order onto your table, mapping heavily based on algorithmic risk evaluations.
