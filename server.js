import express from 'express';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { store } from './lib/store.js';

const app = express();
const server = createServer(app);
const database = store();
app.disable('x-powered-by');

app.get('/feed', (req, res) => {
  res.set('Cache-Control', 'no-store').json(database.feed());
});

app.get('/matches', (req, res) => {
  res.set('Cache-Control', 'no-store').json(database.matches());
});

app.post('/swipe', express.json(), (req, res) => {
  const result = database.swipe(req.body?.profileId, req.body?.choice);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.json(result);
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  next(err);
});

if (process.argv.includes('--dev')) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: { server } }
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(resolve('dist')));
}

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log('Coy Discover is running at http://' + host + ':' + port));
