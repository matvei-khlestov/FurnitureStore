import type { ApiErrorResponse, FieldError } from '../../types/api.types';

export class ApiError extends Error implements ApiErrorResponse {
  readonly status: number;
  readonly code: string;
  readonly path: string;
  readonly timestamp: string;
  readonly fieldErrors: FieldError[];

  constructor(
    error: Omit<ApiErrorResponse, 'timestamp' | 'fieldErrors'> &
      Partial<Pick<ApiErrorResponse, 'timestamp' | 'fieldErrors'>>,
    cause?: unknown,
  ) {
    super(error.message, { cause });
    this.name = 'ApiError';
    this.status = error.status;
    this.code = error.code;
    this.path = error.path;
    this.timestamp = error.timestamp ?? new Date().toISOString();
    this.fieldErrors = error.fieldErrors ?? [];
  }
}

function isFieldError(value: unknown): value is FieldError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'field' in value &&
    typeof value.field === 'string' &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function httpError(status: number, path: string, data: unknown): ApiError {
  const error = data && typeof data === 'object' ? data : {};
  return new ApiError({
    status,
    path: 'path' in error && typeof error.path === 'string' ? error.path : path,
    timestamp:
      'timestamp' in error && typeof error.timestamp === 'string' ? error.timestamp : undefined,
    code: 'code' in error && typeof error.code === 'string' ? error.code : 'HTTP_ERROR',
    message:
      'message' in error && typeof error.message === 'string' && error.message.trim()
        ? error.message
        : 'Не удалось выполнить запрос. Попробуйте ещё раз.',
    fieldErrors:
      'fieldErrors' in error && Array.isArray(error.fieldErrors)
        ? error.fieldErrors.filter(isFieldError)
        : [],
  });
}
