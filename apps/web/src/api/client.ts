import { ApiErrorEnvelopeSchema, type ErrorCode } from '@physiotwin/shared';
import { useAuthStore } from '../stores/auth.store';

const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api/v1';

export class ApiClientError extends Error {
  public readonly code: ErrorCode | 'NETWORK_ERROR';
  public readonly httpStatus: number;
  public readonly requestId: string | undefined;

  constructor(params: {
    code: ErrorCode | 'NETWORK_ERROR';
    message: string;
    httpStatus: number;
    requestId?: string;
  }) {
    super(params.message);
    this.code = params.code;
    this.httpStatus = params.httpStatus;
    this.requestId = params.requestId;
  }
}

async function parseErrorResponse(res: Response): Promise<ApiClientError> {
  try {
    const json: unknown = await res.json();
    const parsed = ApiErrorEnvelopeSchema.safeParse(json);
    if (parsed.success) {
      return new ApiClientError({
        code: parsed.data.error.code,
        message: parsed.data.error.message,
        httpStatus: parsed.data.error.httpStatus,
        requestId: parsed.data.error.requestId
      });
    }
  } catch {
    // Fallback below if body is not valid JSON
  }
  return new ApiClientError({
    code: 'SYSTEM_INTERNAL_ERROR',
    message: `Request failed with status ${res.status}`,
    httpStatus: res.status
  });
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'PhysioTwin' }
  });
  if (!res.ok) {
    useAuthStore.getState().clearSession();
    return null;
  }
  const data = (await res.json()) as { accessToken?: unknown };
  if (typeof data.accessToken !== 'string') {
    useAuthStore.getState().clearSession();
    return null;
  }
  useAuthStore.getState().setAccessToken(data.accessToken);
  return data.accessToken;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retryOnExpiry: boolean = true
): Promise<T> {
  const token = useAuthStore.getState().accessToken;
  const headers = new Headers(options.headers);
  headers.set('X-Requested-With', 'PhysioTwin');
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token !== null) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include'
    });
  } catch {
    throw new ApiClientError({
      code: 'NETWORK_ERROR',
      message: 'Unable to reach PhysioTwin API server.',
      httpStatus: 0
    });
  }

  if (res.status === 401 && retryOnExpiry && !path.startsWith('/auth/')) {
    const newToken = await tryRefreshAccessToken();
    if (newToken !== null) {
      return apiRequest<T>(path, options, false);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}
