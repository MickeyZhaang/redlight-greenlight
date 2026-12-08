import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';

const colors = ['red', 'blue', 'green', 'yellow'] as const;

type Color = (typeof colors)[number];
type ColorState = { color: Color; version: number };
type OperationResult = ColorState & { requestId: string; applied: boolean };
type Settings = { responseDelayMs: number };

export function createApiServer() {
  let state: ColorState = { color: 'blue', version: 0 };
  let settings: Settings = { responseDelayMs: 0 };
  const operations = new Map<string, OperationResult>();

  return createServer(async (request, response) => {
    if (request.method === 'GET' && request.url === '/api/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    if (request.method === 'GET' && request.url === '/api/color') {
      sendJson(response, 200, state);
      return;
    }

    if (request.method === 'GET' && request.url === '/api/settings') {
      sendJson(response, 200, settings);
      return;
    }

    if (request.method === 'PUT' && request.url === '/api/settings') {
      const body = await readJson(request);
      if (!isSettings(body)) {
        sendJson(response, 400, {
          error: 'responseDelayMs must be between 0 and 10000',
        });
        return;
      }

      settings = body;
      sendJson(response, 200, settings);
      return;
    }

    if (request.method === 'POST' && request.url === '/api/color') {
      const body = await readJson(request);
      const requestId = request.headers['idempotency-key'];
      if (
        !isColorChange(body) ||
        typeof requestId !== 'string' ||
        requestId.length === 0
      ) {
        sendJson(response, 400, {
          error: 'color and Idempotency-Key are required',
        });
        return;
      }

      const priorResult = operations.get(requestId);
      const result =
        priorResult ??
        (() => {
          state = { color: body.color, version: state.version + 1 };
          const nextResult = { ...state, requestId, applied: true };
          operations.set(requestId, nextResult);
          return nextResult;
        })();

      await delay(settings.responseDelayMs);
      sendJson(
        response,
        200,
        priorResult ? { ...result, applied: false } : result,
      );
      return;
    }

    sendJson(response, 404, { error: 'Not found' });
  });
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));

  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return undefined;
  }
}

function isColorChange(value: unknown): value is { color: Color } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'color' in value &&
    typeof value.color === 'string' &&
    colors.includes(value.color as Color)
  );
}

function isSettings(value: unknown): value is Settings {
  return (
    typeof value === 'object' &&
    value !== null &&
    'responseDelayMs' in value &&
    typeof value.responseDelayMs === 'number' &&
    Number.isInteger(value.responseDelayMs) &&
    value.responseDelayMs >= 0 &&
    value.responseDelayMs <= 10_000
  );
}

function delay(duration: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, duration));
}

function sendJson(response: ServerResponse, statusCode: number, body: object) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(body));
}
