export type ApiHealth = {
  status: 'ok';
};

export async function getApiHealth(signal: AbortSignal): Promise<ApiHealth> {
  const response = await fetch('/api/health', { signal });

  if (!response.ok) throw new Error('API unavailable');

  const body: unknown = await response.json();

  if (!isApiHealth(body)) throw new Error('API returned an invalid response');

  return body;
}

function isApiHealth(value: unknown): value is ApiHealth {
  return (
    typeof value === 'object' &&
    value !== null &&
    'status' in value &&
    value.status === 'ok'
  );
}
