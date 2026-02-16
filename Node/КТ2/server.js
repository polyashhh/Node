const express = require('express');
const axios = require('axios');
const app = express();
const PORT = 3000;
const CATEGORIES = ['business', 'politics', 'auto'];
app.set('view engine', 'ejs');
app.get('/:count/news/for/:category', async (req, res) => {
    try {
        const count = parseInt(req.params.count);
        const category = req.params.category;
        if (isNaN(count) || count <= 0) {
            return res.status(400).send('Количество должно быть положительным числом');
        }
        if (!CATEGORIES.includes(category)) {
            return res.status(400).send(`Доступные категории: ${CATEGORIES.join(', ')}`);
        }
        const response = await axios.get('https://api.rss2json.com/v1/api.json', {
            params: { rss_url: `https://www.vedomosti.ru/rss/rubric/${category}` },
            timeout: 5000
        });
        const newsItems = response.data.items?.slice(0, count) || [];
        if (newsItems.length === 0) {
            return res.status(404).send('Новости не найдены');
        }
        res.render('news', { newsItems, count, category });
    } catch (error) {
        res.status(error.code === 'ECONNABORTED' ? 504 : 500).send('Ошибка сервера');
    }
});
app.get('/', (req, res) => {
    res.send(`
        <h1>Новости Ведомости</h1>
        <ul>
            ${CATEGORIES.map(cat => `
                <li><b>${cat}:</b> 
                    <a href="/3/news/for/${cat}">3</a> | 
                    <a href="/5/news/for/${cat}">5</a> | 
                    <a href="/10/news/for/${cat}">10</a>
                </li>`).join('')}
        </ul>
    `);
});
app.get('/health', (req, res) => {
    res.json({ status: 'OK', categories: CATEGORIES });
});
app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});