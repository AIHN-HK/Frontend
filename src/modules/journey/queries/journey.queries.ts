import { useCallback } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import type { InfiniteData } from '@tanstack/react-query';
import { useHttpClient } from '@/shared/api/api-context';
import { useSession } from '@/shared/session/session';
import { MESSAGE_PAGE_SIZE, readJourneyMessages, readJourneyWelcome } from '../api/journey.api';
import { appendNewer } from '../model/message-pages';
import type { JourneyMessage } from '../model/journey.types';

const journeyKey = (ownerId: number | undefined, revision: number, part: 'welcome' | 'messages') =>
  ['journey', ownerId, revision, part] as const;

export function useJourneyWelcomeQuery() {
  const http = useHttpClient(), current = useSession();
  return useQuery({
    queryKey: journeyKey(current.user?.id, current.revision, 'welcome'),
    queryFn: ({ signal }) => readJourneyWelcome(http, signal),
    enabled: current.status === 'authenticated', retry: false, refetchOnWindowFocus: false,
  });
}

export function useJourneyMessagesQuery() {
  const http = useHttpClient(), current = useSession();
  return useInfiniteQuery({
    queryKey: journeyKey(current.user?.id, current.revision, 'messages'),
    initialPageParam: null as string | null,
    queryFn: ({ signal, pageParam }) => readJourneyMessages(http, pageParam, signal),
    getNextPageParam: (page) => (page.length < MESSAGE_PAGE_SIZE ? undefined : page[0]?.createdAt),
    enabled: current.status === 'authenticated', retry: false, refetchOnWindowFocus: false,
  });
}

/** Call after a completed turn: reads only the new messages instead of every loaded page. */
export function useAppendLatestMessages() {
  const http = useHttpClient(), queryClient = useQueryClient(), current = useSession();
  const ownerId = current.user?.id, revision = current.revision;
  return useCallback(async () => {
    const queryKey = journeyKey(ownerId, revision, 'messages');
    const latest = await readJourneyMessages(http, null);
    // An older page still loading would write back the list it started from.
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData<InfiniteData<JourneyMessage[], string | null>>(queryKey, (data) =>
      data && { ...data, pages: appendNewer(data.pages, latest) });
  }, [http, ownerId, queryClient, revision]);
}
