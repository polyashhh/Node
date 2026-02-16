let userName = prompt('Введите ваше имя:', 'Гость') || 'Гость';
let userColor = prompt('Выберите цвет сообщений:', 'black') || 'black';

const socket = new WebSocket('ws://localhost:3000');

const messagesDiv = document.getElementById('messages');
const messageInput = document.getElementById('messageInput');
const sendButton = document.getElementById('sendButton');
const usersListDiv = document.getElementById('usersList');
const recipientSelect = document.getElementById('recipientSelect');
const connectionText = document.getElementById('connectionText');
const recipientHint = document.getElementById('recipientHint');

socket.onopen = function() {
    if (connectionText) connectionText.textContent = 'Подключено';
    
    socket.send(JSON.stringify({ type: 'register', name: userName, color: userColor }));
    addMessage('Подключение к серверу...', 'system');
};

socket.onmessage = function(event) {
    try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'system') {
            addMessage(data.content, 'system');
        }
        else if (data.type === 'message') {
            addMessage(`${data.name}: ${data.content}`, data.name === userName ? 'own-message' : 'message', data.color);
        }
        else if (data.type === 'private') {
            const msg = addMessage(`[ЛИЧНОЕ] ${data.name}: ${data.content}`, 'private', data.color);
            if (msg) msg.style.backgroundColor = '#fff3cd';
        }
        else if (data.type === 'users_list') {
            updateUsersList(data.users);
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
};

socket.onerror = function() {
    addMessage('Ошибка подключения к серверу!', 'system');
    if (connectionText) connectionText.textContent = 'Ошибка';
};

socket.onclose = function() {
    addMessage('Отключено от сервера', 'system');
    if (connectionText) connectionText.textContent = 'Отключено';
};

function sendMessage() {
    const message = messageInput.value.trim();
    const recipient = recipientSelect ? recipientSelect.value : 'all';
    
    if (message) {
        socket.send(JSON.stringify({ type: 'message', content: message, recipient }));
        if (recipient !== 'all') {
            addMessage(`Вы -> ${recipient}: ${message}`, 'self-private');
        }
        messageInput.value = '';
    }
}

sendButton.onclick = sendMessage;
messageInput.onkeypress = function(e) {
    if (e.key === 'Enter') sendMessage();
};

function addMessage(text, type, color) {
    if (!messagesDiv) return;
    
    const msg = document.createElement('div');
    msg.className = `message ${type}`;
    msg.textContent = text;
    
    if (type === 'own-message' && userColor) msg.style.color = userColor;
    else if (type === 'message' && color) msg.style.color = color;
    
    const time = document.createElement('div');
    time.className = 'message-time';
    time.textContent = new Date().toLocaleTimeString().slice(0,5);
    msg.appendChild(time);
    
    messagesDiv.appendChild(msg);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
    return msg;
}

function updateUsersList(users) {
    if (!usersListDiv) return;
    
    usersListDiv.innerHTML = '';
    if (!users || !users.length) return;
    
    const sorted = [...users].sort((a,b) => a.name === userName ? -1 : b.name === userName ? 1 : a.name.localeCompare(b.name));
    
    sorted.forEach(user => {
        const el = document.createElement('div');
        el.style.cssText = 'padding:8px;margin:4px 0;border-radius:8px;cursor:pointer';
        el.innerHTML = user.name === userName ? ` <span style="color:${user.color}">${user.name}</span> (вы)` : `🟢 <span style="color:${user.color}">${user.name}</span>`;
        
        if (user.name !== userName) {
            el.onclick = () => {
                if (recipientSelect) {
                    recipientSelect.value = user.name;
                    if (recipientHint) recipientHint.innerHTML = `Личное сообщение для ${user.name}`;
                }
            };
        }
        
        usersListDiv.appendChild(el);
    });
    
    if (recipientSelect) {
        recipientSelect.innerHTML = '<option value="all">Всем</option>';
        users.forEach(user => {
            if (user.name !== userName) {
                const opt = document.createElement('option');
                opt.value = user.name;
                opt.textContent = user.name;
                recipientSelect.appendChild(opt);
            }
        });
    }
}

addMessage('Добро пожаловать в чат!', 'system');
addMessage(`Вы вошли как: ${userName}`, 'system');