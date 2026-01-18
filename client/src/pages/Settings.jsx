import { useState, useEffect } from 'react';

function Settings() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch('/get-credentials')
      .then(res => res.json())
      .then(data => {
        setUsername(data.username);
        setPassword(data.password);
      })
      .catch(err => console.error('Error fetching credentials:', err));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/set-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      setMessage(data.message);
    } catch (error) {
      setMessage('Error updating credentials');
    }
  };

  return (
    <div className="w-full">
      <h2 className="text-xl sm:text-2xl font-bold mb-4">Settings</h2>
      <div className="bg-white p-4 sm:p-6 rounded-lg shadow max-w-md w-full mx-auto">
        <h3 className="text-lg font-semibold mb-4">Set MQTT Credentials</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-700 mb-2 text-sm sm:text-base">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 sm:px-4 sm:py-2 border rounded text-sm sm:text-base"
              required
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-2 text-sm sm:text-base">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 sm:px-4 sm:py-2 border rounded text-sm sm:text-base"
              required
            />
          </div>
          <button 
            type="submit" 
            className="w-full bg-blue-600 text-white px-4 py-2 sm:px-6 sm:py-3 rounded hover:bg-blue-700 transition-colors text-sm sm:text-base font-semibold"
          >
            Update Credentials
          </button>
        </form>
        {message && (
          <p className={`mt-4 text-center text-sm sm:text-base ${
            message.includes('Error') ? 'text-red-600' : 'text-green-600'
          }`}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

export default Settings;
