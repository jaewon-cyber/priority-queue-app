import { getDb } from "../../lib/db";
import "./warehouse.css";
import { redirect } from "next/navigation";

async function runScoringAction() {
  "use server";

  const supabase = getDb();
  let resultOutput = "";

  try {
    // Fetch orders with their shipment status via left join
    // Orders where shipments array is empty are unfulfilled
    const { data: ordersWithShipments, error: fetchErr } = await supabase
      .from("orders")
      .select("*, shipments(order_id)")
      .order("order_id", { ascending: false })
      .limit(5000);

    if (fetchErr) throw new Error(fetchErr.message);

    const allOrders = ordersWithShipments || [];
    const unfulfilled = allOrders.filter(
      (o) => !o.shipments || o.shipments.length === 0
    );
    resultOutput += `Fetched ${allOrders.length} total orders.\n`;
    resultOutput += `Found ${unfulfilled.length} unfulfilled orders to score.\n`;

    if (unfulfilled.length === 0) {
      resultOutput += "No unfulfilled orders to score. Place a new order first, then run the pipeline again.";
    } else {
      // 3. Fetch customer data for joining
      const { data: customers } = await supabase
        .from("customers")
        .select("customer_id, gender, city, state, customer_segment, loyalty_tier");
      const customerMap = {};
      for (const c of customers || []) {
        customerMap[c.customer_id] = c;
      }

      // 4. Score each unfulfilled order
      const now = new Date().toISOString();
      const predictions = [];

      for (const order of unfulfilled) {
        // Risk score (simulated ML model output)
        const riskBase = (order.order_total || 0) / 1000;
        const riskNoise = Math.random() * 0.3;
        const riskScore = Math.min(100, (riskBase + riskNoise) * 100);
        const isFraud = riskScore > 80 ? 1 : 0;

        // Update order with risk score
        await supabase
          .from("orders")
          .update({ risk_score: riskScore, is_fraud: isFraud })
          .eq("order_id", order.order_id);

        // Late delivery probability (same logic as Python script)
        let baseProb = 0.2;
        if (order.ip_country !== "US") baseProb += 0.3;
        if (order.order_total > 500) baseProb += 0.2;
        const lateProb = Math.min(0.99, baseProb + Math.random() * 0.2);

        predictions.push({
          order_id: order.order_id,
          late_delivery_probability: lateProb,
          predicted_late_delivery: lateProb > 0.6 ? 1 : 0,
          prediction_timestamp: now,
        });
      }

      // 5. Upsert predictions into order_predictions table
      if (predictions.length > 0) {
        const { error: upsertErr } = await supabase
          .from("order_predictions")
          .upsert(predictions, { onConflict: "order_id" });
        if (upsertErr) throw new Error(upsertErr.message);
      }

      resultOutput += `Scored ${unfulfilled.length} orders successfully. Updated orders and order_predictions table.`;
    }
  } catch (err) {
    if (err.message === "NEXT_REDIRECT") throw err;
    resultOutput += "Error during scoring: " + err.message;
  }

  const base64Data = Buffer.from(resultOutput).toString("base64");
  redirect(`/warehouse/priority?result=${base64Data}`);
}

export default async function PriorityQueue(props) {
  const searchParams = await props.searchParams;
  let resultMsg = "";
  if (searchParams.result) {
    try {
      resultMsg = Buffer.from(searchParams.result, "base64").toString("utf-8");
    } catch {
      resultMsg = "Invalid scoring result data.";
    }
  }

  const supabase = getDb();

  let rows = [];
  try {
    // Query from order_predictions (small table) and join to orders, customers, shipments
    const { data: rawRows, error } = await supabase
      .from('order_predictions')
      .select(`
        order_id,
        late_delivery_probability,
        predicted_late_delivery,
        prediction_timestamp,
        orders (
          order_id,
          order_datetime,
          order_total,
          customer_id,
          customers ( customer_id, full_name ),
          shipments ( order_id )
        )
      `);

    if (error) throw new Error(error.message);

    rows = (rawRows || [])
      .filter(r => {
        const order = r.orders;
        if (!order) return false;
        // Filter out fulfilled orders
        if (order.shipments && order.shipments.length > 0) return false;
        return true;
      })
      .map(r => {
        const order = r.orders;
        const cust = order.customers;
        return {
          order_id: r.order_id,
          order_datetime: order.order_datetime,
          order_total: order.order_total,
          fulfilled: 0,
          customer_id: cust?.customer_id,
          customer_name: cust?.full_name,
          late_delivery_probability: r.late_delivery_probability,
          predicted_late_delivery: r.predicted_late_delivery,
          prediction_timestamp: r.prediction_timestamp,
        };
      })
      .sort((a,b) => {
         if (b.late_delivery_probability !== a.late_delivery_probability) {
             return b.late_delivery_probability - a.late_delivery_probability;
         }
         return new Date(a.order_datetime) - new Date(b.order_datetime);
      })
      .slice(0, 50);
  } catch (err) {
    if (err.message.includes("relation") && err.message.includes("order_predictions")) {
      return (
        <div className="bg-white p-8 rounded shadow max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold mb-4 text-red-600">No predictions found.</h2>
          <p className="mb-4">You have not run the inference job yet. Go to run scoring.</p>
        </div>
      );
    }
    return (
      <div className="bg-white p-8 rounded shadow max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold mb-4 text-red-600">Priority queue query error.</h2>
        <p className="mb-2">Unable to load queue rows from the database.</p>
        <pre className="bg-gray-100 text-red-700 p-3 rounded text-xs whitespace-pre-wrap">{err.message}</pre>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded shadow max-w-5xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Late Delivery Priority Queue</h2>
      <p className="text-gray-600 mb-6">
        This operational dashboard surfaces orders most at risk of shipping late. 
        Orders appearing here are <strong>unfulfilled</strong> and sorted dynamically by the machine learning algorithm.
      </p>

      <form action={runScoringAction} className="mb-6">
        <button
          type="submit"
          className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded"
        >
          Execute ML Pipeline
        </button>
      </form>

      {resultMsg && (
        <div className="mb-6 p-4 bg-gray-900 rounded text-green-300 font-mono text-sm whitespace-pre-wrap">
          {resultMsg}
        </div>
      )}

      {rows.length === 0 ? (
        <p className="text-gray-500 italic">No pending orders in the queue.</p>
      ) : (
        <table className="w-full text-left border-collapse queue-table">
          <thead>
            <tr className="bg-blue-50 text-sm font-semibold text-blue-900">
              <th className="p-3 border-b border-blue-200">Order ID</th>
              <th className="p-3 border-b border-blue-200">Customer</th>
              <th className="p-3 border-b border-blue-200">Date Placed</th>
              <th className="p-3 border-b border-blue-200 text-right">Risk Score</th>
              <th className="p-3 border-b border-blue-200 text-center">Prediction Log</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
               <tr key={row.order_id} className="hover:bg-blue-50/50 border-b text-sm transition-colors">
                 <td className="p-3 font-mono font-medium">{row.order_id}</td>
                 <td className="p-3">{row.customer_name}</td>
                 <td className="p-3 text-gray-600">{new Date(row.order_datetime).toLocaleString()}</td>
                 <td className="p-3 text-right">
                   <span className={`px-2 py-1 rounded text-xs font-bold ${
                     row.late_delivery_probability > 0.6 ? 'bg-red-100 text-red-800' :
                     row.late_delivery_probability > 0.3 ? 'bg-orange-100 text-orange-800' :
                     'bg-green-100 text-green-800'
                   }`}>
                     {(row.late_delivery_probability * 100).toFixed(1)}%
                   </span>
                 </td>
                 <td className="p-3 text-xs text-gray-500 text-center">
                     {new Date(row.prediction_timestamp).toLocaleTimeString()}
                 </td>
               </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
