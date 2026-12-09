import type { AxiosInstance } from 'axios';
import { ApiError } from '@/shared/api/api-error';
export { readCurrentUserAvatar as readAvatar } from '@/shared/session/avatar';

export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
export function avatarFileError(file: File): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return 'Chọn ảnh JPG, PNG hoặc WebP.';
  if (!file.size || file.size > MAX_AVATAR_BYTES) return 'Ảnh tối đa 5 MB.';
  return null;
}

export async function uploadAvatar(http: AxiosInstance, file: File, signal: AbortSignal): Promise<void> {
  const invalid = avatarFileError(file);
  if (invalid) throw new ApiError('configuration', invalid);
  const body = new FormData(); body.append('avatar', file);
  const response = await http.put<unknown>('/api/v1/users/me/avatar', body, { signal });
  const envelope = response.data as { status?: unknown; data?: { saved?: unknown } } | null;
  if (response.status !== 200 || envelope?.status !== 200 || envelope.data?.saved !== true) {
    throw new ApiError('configuration', 'Chưa xác nhận đã lưu ảnh.', undefined, true);
  }
}
