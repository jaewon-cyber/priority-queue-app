import { cookies } from "next/headers";
import Link from "next/link";
import "./globals.css";
import { getDb } from "./lib/db";

export const metadata = {
  title: "Priority Queue App",
  description: "Vibe Code Student Project",
};

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const customerId = cookieStore.get("customerId")?.value;
  let customerName = null;

  if (customerId) {
    try {
      const db = getDb();
      const row = db.prepare("SELECT first_name, last_name FROM customers WHERE customer_id = ?").get(customerId);
      if (row) {
        customerName = `${row.first_name} ${row.last_name}`;
      }
    } catch(e) {
      console.error(e);
    }
  }

  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 min-h-screen">
        <header className="bg-indigo-600 text-white shadow-md">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center">
            <h1 className="text-xl font-bold mb-4 md:mb-0">Shop ML Pipeline</h1>
            <nav className="flex flex-wrap gap-4 text-sm font-medium">
              <Link href="/select-customer" className="hover:underline">Select Customer</Link>
              <Link href="/dashboard" className="hover:underline">Dashboard</Link>
              <Link href="/place-order" className="hover:underline">Place Order</Link>
              <Link href="/orders" className="hover:underline">Order History</Link>
              <Link href="/warehouse/priority" className="hover:underline">Priority Queue</Link>
              <Link href="/scoring" className="hover:underline">Run Scoring</Link>
            </nav>
          </div>
          {customerName && (
            <div className="bg-indigo-800 text-indigo-100 px-4 py-2 text-center text-xs font-semibold uppercase tracking-wider">
              Acted As: {customerName} (ID: {customerId})
            </div>
          )}
        </header>
        <main className="max-w-7xl mx-auto px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
