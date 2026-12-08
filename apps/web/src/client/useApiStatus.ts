import { useEffect, useState } from 'react';
import { getApiHealth } from './health';

export type ApiStatus = 'checking' | 'ready' | 'unavailable';

export function useApiStatus(): ApiStatus {
  const [status, setStatus] = useState<ApiStatus>('checking');

  useEffect(() => {
    const controller = new AbortController();

    getApiHealth(controller.signal)
      .then(() => setStatus('ready'))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError')
          return;
        setStatus('unavailable');
      });

    return () => controller.abort();
  }, []);

  return status;
}
