import { AxiosError, AxiosHeaders } from 'axios';
import { expect, it } from 'vitest';
import { aiBlockedMessage, isApiErrorCode, normalizeApiError } from '@/shared/api/api-error';

const failure = (status: number, data: unknown) => {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('failed', 'ERR', config, null, { status, statusText: '', headers: {}, config, data });
};

it('keeps the Backend code and explanation beside the neutral message', () => {
  const error = normalizeApiError(failure(409, { statusCode: 409, code: 'ASSESSMENT_ALREADY_COMPLETED', message: 'Đã làm', errors: [{ field: 'a' }] }), true);
  expect(error).toMatchObject({ kind: 'http', status: 409, code: 'ASSESSMENT_ALREADY_COMPLETED', message: 'Chưa hoàn tất được yêu cầu.', outcomeUnknown: false });
  expect(error.detail).toEqual({ message: 'Đã làm', errors: [{ field: 'a' }] });
  expect(isApiErrorCode(error, 'ASSESSMENT_ALREADY_COMPLETED')).toBe(true);
});
it('accepts error bodies that are not the Backend shape', () => {
  for (const data of [undefined, null, '<html>', [], { code: 5, message: {} }]) {
    const error = normalizeApiError(failure(502, data), true);
    expect(error).toMatchObject({ status: 502, outcomeUnknown: true }); expect(error.code).toBeUndefined(); expect(error.detail).toBeUndefined();
  }
});
it('explains a busy or unavailable AI-Service and leaves other errors to the screen', () => {
  expect(aiBlockedMessage(normalizeApiError(failure(423, { code: 'CHAT_IN_PROGRESS' }), true), 'Sau nhé')).toContain('đang trả lời');
  expect(aiBlockedMessage(normalizeApiError(failure(503, { code: 'AI_UNAVAILABLE' }), true), 'Sau nhé')).toBe('Sau nhé');
  expect(aiBlockedMessage(normalizeApiError(failure(503, { code: 'AI_NOT_CONFIGURED' }), true), 'Sau nhé')).toBe('Sau nhé');
  expect(aiBlockedMessage(normalizeApiError(failure(500, {}), true), 'Sau nhé')).toBeNull();
});
