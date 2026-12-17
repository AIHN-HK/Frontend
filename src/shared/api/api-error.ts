import axios from 'axios';

export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'cancelled' | 'session-changed' | 'configuration';

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
    public readonly status?: number,
    public readonly outcomeUnknown = false,
    /** Machine-readable `code` from the Backend error body. */
    public readonly code?: string,
    /** Backend `message` and `errors`, for screens that explain a rejected form. */
    public readonly detail?: { message?: string; errors?: unknown },
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function errorBody(data: unknown): { code?: string; detail?: { message?: string; errors?: unknown } } {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
  const { code, message, errors } = data as Record<string, unknown>;
  const detail = {
    ...(typeof message === 'string' ? { message } : {}),
    ...(errors === undefined || errors === null ? {} : { errors }),
  };
  return {
    ...(typeof code === 'string' ? { code } : {}),
    ...(Object.keys(detail).length ? { detail } : {}),
  };
}

export function isApiErrorCode(error: unknown, code: string): boolean {
  return error instanceof ApiError && error.code === code;
}

/** Requests the Backend forwards to AI-Service; must outlast the Backend's own 10 s limit. */
export const AI_REQUEST_TIMEOUT_MS = 15_000;

/** Backend refused because AI-Service is busy or down. In both cases nothing was changed. */
export function aiBlockedMessage(error: unknown, unavailable: string): string | null {
  if (isApiErrorCode(error, 'CHAT_IN_PROGRESS')) return 'AIHN đang trả lời, bạn thử lại sau ít giây.';
  if (isApiErrorCode(error, 'AI_UNAVAILABLE') || isApiErrorCode(error, 'AI_NOT_CONFIGURED')) return unavailable;
  return null;
}

export function normalizeApiError(error: unknown, mutation: boolean): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isCancel(error)) return new ApiError('cancelled', 'Yêu cầu đã dừng.', undefined, mutation);
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError('timeout', 'Kết nối mất nhiều thời gian hơn dự kiến.', undefined, mutation);
    }
    if (error.response) {
      const { code, detail } = errorBody(error.response.data);
      return new ApiError('http', 'Chưa hoàn tất được yêu cầu.', error.response.status, mutation && error.response.status >= 500, code, detail);
    }
    return new ApiError('network', 'Chưa kết nối được. Kiểm tra mạng và thử lại.', undefined, mutation);
  }
  return new ApiError('configuration', 'Chưa gửi được yêu cầu.');
}
