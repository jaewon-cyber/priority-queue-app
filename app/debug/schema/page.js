export default function SchemaDebugPage() {
  return (
    <div className="bg-white p-8 rounded shadow max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Database Schema Inspector</h2>
      <p className="mb-6 text-gray-600">
        The database "brain" has successfully been migrated to <strong>Supabase</strong>!
      </p>
      
      <div className="bg-blue-50 p-4 rounded border border-blue-100 mb-6">
        <p className="text-blue-800">
          The SQLite `PRAGMA` debug queries are no longer available. Please log into your Supabase Dashboard to view the live schema mapping and Postgres tables.
        </p>
      </div>

      <a href="https://app.supabase.com/" target="_blank" rel="noopener noreferrer" className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded inline-block">
        Open Supabase Dashboard
      </a>
    </div>
  );
}
