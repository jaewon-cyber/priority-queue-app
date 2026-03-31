import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../lib/db";

async function placeOrderAction(formData) {
  "use server";
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  if (!customerId) return redirect("/select-customer");

  const productId = parseInt(formData.get("productId"), 10);
  const quantity = parseInt(formData.get("quantity"), 10);

  if (!productId || !quantity || quantity < 1) return;

  const db = getDb();
  const product = db.prepare("SELECT price FROM products WHERE product_id = ?").get(productId);
  if (!product) return;

  const orderTotal = product.price * quantity;
  const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

  // use a transaction
  const insertOrder = db.transaction(() => {
    const orderStmt = db.prepare(`
      INSERT INTO orders (customer_id, order_datetime, order_total, order_subtotal, tax_amount, shipping_fee, payment_method, device_type, ip_country, risk_score)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const info = orderStmt.run(customerId, now, orderTotal, orderTotal, 0, 0, 'card', 'desktop', 'US', 50.0);
    const orderId = info.lastInsertRowid;

    const itemStmt = db.prepare(`
      INSERT INTO order_items (order_id, product_id, quantity, unit_price, line_total)
      VALUES (?, ?, ?, ?, ?)
    `);
    itemStmt.run(orderId, productId, quantity, product.price, orderTotal);
  });

  insertOrder();
  redirect("/orders");
}

export default async function PlaceOrder() {
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  if (!customerId) redirect("/select-customer");

  const db = getDb();
  const products = db.prepare("SELECT product_id, product_name, price FROM products LIMIT 50").all();

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded shadow">
      <h2 className="text-2xl font-bold mb-6">Place a New Order</h2>
      <form action={placeOrderAction}>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">Select Product</label>
          <select name="productId" className="w-full border p-2 rounded focus:outline-none focus:ring bg-gray-50 text-black" required>
            <option value="">-- Choose a Product --</option>
            {products.map(p => (
              <option key={p.product_id} value={p.product_id}>
                {p.product_name} - ${p.price.toFixed(2)}
              </option>
            ))}
          </select>
        </div>
        <div className="mb-6">
          <label className="block text-gray-700 text-sm font-bold mb-2">Quantity</label>
          <input type="number" name="quantity" defaultValue={1} min={1} required className="w-full border p-2 rounded focus:outline-none focus:ring bg-gray-50 text-black" />
        </div>
        <button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
          Submit Order
        </button>
      </form>
    </div>
  );
}
