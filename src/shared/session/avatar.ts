import type { AxiosInstance } from 'axios';
import { useQuery } from '@tanstack/react-query';
import { useHttpClient } from '@/shared/api/api-context';
import { ApiError } from '@/shared/api/api-error';
import { useSession } from './session';

export const currentUserAvatarKey = (ownerId: number, revision: number) =>
  ['profile-avatar', ownerId, revision] as const;

export async function readCurrentUserAvatar(
  http: AxiosInstance,
  signal: AbortSignal,
): Promise<Blob | null> {
  try {
    const response = await http.get<Blob>('/api/v1/users/me/avatar', {
      signal,
      responseType: 'blob',
    });
    if (
      response.status !== 200 ||
      !(response.data instanceof Blob) ||
      response.data.type !== 'image/webp' ||
      !response.data.size
    ) {
      throw new ApiError('configuration', 'Không đọc được ảnh đại diện.');
    }
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function useCurrentUserAvatarQuery() {
  const http = useHttpClient();
  const current = useSession();
  return useQuery({
    queryKey: currentUserAvatarKey(current.user?.id ?? 0, current.revision),
    queryFn: ({ signal }) => readCurrentUserAvatar(http, signal),
    enabled: current.status === 'authenticated',
    retry: false,
  });
}
