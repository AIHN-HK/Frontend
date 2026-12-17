import { describe, expect, it, vi } from 'vitest';
import type { AxiosInstance } from 'axios';
import { readJourneyMessages, readJourneyWelcome } from '@/modules/journey/api/journey.api';
import { appendNewer, flattenMessages } from '@/modules/journey/model/message-pages';
import type { JourneyMessage } from '@/modules/journey/model/journey.types';

const signal = () => new AbortController().signal;
const http = (data: unknown) => ({ get: vi.fn().mockResolvedValue({ status: 200, data: { status: 200, data } }) });
const asHttp = (value: ReturnType<typeof http>) => value as unknown as AxiosInstance;
const raw = { role: 'student', content: 'Chào', created_at: '2026-12-16T08:00:00.123000Z', session_no: 2, turn: 1, chat_session_id: '9', tools: [] };
const message = (minute: number, role: JourneyMessage['role'] = 'student'): JourneyMessage =>
  ({ role, content: `${role} ${minute}`, createdAt: `2026-12-16T08:${String(minute).padStart(2, '0')}:00Z`, sessionNo: 1 });

describe('journey chat contract', () => {
  it('maps messages, sends the time cursor only when paging, and outlasts the Backend timeout', async () => {
    const transport = http([raw]), active = signal();
    await expect(readJourneyMessages(asHttp(transport), null, active)).resolves.toEqual([{ role: 'student', content: 'Chào', createdAt: raw.created_at, sessionNo: 2 }]);
    expect(transport.get).toHaveBeenLastCalledWith('/api/v1/journey/messages', { signal: active, timeout: 15_000, params: { limit: 30 } });
    await readJourneyMessages(asHttp(transport), raw.created_at, active);
    expect(transport.get).toHaveBeenLastCalledWith('/api/v1/journey/messages', { signal: active, timeout: 15_000, params: { limit: 30, before: raw.created_at } });
  });
  it('rejects malformed messages instead of showing partial data', async () => {
    for (const bad of [{ ...raw, role: 'admin' }, { ...raw, content: {} }, { ...raw, created_at: 'hôm qua' }, { ...raw, session_no: 0 }])
      await expect(readJourneyMessages(asHttp(http([bad])), null, signal())).rejects.toThrow();
    await expect(readJourneyMessages(asHttp(http({ messages: [] })), null, signal())).rejects.toThrow();
  });
  it('reads the welcome, which is null after the first turn', async () => {
    await expect(readJourneyWelcome(asHttp(http({ welcome: 'Chào bạn', steps: [] })), signal())).resolves.toBe('Chào bạn');
    await expect(readJourneyWelcome(asHttp(http({ welcome: null })), signal())).resolves.toBeNull();
    await expect(readJourneyWelcome(asHttp(http({})), signal())).rejects.toThrow();
  });
});
describe('message pages', () => {
  it('shows newest-first pages as one list in time order, without overlaps', () => {
    const pages = [[message(3), message(3, 'agent')], [message(1), message(1, 'agent'), message(3)]];
    expect(flattenMessages(pages).map((item) => item.content)).toEqual(['student 1', 'agent 1', 'student 3', 'agent 3']);
    expect(flattenMessages([])).toEqual([]);
  });
  it('appends only messages after the last known one and leaves older pages alone', () => {
    const older = [message(1)], pages = [[message(2), message(3)], older];
    const next = appendNewer(pages, [message(1), message(3), message(4), message(5, 'agent')]);
    expect(next[0]!.map((item) => item.content)).toEqual(['student 2', 'student 3', 'student 4', 'agent 5']);
    expect(next[1]).toBe(older);
    expect(appendNewer([[]], [message(1)])).toEqual([[message(1)]]);
  });
});
