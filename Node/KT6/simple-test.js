const http = require('http');

const test = (name, action, xml) => {
    console.log(`\n${name}...`);
    
    http.request({
        hostname: 'localhost',
        port: 8000,
        path: '/proxy',
        method: 'POST',
        headers: {
            'Content-Type': 'text/xml; charset=utf-8',
            'Content-Length': Buffer.byteLength(xml),
            'SOAPAction': `urn:${action}`
        }
    }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            const match = data.match(/<result>(.*?)<\/result>/s);
            if (!match) return console.log('Нет result');
            
            try {
                const result = JSON.parse(match[1]
                    .replace(/&lt;/g, '<')
                    .replace(/&gt;/g, '>')
                    .replace(/&amp;/g, '&')
                    .replace(/&quot;/g, '"')
                    .replace(/&apos;/g, "'"));
                
                console.log(`${result.length} записей`);
                console.log('Первые 3:', result.slice(0, 3));
            } catch (e) {
                console.log('Ошибка:', e.message);
            }
        });
    }).end(xml).on('error', err => console.error('Ошибка:', err));
};

// Тесты
console.log('Тестирование...');

test('getValutes', 'getValutes', `<?xml version="1.0"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body><getValutes/></soap:Body>
</soap:Envelope>`);

setTimeout(() => test('getValute', 'getValute', `<?xml version="1.0"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <getValute>
      <code>R01235</code>
      <from>2026-02-06</from>
      <to>2026-02-13</to>
    </getValute>
  </soap:Body>
</soap:Envelope>`), 2000);