const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 3000 });
const clients = new Map();

console.log('Сервер запущен на порту 3000');

wss.on('connection', function connection(ws) {
    clients.set(ws, { name: null, color: 'black' });

    ws.on('message', function incoming(message) {
        try {
            const data = JSON.parse(message);
            const client = clients.get(ws);

            if (data.type === 'register') {
                client.name = data.name;
                client.color = data.color || 'black';
                
                const usersList = [];
                clients.forEach((user) => {
                    if (user.name) usersList.push({ name: user.name, color: user.color });
                });
                
                ws.send(JSON.stringify({
                    type: 'system',
                    content: usersList.length === 1 ? 'Добро пожаловать!' : `В чате: ${usersList.map(u => u.name).join(', ')}`
                }));
                
                broadcast({ type: 'system', content: `${client.name} присоединился` }, ws);
                broadcast({ type: 'users_list', users: usersList });
            }
            else if (data.type === 'message') {
                if (!client.name) {
                    ws.send(JSON.stringify({ type: 'system', content: 'Представьтесь' }));
                    return;
                }
                
                if (data.recipient && data.recipient !== 'all') {
                    let recipientSocket = null;
                    for (let [socket, user] of clients.entries()) {
                        if (user.name === data.recipient) recipientSocket = socket;
                    }
                    
                    if (recipientSocket && recipientSocket.readyState === WebSocket.OPEN) {
                        recipientSocket.send(JSON.stringify({
                            type: 'private', name: client.name, content: data.content, color: client.color
                        }));
                        ws.send(JSON.stringify({ type: 'system', content: `Личное сообщение для ${data.recipient} отправлено` }));
                    } else {
                        ws.send(JSON.stringify({ type: 'system', content: `Пользователь ${data.recipient} не найден` }));
                    }
                } else {
                    broadcast({ type: 'message', name: client.name, content: data.content, color: client.color });
                }
            }
        } catch (error) {
            console.error('Ошибка:', error);
        }
    });

    ws.on('close', function() {
        const client = clients.get(ws);
        if (client && client.name) {
            broadcast({ type: 'system', content: `${client.name} покинул чат` });
            clients.delete(ws);
            
            const usersList = [];
            clients.forEach((user) => {
                if (user.name) usersList.push({ name: user.name, color: user.color });
            });
            broadcast({ type: 'users_list', users: usersList });
        }
    });
});

function broadcast(message, excludeWs = null) {
    wss.clients.forEach(function each(client) {
        if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
            if (message.type === 'message' && !message.color) {
                const sender = clients.get(Array.from(clients.keys()).find(s => s !== client && s.readyState === WebSocket.OPEN));
                if (sender) message.color = sender.color;
            }
            client.send(JSON.stringify(message));
        }
    });
}