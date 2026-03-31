import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../lib/db";
import Link from "next/link";

export default async function Orders() {
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  if (!customerId) redirect("/select-customer");

  const db = getDb();
  const orders = db.prepare(`
    SELECT 
      o.order_id, 
      o.order_datetime, 
      o.order_total,
      (CASE WHEN EXISTS (SELECT 1 FROM shipments s WHERE s.order_id = o.order_id) THEN 1 ELSE 0 END) AS fulfilled
    FROM orders o
    WHERE o.customer_id = ?
    ORDER BY o.order_datetime DESC
  `).all(customerId);

  return (
    <div className="bg-white p-8 rounded shadow max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Order History</h2>
      {orders.length === 0 ? (
        <p className="text-gray-500 italic">No orders yet.</p>
      ) : (
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100 text-sm font-semibold text-gray-700">
              <th className="p-3 border-b">Order ID</th>
              <th className="p-3 border-b">Date</th>
              <th className="p-3 border-b">Total Value</th>
              <th className="p-3 border-b">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
               <tr key={o.order_id} className="hover:bg-gray-50 border-b text-sm">
                 <td className="p-3">
                   <Link href={`/orders/${o.order_id}`} className="text-indigo-600 hover:underline">
                     {o.order_id}
                   </Link>
                 </td>
                 <td className="p-3">{new Date(o.order_datetime).toLocaleString()}</td>
                 <td className="p-3">${o.order_total?.toFixed(2)}</td>
                 <td className="p-3">
                   {o.fulfilled ? (
                     <span className="text-green-700 bg-green-100 px-2 py-1 rounded text-xs">Fulfilled</span>
                   ) : (
                     <span className="text-yellow-700 bg-yellow-100 px-2 py-1 rounded text-xs">Processing</span>
                   )}
                 </td>
               </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
