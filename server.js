import express from 'express';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
const app = express();
const server = createServer(app);
app.disable('x-powered-by');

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

