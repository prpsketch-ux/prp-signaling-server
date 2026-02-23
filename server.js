const WebSocket = require('ws');

// Render provides a dynamically assigned PORT environment variable we MUST use.
const PORT = process.env.PORT || 8080;

const wss = new WebSocket.Server({ port: PORT }, () => {
    console.log(`Cloud Signaling Server is running on wss://0.0.0.0:${PORT}`);
});

wss.on('connection', ws => {
    console.log("New mobile device connected to signaling server!");

    ws.on('message', message => {
        // Broadcast signal payload to all OTHER clients in the "room"
        wss.clients.forEach(client => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
                client.send(message.toString());
            }
        });
    });

    ws.on('close', () => console.log("Device disconnected"));

    // Auto-ping to keep Heroku/Render idler alive during gameplay
    ws.isAlive = true;
    ws.on('pong', () => ws.isAlive = true);
});

// Broadcast ping every 30 seconds to prevent Render connection drops
setInterval(() => {
    wss.clients.forEach(ws => {
        if (ws.isAlive === false) return ws.terminate();
        ws.isAlive = false;
        ws.ping();
    });
}, 30000);
