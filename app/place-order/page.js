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

  const supabase = getDb();
  const { data: product, error: productErr } = await supabase.from('products').select('price').eq('product_id', productId).single();
  console.log("Product lookup:", product, productErr);
  if (!product) return;

  const orderTotal = product.price * quantity;
  const now = new Date().toISOString();

  // sequential inserts
  const { data: order, error: orderErr } = await supabase.from('orders').insert({
      customer_id: parseInt(customerId, 10),
      order_datetime: now,
      order_total: orderTotal,
      order_subtotal: orderTotal,
      tax_amount: 0,
      shipping_fee: 0,
      payment_method: 'card',
      device_type: 'desktop',
      ip_country: 'US',
      risk_score: 50.0
  }).select('order_id').single();

  console.log("Order insert result:", order, "Error:", orderErr);

  if (order) {
    const { error: itemErr } = await supabase.from('order_items').insert({
        order_id: order.order_id,
        product_id: productId,
        quantity: quantity,
        unit_price: product.price,
        line_total: orderTotal
    });
    console.log("Order item insert error:", itemErr);
  }
  redirect("/orders");
}

export default async function PlaceOrder() {
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  if (!customerId) redirect("/select-customer");

  const supabase = getDb();
  const { data: products } = await supabase.from('products').select('product_id, product_name, price').limit(50);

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
        <button type="submit" className="w-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded">
          Submit Order
        </button>
      </form>
    </div>
  );
}
