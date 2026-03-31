import { getDb } from "../../lib/db";

export default function SchemaDebugPage() {
  let tables = [];
  let schemaInfo = {};
  
  try {
    const db = getDb();
    
    // Get all tables
    const tableStmt = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
    tables = tableStmt.all().map(t => t.name);

    // Get schema info for each table
    tables.forEach(table => {
      const pragmaStmt = db.prepare(`PRAGMA table_info(${table})`);
      schemaInfo[table] = pragmaStmt.all();
    });

  } catch (err) {
    return (
      <div className="p-8 max-w-4xl mx-auto rounded bg-red-50 text-red-900 shadow">
        <h2 className="text-2xl font-bold mb-4">Database Error</h2>
        <p>{err.message}</p>
        <p className="mt-2 text-sm opacity-80">Ensure `shop.db` exists at the root folder.</p>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded shadow max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Database Schema Inspector</h2>
      <p className="mb-6 text-gray-600">
        Reviewing actual columns in <strong>shop.db</strong>.
      </p>

      {tables.length === 0 ? (
        <p>No tables found.</p>
      ) : (
        <div className="space-y-8">
          {tables.map(table => (
            <div key={table} className="border border-gray-200 rounded overflow-hidden">
              <div className="bg-gray-100 px-4 py-2 font-mono font-bold text-gray-800">
                {table}
              </div>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-gray-50 text-gray-600 border-b">
                    <th className="px-4 py-2 w-1/3">Column Name</th>
                    <th className="px-4 py-2 w-1/3">Data Type</th>
                    <th className="px-4 py-2">Primary Key</th>
                  </tr>
                </thead>
                <tbody>
                  {schemaInfo[table].map(col => (
                    <tr key={col.cid} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="px-4 py-2 font-mono text-indigo-700">{col.name}</td>
                      <td className="px-4 py-2 text-gray-500">{col.type}</td>
                      <td className="px-4 py-2 text-gray-400">{col.pk ? 'Yes' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
