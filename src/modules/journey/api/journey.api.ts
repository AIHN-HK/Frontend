import type { AxiosInstance } from 'axios';
import { z } from 'zod';
import { AI_REQUEST_TIMEOUT_MS, ApiError } from '@/shared/api/api-error';
import type { JourneyMessage } from '../model/journey.types';

export const MESSAGE_PAGE_SIZE = 30;

const welcomeSchema = z.object({ welcome: z.string().nullable() });
const messageSchema = z.object({
  role: z.enum(['student', 'agent']),
  content: z.string().max(256_000),
  created_at: z.iso.datetime({ offset: true }),
  session_no: z.number().int().positive(),
});

function unwrap<T>(schema: z.ZodType<T>, body: unknown, message: string): T {
  const parsed = z.object({ data: schema }).safeParse(body);
  if (!parsed.success) throw new ApiError('configuration', message);
  return parsed.data.data as T;
}

/** Fixed greeting shown until the student's first turn; null afterwards. */
export async function readJourneyWelcome(http: AxiosInstance, signal: AbortSignal): Promise<string | null> {
  const response = await http.get<unknown>('/api/v1/journey', { signal, timeout: AI_REQUEST_TIMEOUT_MS });
  return unwrap(welcomeSchema, response.data, 'Dữ liệu hành trình không hợp lệ.').welcome;
}

/** One page of the chat, oldest first: the newest messages sent before `before`. */
export async function readJourneyMessages(
  http: AxiosInstance,
  before: string | null,
  signal?: AbortSignal,
): Promise<JourneyMessage[]> {
  const response = await http.get<unknown>('/api/v1/journey/messages', {
    signal,
    timeout: AI_REQUEST_TIMEOUT_MS,
    params: { limit: MESSAGE_PAGE_SIZE, ...(before ? { before } : {}) },
  });
  return unwrap(z.array(messageSchema), response.data, 'Tin nhắn không hợp lệ.').map((item) => ({
    role: item.role,
    content: item.content,
    createdAt: item.created_at,
    sessionNo: item.session_no,
  }));
}
