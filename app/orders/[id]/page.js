import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../../lib/db";
import Link from "next/link";

export default async function OrderDetail(props) {
  const params = await props.params;
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  if (!customerId) redirect("/select-customer");

  const supabase = getDb();
  const orderId = Number(params.id);

  const { data: rawLines } = await supabase
    .from('order_items')
    .select('quantity, unit_price, line_total, products(product_name)')
    .eq('order_id', orderId);

  const lines = (rawLines || []).map(l => ({
     product_name: l.products?.product_name,
     quantity: l.quantity,
     unit_price: l.unit_price,
     line_total: l.line_total
  }));

  return (
    <div className="bg-white p-8 rounded shadow max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Order #{orderId} Detail</h2>
        <Link href="/orders" className="text-sm text-blue-600 hover:underline">
          &larr; Back to Orders
        </Link>
      </div>

      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-100 text-sm font-semibold text-gray-700">
            <th className="p-3 border-b">Product</th>
            <th className="p-3 border-b">Quantity</th>
            <th className="p-3 border-b">Unit Price</th>
            <th className="p-3 border-b">Line Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
             <tr key={i} className="hover:bg-gray-50 border-b text-sm">
               <td className="p-3">{l.product_name}</td>
               <td className="p-3">{l.quantity}</td>
               <td className="p-3">${l.unit_price?.toFixed(2)}</td>
               <td className="p-3">${l.line_total?.toFixed(2)}</td>
             </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
