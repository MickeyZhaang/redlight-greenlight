export const colors = ['red', 'blue', 'green', 'yellow'] as const;

export type Color = (typeof colors)[number];
export type ColorState = { color: Color; version: number };
export type ColorResult = ColorState & { requestId: string; applied: boolean };
export type Settings = { responseDelayMs: number };

export async function getColor(signal?: AbortSignal): Promise<ColorState> {
  return getJson('/api/color', signal);
}

export async function getSettings(signal?: AbortSignal): Promise<Settings> {
  return getJson('/api/settings', signal);
}

export async function updateSettings(settings: Settings): Promise<Settings> {
  return getJson('/api/settings', undefined, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
}

export async function requestColor(
  color: Color,
  requestId: string,
  signal: AbortSignal,
): Promise<ColorResult> {
  return getJson('/api/color', signal, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': requestId,
    },
    body: JSON.stringify({ color }),
  });
}

async function getJson<T>(
  url: string,
  signal?: AbortSignal,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, { ...init, signal });
  if (!response.ok) throw new Error(`Request failed with ${response.status}`);
  return response.json() as Promise<T>;
}
