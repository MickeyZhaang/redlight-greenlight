import { createServer, type ServerResponse } from 'node:http';

export function createApiServer() {
  return createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/api/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    sendJson(response, 404, { error: 'Not found' });
  });
}

function sendJson(
  response: ServerResponse,
  statusCode: number,
  body: Record<string, string>,
) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(body));
}
