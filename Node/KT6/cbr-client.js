const http = require('http');

const SOAP_REQUEST = (action, body) => 
    `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <${action} xmlns="http://web.cbr.ru/">
      ${body}
    </${action}>
  </soap:Body>
</soap:Envelope>`;

const sendCBR = (xml, action) => new Promise((resolve, reject) => {
    http.request({
        hostname: 'www.cbr.ru', port: 80, path: '/DailyInfoWebServ/DailyInfo.asmx', method: 'POST',
        headers: { 'Content-Type': 'text/xml', 'Content-Length': Buffer.byteLength(xml), 'SOAPAction': `http://web.cbr.ru/${action}` }
    }, (res) => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => resolve(data));
    }).on('error', reject).end(xml);
});

const parseXML = (xml, tag) => {
    const matches = [];
    const regex = new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`, 'gs');
    let match;
    while ((match = regex.exec(xml)) !== null) matches.push(match[1]);
    return matches;
};

module.exports = {
    fetchValutesCatalog: async () => {
        const xml = await sendCBR(SOAP_REQUEST('EnumValutesXML', '<Seld>false</Seld>'), 'EnumValutesXML');
        const items = parseXML(xml, 'EnumValutes');
        return items.map(item => ({
            code: item.match(/<Vcode>(.*?)<\/Vcode>/)?.[1],
            name: item.match(/<Vname>(.*?)<\/Vname>/)?.[1]
        })).filter(v => v.code && v.name);
    },

    fetchRatesOnDate: async (date) => {
        const xml = await sendCBR(SOAP_REQUEST('GetCursOnDateXML', `<On_date>${date.toISOString()}</On_date>`), 'GetCursOnDateXML');
        const items = parseXML(xml, 'ValuteCursOnDate');
        return items.map(item => ({
            code: item.match(/<Vcode>(.*?)<\/Vcode>/)?.[1],
            value: parseFloat(item.match(/<Vcurs>(.*?)<\/Vcurs>/)?.[1])
        })).filter(v => v.code && v.value);
    },

    fetchCurrencyDynamic: async (from, to, code) => {
        const xml = await sendCBR(SOAP_REQUEST('GetCursDynamicXML', 
            `<FromDate>${from.toISOString()}</FromDate><ToDate>${to.toISOString()}</ToDate><ValutaCode>${code}</ValutaCode>`), 
            'GetCursDynamicXML');
        const items = parseXML(xml, 'ValuteCursDynamic');
        return items.map(item => ({
            date: item.match(/<CursDate>(.*?)<\/CursDate>/)?.[1]?.split('T')[0],
            value: parseFloat(item.match(/<Vcurs>(.*?)<\/Vcurs>/)?.[1])
        })).filter(v => v.date && v.value);
    }
};