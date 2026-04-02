import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../lib/db";
import Link from "next/link";

export default async function Dashboard() {
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  if (!customerId) redirect("/select-customer");

  const supabase = getDb();
  const { data: customer } = await supabase.from('customers').select('full_name, email').eq('customer_id', customerId).single();
  
  if (!customer) {
    return <div>Customer not found in DB.</div>;
  }

  // Get total orders and spend
  const { data: allOrders } = await supabase.from('orders').select('order_total').eq('customer_id', customerId);
  const total_orders = allOrders ? allOrders.length : 0;
  const total_spend = allOrders ? allOrders.reduce((sum, o) => sum + o.order_total, 0) : 0;
  const stats = { total_orders, total_spend };

  const { data: rawRecent } = await supabase
    .from('orders')
    .select('order_id, order_datetime, order_total, shipments(order_id)')
    .eq('customer_id', customerId)
    .order('order_datetime', { ascending: false })
    .limit(5);

  const recentOrders = (rawRecent || []).map(o => ({
     order_id: o.order_id,
     order_datetime: o.order_datetime,
     order_total: o.order_total,
     fulfilled: o.shipments && o.shipments.length > 0 ? 1 : 0
  }));

  return (
    <div className="bg-white p-8 rounded shadow max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">{customer.full_name} Dashboard</h2>
      <p className="text-gray-500 mb-6">{customer.email}</p>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="bg-blue-50 p-4 rounded text-center border border-blue-100">
          <p className="text-sm font-semibold text-blue-800 uppercase">Total Orders</p>
          <p className="text-3xl font-bold text-blue-900">{stats.total_orders}</p>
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
                 <td className="p-3"><Link href={`/orders/${o.order_id}`} className="text-blue-600 hover:underline">{o.order_id}</Link></td>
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
