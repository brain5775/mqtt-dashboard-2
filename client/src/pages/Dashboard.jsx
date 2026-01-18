import { useState, useEffect } from 'react';
import io from 'socket.io-client';

const socket = io();

function Dashboard() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [controlMode, setControlMode] = useState('LOCAL');
  const [motorStatus, setMotorStatus] = useState({ buka: false, tutup: false });
  const [gatePosition, setGatePosition] = useState(0);
  const [setPoint, setSetPoint] = useState(0);
  const [autoInput, setAutoInput] = useState(0);
  const [serverStatus, setServerStatus] = useState(true); // Start as true, will update based on connection
  const [faultValue, setFaultValue] = useState(0);

  // Helper function to publish MQTT messages
  const publishMQTT = async (topic, message) => {
    try {
      const response = await fetch('/mqtt/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ topic, message }),
      });
      const data = await response.json();
      if (!data.success) {
        console.error('Failed to publish MQTT message:', data.message);
      }
    } catch (error) {
      console.error('Error publishing MQTT message:', error);
    }
  };

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Listen to MQTT messages and socket connection status
  useEffect(() => {
    // Connection status
    socket.on('connect', () => {
      console.log('Connected to server');
      setServerStatus(true);
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from server');
      setServerStatus(false);
    });

    // Listen to MQTT messages
    socket.on('mqttMessage', (data) => {
      const { topic, message } = data;
      console.log('MQTT Message received:', topic, message);

      // Parse MQTT messages and update state based on topic
      try {
        const value = parseFloat(message);
        
        // Handle different topics
        if (topic.includes('control/mode')) {
          setControlMode(message);
        } else if (topic.includes('motor/buka')) {
          setMotorStatus(prev => ({ ...prev, buka: message === '1' || message === 'true' || value === 1 }));
        } else if (topic.includes('motor/tutup')) {
          setMotorStatus(prev => ({ ...prev, tutup: message === '1' || message === 'true' || value === 1 }));
        } else if (topic.includes('gate/position') || topic.includes('position')) {
          if (!isNaN(value)) {
            setGatePosition(Math.max(0, Math.min(100, value)));
          }
        } else if (topic.includes('setpoint') || topic.includes('set/point')) {
          if (!isNaN(value)) {
            setSetPoint(Math.max(0, Math.min(100, value)));
          }
        } else if (topic.includes('fault/value') || topic.includes('fault')) {
          if (!isNaN(value)) {
            setFaultValue(value);
          }
        } else if (topic.includes('server/status')) {
          setServerStatus(message === '1' || message === 'true' || message === 'online');
        }
      } catch (error) {
        console.error('Error parsing MQTT message:', error);
      }
    });

    return () => {
      socket.off('mqttMessage');
      socket.off('connect');
      socket.off('disconnect');
    };
  }, []);

  const formatDate = (date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatTime = (date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  const handleControlMode = (mode) => {
    setControlMode(mode);
    publishMQTT('gate/control/mode', mode);
  };

  const handleManualControl = (direction) => {
    const newPosition = direction === 'up' 
      ? Math.min(100, gatePosition + 5) 
      : Math.max(0, gatePosition - 5);
    
    setGatePosition(newPosition);
    publishMQTT('gate/manual/control', direction);
    publishMQTT('gate/position', newPosition.toString());
  };

  const handleAutoProcess = () => {
    setSetPoint(autoInput);
    setGatePosition(autoInput);
    publishMQTT('gate/setpoint', autoInput.toString());
    publishMQTT('gate/position', autoInput.toString());
    publishMQTT('gate/auto/process', '1');
  };

  const positionPercentage = 100 - gatePosition;

  return (
    <div className="min-h-screen bg-gray-300 p-3 sm:p-4 md:p-6">
      {/* Header */}
      <div className="mb-4 md:mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-4">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-black">SISTEM GATE IRIGASI</h1>
          <div className="text-left sm:text-right">
            <div className="text-xl sm:text-2xl md:text-3xl font-semibold">{formatTime(currentTime)}</div>
            <div className="text-base sm:text-lg md:text-xl">{formatDate(currentTime)}</div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        {/* Left Column - STATUS CONTROL and STATUS MOTOR */}
        <div className="md:col-span-1 lg:col-span-4 space-y-4">
          {/* STATUS CONTROL Panel */}
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-bold mb-3 text-center border-b pb-2">STATUS CONTROL</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleControlMode('LOCAL')}
                className={`px-4 py-4 rounded font-bold text-lg ${
                  controlMode === 'LOCAL'
                    ? 'bg-green-500 text-white shadow-lg'
                    : 'bg-white border-2 border-gray-300 text-black hover:bg-gray-50'
                }`}
              >
                LOCAL
              </button>
              <button
                onClick={() => handleControlMode('REMOTE')}
                className={`px-4 py-4 rounded font-bold text-lg ${
                  controlMode === 'REMOTE'
                    ? 'bg-green-500 text-white shadow-lg'
                    : 'bg-white border-2 border-gray-300 text-black hover:bg-gray-50'
                }`}
              >
                REMOTE
              </button>
              <button
                onClick={() => handleControlMode('MANUAL')}
                className={`px-4 py-4 rounded font-bold text-lg ${
                  controlMode === 'MANUAL'
                    ? 'bg-green-500 text-white shadow-lg'
                    : 'bg-white border-2 border-gray-300 text-black hover:bg-gray-50'
                }`}
              >
                MANUAL
              </button>
              <button
                onClick={() => handleControlMode('AUTO')}
                className={`px-4 py-4 rounded font-bold text-lg ${
                  controlMode === 'AUTO'
                    ? 'bg-green-500 text-white shadow-lg'
                    : 'bg-white border-2 border-gray-300 text-black hover:bg-gray-50'
                }`}
              >
                AUTO
              </button>
            </div>
          </div>

          {/* STATUS MOTOR Panel */}
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-bold mb-3 text-center border-b pb-2">STATUS MOTOR</h2>
            <div className="grid grid-cols-2 gap-6">
              <div className="text-center">
                <div className="text-base font-semibold mb-3">BUKA</div>
                <div className={`w-24 h-24 rounded-full mx-auto shadow-lg ${
                  motorStatus.buka ? 'bg-red-500' : 'bg-gray-400'
                }`}></div>
              </div>
              <div className="text-center">
                <div className="text-base font-semibold mb-3">TUTUP</div>
                <div className={`w-24 h-24 rounded-full mx-auto shadow-lg ${
                  motorStatus.tutup ? 'bg-red-500' : 'bg-gray-400'
                }`}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Column - AUTO and MANUAL Controls */}
        <div className="md:col-span-1 lg:col-span-4 space-y-4">
          {/* AUTO Control Panel */}
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-bold mb-3 text-center border-b pb-2">AUTO</h2>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="number"
                value={autoInput}
                onChange={(e) => setAutoInput(Number(e.target.value))}
                className="flex-1 px-4 py-3 border-2 border-gray-300 rounded text-center font-semibold text-base sm:text-lg"
                min="0"
                max="100"
                placeholder="0"
              />
              <span className="font-semibold text-base sm:text-lg text-center">Cm</span>
              <button
                onClick={handleAutoProcess}
                className="bg-green-500 text-white px-4 sm:px-8 py-3 rounded font-bold text-base sm:text-lg hover:bg-green-600 shadow-lg"
              >
                PROCESS
              </button>
            </div>
          </div>

          {/* MANUAL Control Panel */}
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-bold mb-3 text-center border-b pb-2">MANUAL</h2>
            <div className="flex justify-center gap-6">
              <button
                onClick={() => handleManualControl('down')}
                className="w-20 h-20 bg-red-500 rounded-full text-white flex items-center justify-center hover:bg-red-600 shadow-lg"
              >
                <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <button
                onClick={() => handleManualControl('up')}
                className="w-20 h-20 bg-red-500 rounded-full text-white flex items-center justify-center hover:bg-red-600 shadow-lg"
              >
                <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column - STATUS POSISI PINTU, SET POINT, CONNECTION STATUS */}
        <div className="md:col-span-2 lg:col-span-4 space-y-4">
          {/* STATUS POSISI PINTU Panel */}
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-bold mb-3 text-center border-b pb-2">STATUS POSISI PINTU</h2>
            <div className="relative h-64 flex items-center">
              {/* Scale Labels */}
              <div className="absolute left-0 top-0 bottom-0 w-16 flex flex-col justify-between py-2">
                <div className="text-xs font-semibold text-center">0 Cm</div>
                <div className="text-xs font-semibold text-center">20 Cm</div>
                <div className="text-xs font-semibold text-center">40 Cm</div>
                <div className="text-xs font-semibold text-center">60 Cm</div>
                <div className="text-xs font-semibold text-center">80 Cm</div>
                <div className="text-xs font-semibold text-center">100 Cm</div>
              </div>
              {/* Position Gauge */}
              <div className="absolute left-16 top-0 bottom-0 w-12 bg-gray-200 rounded border-2 border-gray-400">
                {/* Position Indicator Bar */}
                <div
                  className="absolute top-0 left-0 right-0 bg-gray-600 rounded-t"
                  style={{ height: `${positionPercentage}%` }}
                ></div>
                {/* Markings */}
                <div className="absolute top-0 left-0 right-0 bottom-0 flex flex-col justify-between py-1">
                  <div className="border-t border-gray-400"></div>
                  <div className="border-t border-gray-400"></div>
                  <div className="border-t border-gray-400"></div>
                  <div className="border-t border-gray-400"></div>
                  <div className="border-t border-gray-400"></div>
                  <div className="border-t border-gray-400"></div>
                </div>
              </div>
            </div>
            <div className="mt-2 text-center font-semibold text-lg">{gatePosition} Cm</div>
          </div>

          {/* SET POINT */}
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h2 className="text-lg font-bold mb-2 text-center border-b pb-2">SET POINT</h2>
            <div className="text-center px-4 py-4 bg-gray-100 rounded font-bold text-xl border-2 border-gray-300">
              {setPoint} Cm
            </div>
          </div>

          {/* CONNECTION STATUS */}
          <div className="bg-white p-4 rounded-lg shadow-md">
            <button className="w-full mb-3 px-4 py-2 bg-gray-400 text-black rounded font-semibold hover:bg-gray-500 border-2 border-gray-500">
              Network Setting
            </button>
            <h2 className="text-lg font-bold mb-3 text-center border-b pb-2">CONNECTION STATUS</h2>
            <div className="space-y-3">
              {/* Server Status */}
              <div className="flex flex-col items-center">
                <svg className="w-5 h-5 mx-auto mb-1 text-black" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 12a1 1 0 102 0V6a1 1 0 10-2 0v6zM10 12a1 1 0 102 0V6a1 1 0 10-2 0v6zM15 12a1 1 0 102 0V6a1 1 0 10-2 0v6z" />
                </svg>
                <div className={`w-full px-3 py-3 rounded font-bold text-center text-sm ${
                  serverStatus ? 'bg-green-500 text-white' : 'bg-red-600 text-white'
                }`}>
                  {serverStatus ? 'ONLINE SERVER IS RUNNING' : 'ONLINE SERVER IS STOP'}
                </div>
              </div>
              {/* Fault Count */}
              <div className="flex flex-col items-center">
                <svg className="w-5 h-5 mx-auto mb-1 text-black" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 12a1 1 0 102 0V6a1 1 0 10-2 0v6zM10 12a1 1 0 102 0V6a1 1 0 10-2 0v6zM15 12a1 1 0 102 0V6a1 1 0 10-2 0v6z" />
                </svg>
                <div className="w-full px-3 py-3 bg-white border-2 border-gray-300 rounded font-bold text-center text-sm">
                  {faultValue} F
                </div>
              </div>
              {/* Fault Value */}
              <div className="flex flex-col items-center">
                <svg className="w-5 h-5 mx-auto mb-1 text-black" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 12a1 1 0 102 0V6a1 1 0 10-2 0v6zM10 12a1 1 0 102 0V6a1 1 0 10-2 0v6zM15 12a1 1 0 102 0V6a1 1 0 10-2 0v6z" />
                </svg>
                <div className="w-full px-3 py-3 bg-gray-400 rounded font-bold text-center text-sm border-2 border-gray-500">
                  FAULT VALUE
                </div>
                <div className="flex justify-center gap-3 mt-2">
                  <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                  </svg>
                  <svg className="w-6 h-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
