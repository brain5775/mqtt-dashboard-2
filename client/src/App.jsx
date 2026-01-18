import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { useState } from 'react';
import Dashboard from './pages/Dashboard';
import Device from './pages/Device';
import HistoryLog from './pages/HistoryLog';
import ReportLog from './pages/ReportLog';
import Settings from './pages/Settings';

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <Router>
      <div className="flex flex-col md:flex-row min-h-screen bg-gray-100">
        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden fixed top-4 left-4 z-50 bg-blue-600 text-white p-2 rounded-lg shadow-lg"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {mobileMenuOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>

        {/* Sidebar Navigation */}
        <nav className={`bg-blue-600 w-64 p-4 fixed md:static inset-y-0 left-0 transform ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-transform duration-300 ease-in-out z-40`}>
          <div className="flex items-center mb-4">
            <svg className="w-8 h-8 text-white mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 5a2 2 0 012-2h8a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zM10 8a1 1 0 100 2 1 1 0 000-2z"/>
              <path d="M8 2a1 1 0 00-1 1v1H6a1 1 0 000 2h1v1a1 1 0 102 0V6h1a1 1 0 100-2h-1V3a1 1 0 00-1-1z"/>
            </svg>
            <h1 className="text-white text-xl font-bold">JJTech MQTT</h1>
          </div>
          <ul className="space-y-2">
            <li>
              <Link 
                to="/" 
                className="block text-white hover:text-blue-200 py-2 px-4 rounded"
                onClick={() => setMobileMenuOpen(false)}
              >
                Dashboard
              </Link>
            </li>
            <li>
              <Link 
                to="/device" 
                className="block text-white hover:text-blue-200 py-2 px-4 rounded"
                onClick={() => setMobileMenuOpen(false)}
              >
                Device
              </Link>
            </li>
            <li>
              <Link 
                to="/history" 
                className="block text-white hover:text-blue-200 py-2 px-4 rounded"
                onClick={() => setMobileMenuOpen(false)}
              >
                History Log
              </Link>
            </li>
            <li>
              <Link 
                to="/report" 
                className="block text-white hover:text-blue-200 py-2 px-4 rounded"
                onClick={() => setMobileMenuOpen(false)}
              >
                Report Log
              </Link>
            </li>
            <li>
              <Link 
                to="/settings" 
                className="block text-white hover:text-blue-200 py-2 px-4 rounded"
                onClick={() => setMobileMenuOpen(false)}
              >
                Settings
              </Link>
            </li>
          </ul>
        </nav>

        {/* Overlay for mobile menu */}
        {mobileMenuOpen && (
          <div
            className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 pt-16 md:pt-4">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/device" element={<Device />} />
            <Route path="/history" element={<HistoryLog />} />
            <Route path="/report" element={<ReportLog />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
