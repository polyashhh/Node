const zmq = require("zeromq");

let min = 0, max = 0, currentGuess = 0;

function makeGuess() {
    return Math.floor((min + max) / 2);
}

async function runServer() {
    const sock = new zmq.Reply();
    const port = process.argv[2] || 3000;
    
    await sock.bind(`tcp://*:${port}`);
    console.log('Готов к игре...');
    console.log(`Сервер запущен на порту ${port}`);
    
    while (true) {
        const [msg] = await sock.receive();
        const message = msg.toString();
        
        try {
            const data = JSON.parse(message);
            console.log('Получено сообщение:', data);
            
            let response;
            
            if (data.range) {
                [min, max] = data.range.split('-').map(Number);
                currentGuess = makeGuess();
                response = { answer: currentGuess };
                console.log(`Диапазон: ${min}-${max}, предполагаю: ${currentGuess}`);
            } 
            else if (data.hint) {
                if (data.hint === 'more') {
                    min = currentGuess + 1;
                    console.log('Подсказка: больше');
                } else if (data.hint === 'less') {
                    max = currentGuess - 1;
                    console.log('Подсказка: меньше');
                }
                
                if (min > max) {
                    response = { error: 'Противоречивые подсказки' };
                } else {
                    currentGuess = makeGuess();
                    response = { answer: currentGuess };
                    console.log(`Новый диапазон: ${min}-${max}, предполагаю: ${currentGuess}`);
                }
            }
            else {
                response = { error: 'Неверный формат сообщения' };
            }
            
            await sock.send(JSON.stringify(response));
            
        } catch (error) {
            console.error('Ошибка обработки:', error);
            await sock.send(JSON.stringify({ error: 'Ошибка формата JSON' }));
        }
    }
}

runServer().catch(console.error);