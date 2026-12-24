import { useEffect, useState } from 'react';

type Request<T> = (signal: AbortSignal) => Promise<T>;
interface Result<T> {
  request: Request<T>;
  data?: T;
  error?: Error;
}

// Stable request identities keep previous results out of a new selection's render.
export function useRequest<T>(request: Request<T> | null) {
  const [result, setResult] = useState<Result<T>>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const { signal } = controller;
    request(signal)
      .then((data) => {
        if (!signal.aborted) setResult({ request, data });
      })
      .catch((cause: unknown) => {
        if (!signal.aborted)
          setResult({
            request,
            error: cause instanceof Error ? cause : new Error('Ошибка загрузки данных.'),
          });
      });
    return () => controller.abort();
  }, [request, attempt]);
  const current = result?.request === request ? result : undefined;
  function retry() {
    setResult(undefined);
    setAttempt((value) => value + 1);
  }
  function refresh() {
    setAttempt((value) => value + 1);
  }
  return {
    data: current?.data,
    error: current?.error,
    loading: !!request && !current,
    retry,
    refresh,
  };
}
