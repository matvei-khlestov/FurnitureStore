import { API_BASE_URL } from '../../config/env';
import { ApiError, httpError } from './ApiError';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  expectedStatus?: number;
  allowNoContent?: boolean;
  headers?: HeadersInit;
  token?: string;
  body?: object;
  signal?: AbortSignal;
  query?: URLSearchParams;
}

type Validator<T> = (value: unknown) => value is T;

export function httpRequest(
  path: string,
  options: RequestOptions & { responseType: 'blob' },
): Promise<{ blob: Blob; headers: Headers }>;
export function httpRequest<T>(
  path: string,
  options: RequestOptions & { validate: Validator<T>; allowNoContent?: false },
): Promise<T>;
export function httpRequest<T>(
  path: string,
  options: RequestOptions & { validate: Validator<T>; allowNoContent: boolean },
): Promise<T | undefined>;
export function httpRequest(path: string, options?: RequestOptions): Promise<unknown>;
export async function httpRequest(
  path: string,
  options: RequestOptions & { validate?: Validator<unknown>; responseType?: 'blob' } = {},
): Promise<unknown> {
  const { method = 'GET', token, body, signal, query } = options;
  const url = API_BASE_URL + '/' + path.replace(/^\/+/, '') + (query?.size ? '?' + query : '');
  const headers = new Headers(options.headers);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (token) headers.set('Authorization', 'Bearer ' + token);

  let payload: FormData | string | undefined;
  if (body instanceof FormData) {
    headers.delete('Content-Type');
    payload = body;
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  let response: Response;
  let text: string;
  try {
    signal?.throwIfAborted();
    response = await fetch(url, { method, headers, body: payload, signal });
    if (response.ok && options.responseType === 'blob') {
      if (response.status !== options.expectedStatus && options.expectedStatus !== undefined)
        throw new ApiError({
          status: response.status,
          path,
          code: 'INVALID_RESPONSE',
          message: 'Сервер не вернул файл.',
        });
      const blob = await response.blob();
      signal?.throwIfAborted();
      return { blob, headers: response.headers };
    }
    text = await response.text();
    signal?.throwIfAborted();
  } catch (cause) {
    signal?.throwIfAborted();
    if (cause instanceof ApiError) throw cause;
    throw new ApiError(
      {
        status: 0,
        path,
        code: 'NETWORK_ERROR',
        message: 'Не удалось связаться с сервером. Проверьте подключение к сети.',
      },
      cause,
    );
  }

  const { status, ok } = response;
  let data: unknown;
  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch (cause) {
      if (!ok) throw httpError(status, path, null);
      throw new ApiError(
        {
          status,
          path,
          code: 'INVALID_RESPONSE',
          message: 'Сервер вернул некорректный ответ.',
        },
        cause,
      );
    }
  }
  if (!ok) throw httpError(status, path, data);
  if (options.allowNoContent && status === 204 && data === undefined) return;
  if (
    (options.expectedStatus !== undefined && status !== options.expectedStatus) ||
    (options.validate && !options.validate(data))
  ) {
    throw new ApiError({
      status,
      path,
      code: 'INVALID_RESPONSE',
      message: 'Сервер вернул данные в неожиданном формате.',
    });
  }
  return data;
}
