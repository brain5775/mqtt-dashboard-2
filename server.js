const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mqtt = require('mqtt');
const aedes = require('aedes')();
const net = require('net');
const { Client } = require('pg');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// MQTT authentication
let mqttUsername = 'mqttuser'; // Default username
let mqttPassword = 'password'; // Default password

aedes.authenticate = (client, username, password, callback) => {
  if (username === mqttUsername && password && password.toString() === mqttPassword) {
    callback(null, true);
  } else {
    callback(new Error('Authentication failed'), false);
  }
};

// MQTT client (will be assigned after DB setup)
let client;

// Initialize PostgreSQL database
const db = new Client({
  host: 'localhost',
  port: 5434,
  user: 'postgres',
  database: 'postgres'
});

const dbSetup = new Promise((resolve, reject) => {
  db.connect((err) => {
    if (err) {
      console.error('Error connecting to PostgreSQL:', err.message);
      reject(err);
    } else {
      console.log('Connected to PostgreSQL database.');
      db.query(`CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        topic TEXT,
        message TEXT,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`, (err) => {
        if (err) {
          console.error('Error creating messages table:', err.message);
          reject(err);
        } else {
          db.query(`CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT
          )`, (err) => {
            if (err) {
              console.error('Error creating settings table:', err.message);
              reject(err);
            } else {
              // Load username
              db.query('SELECT value FROM settings WHERE key = $1', ['mqtt_username'], (err, res) => {
                if (res && res.rows.length > 0) {
                  mqttUsername = res.rows[0].value;
                }
                // Load password
                db.query('SELECT value FROM settings WHERE key = $1', ['mqtt_password'], (err, res) => {
                  if (res && res.rows.length > 0) {
                    mqttPassword = res.rows[0].value;
                  }
                  // Set defaults if not loaded
                  if (!mqttUsername) mqttUsername = 'mqttuser';
                  if (!mqttPassword) mqttPassword = 'password';
                  console.log('Loaded MQTT credentials from DB');
                  resolve();
                });
              });
            }
          });
        }
      });
    }
  });
});

// Start Aedes MQTT broker on port 1883
let mqttServer = net.createServer(aedes.handle);
mqttServer.listen(1883, () => {
  console.log('MQTT broker running on port 1883');
});

app.use(express.static(path.join(__dirname, 'client/dist')));
app.use(express.json());

app.post('/set-credentials', async (req, res) => {
  const { username, password } = req.body;
  if (username && password) {
    mqttUsername = username;
    mqttPassword = password;
    
    const queryPromise = (sql, params) => {
      return new Promise((resolve, reject) => {
        db.query(sql, params, (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      });
    };
    
    try {
      await queryPromise('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', ['mqtt_username', username]);
      await queryPromise('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', ['mqtt_password', password]);
      
      // Restart MQTT broker to apply new credentials
      client.end(); // Disconnect internal client
      mqttServer.close(() => {
        console.log('MQTT broker stopped');
        mqttServer = net.createServer(aedes.handle);
        mqttServer.listen(1883, () => {
          console.log('MQTT broker restarted on port 1883');
          // Reconnect internal client with new credentials
          const newClient = mqtt.connect(`mqtt://${mqttUsername}:${mqttPassword}@192.168.5.254:1883`);
          newClient.on('connect', () => {
            console.log('Reconnected to MQTT broker with new credentials');
            newClient.subscribe('#', (err) => {
              if (!err) {
                console.log('Resubscribed to all topics');
              }
            });
          });
          newClient.on('message', (topic, message) => {
            const msgStr = message.toString();
            console.log(`Received message: ${topic} - ${msgStr}`);
            io.emit('mqttMessage', { topic, message: msgStr });
            db.query('INSERT INTO messages (topic, message) VALUES ($1, $2)', [topic, msgStr], (err) => {
              if (err) {
                console.error('Error inserting message:', err.message);
              } else {
                console.log('Message logged to PostgreSQL');
              }
            });
          });
          client = newClient; // Update the client reference
        });
      });
      
      res.json({ success: true, message: 'Credentials updated and broker restarted' });
    } catch (error) {
      console.error('Error saving credentials:', error);
      res.status(500).json({ success: false, message: `Error saving credentials: ${error.message}` });
    }
  } else {
    res.status(400).json({ success: false, message: 'Username and password required' });
  }
});

app.get('/get-credentials', (req, res) => {
  res.json({ username: mqttUsername, password: mqttPassword });
});

// Publish MQTT message
app.post('/mqtt/publish', (req, res) => {
  const { topic, message } = req.body;
  
  if (!topic || message === undefined) {
    return res.status(400).json({ success: false, message: 'Topic and message required' });
  }

  if (!client || !client.connected) {
    return res.status(500).json({ success: false, message: 'MQTT client not connected' });
  }

  try {
    client.publish(topic, String(message), (err) => {
      if (err) {
        console.error('Error publishing MQTT message:', err);
        return res.status(500).json({ success: false, message: `Failed to publish: ${err.message}` });
      }
      console.log(`Published MQTT message: ${topic} - ${message}`);
      res.json({ success: true, message: 'Message published successfully' });
    });
  } catch (error) {
    console.error('Error publishing MQTT message:', error);
    res.status(500).json({ success: false, message: `Error: ${error.message}` });
  }
});

app.get('/logs', (req, res) => {
  db.query('SELECT * FROM messages ORDER BY timestamp DESC', (err, result) => {
    if (err) {
      res.status(500).json({ error: err.message });
    } else {
      res.json(result.rows);
    }
  });
});

// Catch all handler: send back React's index.html file for client-side routing
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'client/dist/index.html'));
});

const PORT = 3000;
dbSetup.then(() => {
  // Create MQTT client with loaded credentials
  const MQTT_BROKER = `mqtt://${mqttUsername}:${mqttPassword}@localhost:1883`;
  client = mqtt.connect(MQTT_BROKER);

  client.on('connect', () => {
    console.log('Connected to MQTT broker');
    client.subscribe('#', (err) => {
      if (!err) {
        console.log('Subscribed to all topics');
      }
    });
  });

  client.on('message', (topic, message) => {
    const msgStr = message.toString();
    console.log(`Received message: ${topic} - ${msgStr}`);
    io.emit('mqttMessage', { topic, message: msgStr });

    // Insert into database
    db.query('INSERT INTO messages (topic, message) VALUES ($1, $2)', [topic, msgStr], (err) => {
      if (err) {
        console.error('Error inserting message:', err.message);
      } else {
        console.log('Message logged to PostgreSQL');
      }
    });
  });

  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error('Failed to setup database:', error);
  process.exit(1);
});

module.exports = () => dbSetup;