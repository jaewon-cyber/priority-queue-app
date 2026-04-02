import { getDb } from "../../lib/db";
import "./warehouse.css";
import { redirect } from "next/navigation";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";

const execAsync = promisify(exec);

async function runScoringAction() {
  "use server";

  const projectRoot = process.cwd();
  const inferenceScript = path.join(projectRoot, "jobs", "run_inference.py");

  let resultOutput = "";
  try {
    const { stdout, stderr } = await execAsync(`python "${inferenceScript}"`, {
      cwd: projectRoot,
      timeout: 30000,
    });
    resultOutput = stdout + (stderr ? "\nErrors:\n" + stderr : "");
  } catch (err) {
    resultOutput = "Error executing scoring: " + err.message;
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

  const db = getDb();

  // Try parsing the query but if predictions table doesn't exist yet, handle gracefully.
  let rows = [];
  try {
    rows = db.prepare(`
      SELECT
        o.order_id,
        o.order_datetime,
        o.order_total,
        (CASE WHEN EXISTS (SELECT 1 FROM shipments s WHERE s.order_id = o.order_id) THEN 1 ELSE 0 END) AS fulfilled,
        c.customer_id,
        c.full_name AS customer_name,
        p.late_delivery_probability,
        p.predicted_late_delivery,
        p.prediction_timestamp
      FROM orders o
      JOIN customers c ON c.customer_id = o.customer_id
      JOIN order_predictions p ON p.order_id = o.order_id
      WHERE o.order_id NOT IN (SELECT order_id FROM shipments)
      ORDER BY p.late_delivery_probability DESC, o.order_datetime ASC
      LIMIT 50;
    `).all();
  } catch (err) {
    if (err.message.includes("no such table: order_predictions")) {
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
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded"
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
            <tr className="bg-indigo-50 text-sm font-semibold text-indigo-900">
              <th className="p-3 border-b border-indigo-200">Order ID</th>
              <th className="p-3 border-b border-indigo-200">Customer</th>
              <th className="p-3 border-b border-indigo-200">Date Placed</th>
              <th className="p-3 border-b border-indigo-200 text-right">Risk Score</th>
              <th className="p-3 border-b border-indigo-200 text-center">Prediction Log</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
               <tr key={row.order_id} className="hover:bg-indigo-50/50 border-b text-sm transition-colors">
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
                    {new Date(row.prediction_timestamp + "Z").toLocaleTimeString()}
                 </td>
               </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
