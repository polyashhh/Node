const http = require('http');
const cbr = require('./cbr-client');

const server = http.createServer(async (req, res) => {
    if (req.url === '/proxy?wsdl') {
        res.writeHead(200, { 'Content-Type': 'text/xml' });
        res.end(`<?xml version="1.0"?>
<definitions xmlns="http://schemas.xmlsoap.org/wsdl/" xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/" targetNamespace="urn:CbrProxy">
  <service name="CbrProxy">
    <port name="CbrProxyPort" binding="tns:CbrProxyBinding">
      <soap:address location="http://localhost:8000/proxy"/>
    </port>
  </service>
</definitions>`);
        return;
    }

    if (req.url === '/proxy' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', async () => {
            try {
                const action = req.headers.soapaction?.replace(/"/g, '') || '';
                let data;

                if (action.includes('getValutes')) {
                    const [catalog, rates] = await Promise.all([
                        cbr.fetchValutesCatalog(),
                        cbr.fetchRatesOnDate(new Date())
                    ]);
                    data = catalog.map(v => {
                        const r = rates.find(r => r.code === v.code);
                        return r ? { code: v.code, name: v.name, value: r.value } : null;
                    }).filter(v => v);
                } else if (action.includes('getValute')) {
                    const code = body.match(/<code>(.*?)<\/code>/)?.[1];
                    const from = body.match(/<from>(.*?)<\/from>/)?.[1];
                    const to = body.match(/<to>(.*?)<\/to>/)?.[1];
                    data = await cbr.fetchCurrencyDynamic(new Date(from), new Date(to), code);
                } else {
                    throw new Error('Unknown operation');
                }

                res.writeHead(200, { 'Content-Type': 'text/xml' });
                res.end(`<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><result>${JSON.stringify(data).replace(/[&<>]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' })[c])}</result></soap:Body></soap:Envelope>`);
            } catch (err) {
                res.writeHead(500, { 'Content-Type': 'text/xml' });
                res.end(`<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><soap:Fault><faultcode>Server</faultcode><faultstring>${err.message}</faultstring></soap:Fault></soap:Body></soap:Envelope>`);
            }
        });
        return;
    }

    res.writeHead(404);
    res.end();
});

server.listen(8000, () => console.log('Proxy running on port 8000'));