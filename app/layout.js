import { cookies } from "next/headers";
import Link from "next/link";
import { Inter } from "next/font/google";
import "./globals.css";
import { getDb } from "./lib/db";

const inter = Inter({ subsets: ["latin"] });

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
      const supabase = getDb();
      const { data: row, error } = await supabase
        .from('customers')
        .select('full_name')
        .eq('customer_id', customerId)
        .single();

      if (row) {
        customerName = row.full_name;
      }
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <html lang="en">
      <body className={`${inter.className} bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50 text-slate-800 min-h-screen antialiased animate-gradient-x`}>
        <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/40 border-b border-white/60 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col md:flex-row justify-between items-center">
            <h1 className="text-2xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-500 mb-4 md:mb-0">
              Shop ML Pipeline
            </h1>
            <nav className="flex flex-wrap gap-2 md:gap-4 text-sm font-semibold">
              <Link href="/select-customer" className="px-4 py-2 rounded-full hover:bg-blue-900/10 hover:shadow-inner transition-all duration-300 text-blue-900 border border-transparent hover:border-blue-900/10">Select Customer</Link>
              <Link href="/dashboard" className="px-4 py-2 rounded-full hover:bg-blue-900/10 hover:shadow-inner transition-all duration-300 text-blue-900 border border-transparent hover:border-blue-900/10">Dashboard</Link>
              <Link href="/place-order" className="px-4 py-2 rounded-full hover:bg-blue-900/10 hover:shadow-inner transition-all duration-300 text-blue-900 border border-transparent hover:border-blue-900/10">Place Order</Link>
              <Link href="/orders" className="px-4 py-2 rounded-full hover:bg-blue-900/10 hover:shadow-inner transition-all duration-300 text-blue-900 border border-transparent hover:border-blue-900/10">Order History</Link>
              <Link href="/warehouse/priority" className="px-4 py-2 rounded-full hover:bg-blue-900/10 hover:shadow-inner transition-all duration-300 text-blue-900 border border-transparent hover:border-blue-900/10">Priority Queue</Link>
            </nav>
          </div>
          {customerName && (
            <div className="bg-blue-600/10 text-blue-900 px-4 py-2 text-center text-xs font-bold uppercase tracking-widest border-t border-blue-600/10 backdrop-blur-md">
              Acted As: <span className="text-blue-600">{customerName}</span> (ID: {customerId})
            </div>
          )}
        </header>
        <main className="max-w-7xl mx-auto px-4 py-10 transition-all duration-500">
          {children}
        </main>
      </body>
    </html>
  );
}
