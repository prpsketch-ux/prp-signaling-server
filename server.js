const WebSocket = require('ws');
const http = require('http');

// Render provides a dynamically assigned PORT environment variable we MUST use.
const PORT = process.env.PORT || 8080;

// Create a traditional HTTP server to intercept regular web traffic (like cron pings)
const server = http.createServer((req, res) => {
    if (req.url === '/ping') {
        res.writeHead(200);
        res.end('Server is awake');
        return;
    }
    res.writeHead(404);
    res.end('Not found');
});

// Attach the WebSocket server to the SAME port/server object
const wss = new WebSocket.Server({ server });

server.listen(PORT, () => {
    console.log(`Cloud Signaling Server is running on wss://0.0.0.0:${PORT}`);
    console.log(`Cron-job ping listener is active on http://0.0.0.0:${PORT}/ping`);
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
