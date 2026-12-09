import type { AxiosInstance } from 'axios';
import { ApiError } from '@/shared/api/api-error';
import type { SessionTokens } from '@/shared/session/session.types';
import type { AuthApi } from '../model/auth.types';
import { object, parseTokens, parseUser, unwrap } from '../model/auth-response';
import type { RegistrationFields } from '../model/registration-draft';

export type OtpFlow = (RegistrationFields & { purpose: 'registration' }) | { purpose: 'password-recovery'; email: string };

export async function sendRecoveryOtp(http: AxiosInstance, email: string, signal: AbortSignal): Promise<void> {
  const input = { email: email.trim() };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new ApiError('configuration', 'Nhập email hợp lệ.');
  try {
    const response = await http.post('/api/v1/auth/forgot-password/send-otp', input, { signal });
    const envelope = response.data as { status?: unknown; data?: { sent?: unknown } } | null;
    if (response.status !== 201 || envelope?.status !== 201 || envelope.data?.sent !== true) {
      throw new ApiError('configuration', 'Chưa xác nhận đã gửi mã OTP.', undefined, true);
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) throw new ApiError('http', 'Chưa gửi được mã. Kiểm tra email đã đăng ký.', 409);
    if (error instanceof ApiError && error.status === 429) throw new ApiError('http', 'Bạn vừa yêu cầu mã. Chờ một chút rồi thử lại.', 429);
    throw error;
  }
}

export async function resetPassword(http: AxiosInstance, input: { email: string; otp: string; newPassword: string }, signal: AbortSignal): Promise<void> {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) || !/^\d{6}$/.test(input.otp)
    || input.newPassword.length < 8 || input.newPassword.length > 72) {
    throw new ApiError('configuration', 'Thông tin đặt lại mật khẩu không hợp lệ.');
  }
  try {
    const response = await http.post('/api/v1/auth/reset-password', { email: input.email, otp: input.otp, newPassword: input.newPassword }, { signal });
    const envelope = response.data as { status?: unknown; data?: { reset?: unknown } } | null;
    if (response.status !== 201 || envelope?.status !== 201 || envelope.data?.reset !== true) {
      throw new ApiError('configuration', 'Chưa xác nhận đã đổi mật khẩu.', undefined, true);
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) throw new ApiError('http', 'Mã chưa đúng hoặc đã hết hạn. Xác thực lại để tiếp tục.', 401);
    if (error instanceof ApiError && error.status === 409) throw new ApiError('http', 'Chưa đặt lại được mật khẩu. Bắt đầu lại bước khôi phục.', 409);
    if (error instanceof ApiError && error.status === 429) throw new ApiError('http', 'Bạn đã thử nhiều lần. Chờ một chút rồi thử lại.', 429);
    throw error;
  }
}

export async function changePassword(
  http: AxiosInstance,
  input: { currentPassword: string; newPassword: string; confirmPassword: string },
  signal?: AbortSignal,
): Promise<SessionTokens | null> {
  if (!input.currentPassword) {
    throw new ApiError('configuration', 'Vui lòng nhập mật khẩu hiện tại.');
  }
  if (input.newPassword.length < 8 || input.newPassword.length > 72) {
    throw new ApiError('configuration', 'Mật khẩu mới cần từ 8 đến 72 ký tự.');
  }
  if (input.newPassword !== input.confirmPassword) {
    throw new ApiError('configuration', 'Hai mật khẩu mới chưa khớp.');
  }
  if (input.currentPassword === input.newPassword) {
    throw new ApiError('configuration', 'Mật khẩu mới phải khác mật khẩu hiện tại.');
  }
  try {
    const response = await http.post(
      '/api/v1/auth/change-password',
      {
        currentPassword: input.currentPassword,
        newPassword: input.newPassword,
        confirmPassword: input.confirmPassword,
      },
      { signal },
    );
    const envelope = response.data as {
      status?: unknown;
      data?: { changed?: unknown; accessToken?: unknown; refreshToken?: unknown };
    } | null;
    if (response.status !== 200 || envelope?.status !== 200 || envelope.data?.changed !== true) {
      throw new ApiError('configuration', 'Chưa xác nhận đã đổi mật khẩu.', undefined, true);
    }
    if (
      typeof envelope.data.accessToken === 'string' &&
      envelope.data.accessToken.length > 0 &&
      typeof envelope.data.refreshToken === 'string' &&
      envelope.data.refreshToken.length > 0
    ) {
      return parseTokens(envelope.data as Record<string, unknown>);
    }
    return null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) {
      throw new ApiError('http', 'Bạn đã thử nhiều lần. Chờ một chút rồi thử lại.', 429);
    }
    throw error;
  }
}

export async function verifyOtp(http: AxiosInstance, flow: OtpFlow, otp: string, signal: AbortSignal): Promise<void> {
  if (!/^\d{6}$/.test(otp)) throw new ApiError('configuration', 'Nhập đủ 6 chữ số.');
  const registration = flow.purpose === 'registration';
  const payload = registration ? { email: flow.email, fullname: flow.fullname, password: flow.password, yob: flow.yob, phone: flow.phone, otpCode: otp } : { email: flow.email, otp };
  try {
    const response = await http.post(registration ? '/api/v1/auth/register' : '/api/v1/auth/verify-forget-password-otp', payload, { signal });
    const envelope = response.data as { status?: unknown; data?: { user?: { id?: unknown; email?: unknown; fullname?: unknown } } | boolean } | null;
    const user = envelope?.data && typeof envelope.data === 'object' ? envelope.data.user : undefined;
    const valid = registration ? user && Number.isSafeInteger(user.id) && (user.id as number) > 0 && user.email === flow.email && typeof user.fullname === 'string' : envelope?.data === true;
    if (response.status !== 201 || envelope?.status !== response.status || !valid) {
      throw new ApiError('configuration', 'Chưa xác nhận đã xác thực xong. Kiểm tra trước khi thử lại.', undefined, true);
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) throw new ApiError('http', 'Mã chưa đúng hoặc đã hết hạn. Kiểm tra mã hoặc yêu cầu mã mới.', 401);
    if (error instanceof ApiError && error.status === 409) throw new ApiError('http', 'Email đã có tài khoản. Đăng nhập hoặc dùng email khác.', 409);
    if (error instanceof ApiError && error.status === 429) throw new ApiError('http', 'Bạn đã thử nhiều lần. Chờ một chút rồi thử lại.', 429);
    throw error;
  }
}

export async function resendOtp(http: AxiosInstance, flow: OtpFlow, signal: AbortSignal): Promise<void> {
  try {
    const path = flow.purpose === 'registration' ? '/api/v1/auth/register/resend-otp' : '/api/v1/auth/forgot-password/resend-otp';
    const response = await http.post(path, { email: flow.email }, { signal });
    const envelope = response.data as { status?: unknown; data?: { sent?: unknown } } | null;
    if (response.status !== 201 || envelope?.status !== response.status || envelope.data?.sent !== true) {
      throw new ApiError('configuration', 'Chưa xác nhận đã gửi lại mã. Kiểm tra email trước khi gửi tiếp.', undefined, true);
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) throw new ApiError('http', 'Bạn vừa yêu cầu mã. Chờ một chút rồi thử lại.', 429);
    if (error instanceof ApiError && error.status === 409) throw new ApiError('http', flow.purpose === 'registration' ? 'Email đã có tài khoản. Bạn có thể đăng nhập.' : 'Chưa gửi được mã. Kiểm tra lại email.', 409);
    throw error;
  }
}

export async function sendRegistrationOtp(http: AxiosInstance, email: string, signal: AbortSignal): Promise<void> {
  try {
    const response = await http.post('/api/v1/auth/register/send-otp', { email: email.trim() }, { signal });
    const envelope = response.data as { status?: unknown; data?: { sent?: unknown } } | null;
    if (!envelope || envelope.status !== response.status || envelope.data?.sent !== true) {
      throw new ApiError('configuration', 'Chưa xác nhận đã gửi mã OTP. Kiểm tra email trước khi gửi lại.', undefined, true);
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) throw new ApiError('http', 'Email đã có tài khoản. Đăng nhập hoặc dùng email khác.', 409);
    if (error instanceof ApiError && error.status === 429) throw new ApiError('http', 'Bạn đã yêu cầu nhiều mã OTP. Chờ một chút rồi thử lại.', 429);
    throw error;
  }
}

export function createAuthApi(http: AxiosInstance): AuthApi {
  const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });
  return {
    login: async input => {
      try {
        const data = object(unwrap((await http.post('/api/v1/auth/login', { email: input.email.trim(), password: input.password })).data));
        return { user: parseUser(data.user, true), tokens: parseTokens(data) };
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) throw new ApiError('http', 'Email hoặc mật khẩu không đúng.', 401);
        if (error instanceof ApiError && error.status === 429) throw new ApiError('http', 'Bạn đã thử nhiều lần. Chờ một chút rồi thử lại.', 429);
        throw error;
      }
    },
    identity: async token => {
      try { return parseUser(unwrap((await http.post('/api/v1/auth/test-authorization', {}, bearer(token))).data)); }
      catch (error) {
        // The existing USER identity endpoint rejects ADMIN; verify it with admin/me.
        if (!(error instanceof ApiError) || error.status !== 403) throw error;
        const user = parseUser(unwrap((await http.get('/api/v1/admin/me', bearer(token))).data));
        if (user.role !== 'ADMIN') throw new ApiError('configuration', 'Không thể xác minh tài khoản quản trị.');
        return user;
      }
    },
    refresh: async token => parseTokens(unwrap((await http.post('/api/v1/auth/refresh', {}, bearer(token))).data)),
    logout: async token => { await http.post('/api/v1/auth/logout', {}, bearer(token)); },
  };
}
