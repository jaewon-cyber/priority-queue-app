import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../lib/db";
import Link from "next/link";

export default async function Dashboard() {
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  if (!customerId) redirect("/select-customer");

  const db = getDb();
  const customer = db.prepare("SELECT first_name, last_name, email FROM customers WHERE customer_id = ?").get(customerId);
  
  if (!customer) {
    return <div>Customer not found in DB.</div>;
  }

  // Get total orders and spend
  const stats = db.prepare("SELECT count(order_id) as total_orders, sum(order_total) as total_spend FROM orders WHERE customer_id = ?").get(customerId);
  const recentOrders = db.prepare(`
    SELECT 
      o.order_id, o.order_datetime, o.order_total,
      (CASE WHEN EXISTS (SELECT 1 FROM shipments s WHERE s.order_id = o.order_id) THEN 1 ELSE 0 END) AS fulfilled
    FROM orders o 
    WHERE customer_id = ? 
    ORDER BY order_datetime DESC LIMIT 5
  `).all(customerId);

  return (
    <div className="bg-white p-8 rounded shadow max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">{customer.first_name} {customer.last_name} Dashboard</h2>
      <p className="text-gray-500 mb-6">{customer.email}</p>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-indigo-50 p-4 rounded text-center border border-indigo-100">
          <p className="text-sm font-semibold text-indigo-800 uppercase">Total Orders</p>
          <p className="text-3xl font-bold text-indigo-900">{stats.total_orders}</p>
        </div>
        <div className="bg-green-50 p-4 rounded text-center border border-green-100">
          <p className="text-sm font-semibold text-green-800 uppercase">Total Spend</p>
          <p className="text-3xl font-bold text-green-900">${(stats.total_spend || 0).toFixed(2)}</p>
        </div>
      </div>

      <h3 className="text-lg font-semibold mb-4 text-gray-800">5 Most Recent Orders</h3>
      {recentOrders.length === 0 ? (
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
            {recentOrders.map((o) => (
               <tr key={o.order_id} className="hover:bg-gray-50 border-b text-sm">
                 <td className="p-3"><Link href={`/orders/${o.order_id}`} className="text-indigo-600 hover:underline">{o.order_id}</Link></td>
                 <td className="p-3">{new Date(o.order_datetime).toLocaleString()}</td>
                 <td className="p-3">${o.order_total?.toFixed(2)}</td>
                 <td className="p-3">
                   {o.fulfilled ? (
                     <span className="text-green-700 bg-green-100 px-2 py-1 rounded text-xs">Fulfilled</span>
                   ) : (
                     <span className="text-yellow-700 bg-yellow-100 px-2 py-1 rounded text-xs">Unfulfilled</span>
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
