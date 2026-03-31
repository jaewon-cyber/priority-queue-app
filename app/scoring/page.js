import { redirect } from "next/navigation";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";

const execAsync = promisify(exec);

async function runScoringAction() {
  "use server";
  
  // Resolve paths robustly across OS.
  const projectRoot = path.resolve(process.cwd(), "..");
  const inferenceScript = path.join(projectRoot, "jobs", "run_inference.py");
  
  let resultOutput = "";
  try {
    const { stdout, stderr } = await execAsync(`python "${inferenceScript}"`, {
      cwd: projectRoot,
      timeout: 30000 
    });
    resultOutput = stdout + (stderr ? "\nErrors:\n" + stderr : "");
  } catch (err) {
    resultOutput = "Error executing scoring: " + err.message;
  }
  
  // Using query params to flash message since this is simple
  const base64Data = Buffer.from(resultOutput).toString("base64");
  redirect(`/scoring?result=${base64Data}`);
}

export default async function ScoringPage(props) {
  const searchParams = await props.searchParams;
  let resultMsg = "";
  if (searchParams.result) {
    try {
      resultMsg = Buffer.from(searchParams.result, "base64").toString("utf-8");
    } catch (e) {
      resultMsg = "Invalid result data.";
    }
  }

  return (
    <div className="bg-white p-8 rounded shadow max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Run ML Scoring Endpoint</h2>
      <p className="text-gray-600 mb-6 font-medium">
        This triggers <code className="bg-slate-100 p-1 rounded">python jobs/run_inference.py</code> natively 
        to evaluate all unfulfilled orders and update the database with fresh predictions.
      </p>

      <form action={runScoringAction}>
        <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded mb-6">
          Execute ML Pipeline
        </button>
      </form>

      {resultMsg && (
        <div className="mt-6 p-4 bg-gray-900 rounded text-green-300 font-mono text-sm whitespace-pre-wrap">
          {resultMsg}
        </div>
      )}
    </div>
  );
}
