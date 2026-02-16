const zmq = require("zeromq");

if (process.argv.length < 4) {
    console.log('Использование: node game-client.js <мин> <макс> [порт]');
    process.exit(1);
}

const min = parseInt(process.argv[2]);
const max = parseInt(process.argv[3]);
const port = process.argv[4] || 3000;

if (isNaN(min) || isNaN(max) || min >= max) {
    console.log('Ошибка: укажите корректный диапазон (мин < макс)');
    process.exit(1);
}

async function runClient() {
    const sock = new zmq.Request();
    await sock.connect(`tcp://localhost:${port}`);
    
    const secret = Math.floor(Math.random() * (max - min + 1)) + min;
    console.log(`Загадано число: ${secret}`);
    console.log('Игра началась!');
    
    let attempts = 0;
    
    await sock.send(JSON.stringify({ range: `${min}-${max}` }));
    console.log(`Отправлен диапазон: ${min}-${max}`);
    
    while (true) {
        const [msg] = await sock.receive();
        const data = JSON.parse(msg.toString());
        attempts++;
        
        if (data.error) {
            console.log(`Ошибка: ${data.error}`);
            break;
        }
        
        const guess = parseInt(data.answer);
        console.log(`Попытка ${attempts}: сервер предлагает ${guess}`);
        
        if (guess === secret) {
            console.log(`✓ Сервер угадал число ${secret} за ${attempts} попыток!`);
            break;
        }
        
        const hint = guess < secret ? 'more' : 'less';
        console.log(`Подсказка: ${hint}`);
        await sock.send(JSON.stringify({ hint }));
    }
    
    sock.close();
    process.exit(0);
}

runClient().catch(console.error);