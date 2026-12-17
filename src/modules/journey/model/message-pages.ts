import { messageKey } from './journey.types';
import type { JourneyMessage } from './journey.types';

/** Pages arrive newest page first, each one oldest message first. */
export function flattenMessages(pages: readonly (readonly JourneyMessage[])[]): JourneyMessage[] {
  const seen = new Set<string>();
  return [...pages].reverse().flat().filter((message) => {
    const key = messageKey(message);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Adds what the server stored after the last known message to the newest page. */
export function appendNewer(
  pages: readonly JourneyMessage[][],
  latest: readonly JourneyMessage[],
): JourneyMessage[][] {
  const [newest = [], ...older] = pages;
  const last = newest.at(-1);
  const after = last ? Date.parse(last.createdAt) : Number.NEGATIVE_INFINITY;
  return [[...newest, ...latest.filter((message) => Date.parse(message.createdAt) > after)], ...older];
}
