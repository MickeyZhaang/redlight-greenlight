import { createApiServer } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const server = createApiServer();

server.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
