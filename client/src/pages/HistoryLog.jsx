import { useState, useEffect } from 'react';

function HistoryLog() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    fetch('/logs')
      .then(res => res.json())
      .then(data => setLogs(data))
      .catch(err => console.error('Error fetching logs:', err));
  }, []);

  return (
    <div className="w-full">
      <h2 className="text-xl sm:text-2xl font-bold mb-4">History Log</h2>
      <div className="bg-white p-4 sm:p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Message History</h3>
        <div className="overflow-x-auto">
          <div className="max-h-96 overflow-y-auto border rounded p-2 sm:p-4 min-w-[300px]">
            {logs.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No logs available</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="mb-2 p-2 sm:p-3 bg-gray-50 rounded hover:bg-gray-100 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                    <span className="text-xs sm:text-sm text-gray-500 font-medium">{log.timestamp}</span>
                    <span className="font-semibold text-sm sm:text-base text-blue-600">{log.topic}:</span>
                    <span className="text-sm sm:text-base break-words">{log.message}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default HistoryLog;
