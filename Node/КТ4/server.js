const http = require('http');
const mongoose = require('mongoose');
const Url = require('./models/Url');

const PORT = 3000;

mongoose.connect('mongodb://127.0.0.1:27017/urlshortener')
  .then(() => console.log('MongoDB OK'))
  .catch(process.exit);

const send = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
};

http.createServer(async (req, res) => {
  try {
    const [_, route, param] = req.url.split('/');
    const method = req.method;

    if (route === 'create' && method === 'GET') {
      const url = new URL(req.url, `http://localhost:${PORT}`);
      const originalUrl = url.searchParams.get('url');
      if (!originalUrl) return send(res, 400, { error: 'no url' });
      
      const doc = await Url.findOrCreate(originalUrl);
      send(res, 200, { shortUrl: doc.shortUrl });
    }
    else if (route === 'stats' && param && method === 'GET') {
      const doc = await Url.findOne({ shortCode: param });
      doc ? send(res, 200, doc) : send(res, 404, { error: 'not found' });
    }
    else if (route === 'delete' && param && method === 'DELETE') {
      const doc = await Url.findOneAndDelete({ shortCode: param });
      send(res, 200, { deleted: !!doc });
    }
    else if (route && !param && method === 'GET' && route !== 'favicon.ico') {
      const doc = await Url.findOne({ shortCode: route });
      if (doc) {
        await doc.incrementClicks();
        res.writeHead(302, { Location: doc.originalUrl });
        res.end();
      } else send(res, 404, { error: 'not found' });
    }
    else {
      send(res, 200, { 
        endpoints: ['/create?url=', '/stats/:code', '/delete/:code', '/:code'] 
      });
    }
  } catch (err) {
    send(res, 500, { error: err.message });
  }
}).listen(PORT, () => console.log(`:${PORT}`));