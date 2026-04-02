import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../lib/db";

async function selectCustomerAction(formData) {
  "use server";
  const customerId = formData.get("customerId");
  if (customerId) {
    const cookieStore = await cookies();
    cookieStore.set("customerId", customerId, { path: "/", maxAge: 86400 * 30 });
    redirect("/dashboard");
  }
}

export default async function SelectCustomer() {
  const supabase = getDb();
  const { data: customers } = await supabase.from('customers').select('customer_id, full_name, email').limit(100);

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded shadow">
      <h2 className="text-2xl font-bold mb-6">Select a Customer</h2>
      <form action={selectCustomerAction}>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2">Customer Context</label>
          <select 
            name="customerId" 
            className="w-full border p-2 rounded focus:outline-none focus:ring bg-gray-50 text-black"
            required
          >
            <option value="">-- Choose a customer --</option>
            {customers.map((c) => (
               <option key={c.customer_id} value={c.customer_id}>
                 {c.full_name} ({c.email})
               </option>
            ))}
          </select>
        </div>
        <button type="submit" className="w-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded">
          Act As Customer
        </button>
      </form>
    </div>
  );
}
