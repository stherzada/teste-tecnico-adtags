import { isApiErrorBody, type ApiErrorCode, type FieldErrors } from '@adtags/shared';

export const CONNECTION_ERROR_MESSAGE =
  'Não foi possível falar com o servidor. Verifique sua conexão e tente novamente.';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: ApiErrorCode;
  readonly fields?: FieldErrors;

  constructor(message: string, status: number, code?: ApiErrorCode, fields?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(CONNECTION_ERROR_MESSAGE, 0);
  }

  if (response.status === 204) return undefined as T;

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(CONNECTION_ERROR_MESSAGE, response.status);
  }

  if (!response.ok) {
    if (isApiErrorBody(body)) {
      const { message, code, fields } = body.error;
      throw new ApiError(message, response.status, code, fields);
    }
    throw new ApiError(CONNECTION_ERROR_MESSAGE, response.status);
  }

  return body as T;
}
