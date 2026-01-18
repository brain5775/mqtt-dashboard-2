const mqtt = require('mqtt');

const client = mqtt.connect('mqtt://mqttuser:password@localhost:1883');

client.on('connect', () => {
  console.log('Test client connected');
  client.publish('test/topic', 'Hello!', () => {
    console.log('Message published');
    client.end();
  });
});