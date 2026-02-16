const http = require('http');

const send = (xml, action) => new Promise((resolve, reject) => {
    http.request({
        hostname: 'localhost', port: 8000, path: '/proxy', method: 'POST',
        headers: { 'Content-Type': 'text/xml', 'SOAPAction': `urn:${action}` }
    }, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => {
            const m = data.match(/<result>(.*?)<\/result>/s);
            m ? resolve(JSON.parse(m[1])) : reject(new Error('Invalid response'));
        });
    }).on('error', reject).end(xml);
});

const test = async () => {
    // Тест getValutes
    console.log('getValutes:');
    const valutes = await send(
        '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><getValutes/></soap:Body></soap:Envelope>',
        'getValutes'
    );
    console.log(valutes.slice(0, 3));

    // Тест getValute
    console.log('\ngetValute (USD R01235 за последнюю неделю):');
    const today = new Date();
    const weekAgo = new Date(today - 7*86400000);
    const dynamics = await send(
        `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><getValute><code>R01235</code><from>${weekAgo.toISOString().split('T')[0]}</from><to>${today.toISOString().split('T')[0]}</to></getValute></soap:Body></soap:Envelope>`,
        'getValute'
    );
    console.log(dynamics.slice(0, 3));
};

test().catch(console.error);