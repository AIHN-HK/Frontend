const draftKeys = (userId: number) => ({
  exact: [
    `aihn.assessment.likert5.v2.${userId}`,
    `aihn.assessment.boolean.v1.${userId}`,
    `aihn.assessment.start.v1.${userId}`,
    `aihn.profile.draft.v1.${userId}`,
  ],
  prefix: `aihn.advisor.draft.v1.${userId}.`,
});
const listeners = new Set<(userId: number) => void>();

/** Lets a module drop drafts it also keeps in memory. */
export function onUserDraftsCleared(listener: (userId: number) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Removes unsent work of one account from this browser. Profile edits survive a test restart. */
export function clearUserDrafts(userId: number, options: { keepProfile?: boolean } = {}): void {
  const { exact, prefix } = draftKeys(userId);
  const removable = options.keepProfile ? exact.filter((key) => !key.startsWith('aihn.profile.')) : exact;
  for (const read of [() => window.sessionStorage, () => window.localStorage]) {
    try {
      const storage = read();
      const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
      for (const key of keys) {
        if (key && (removable.includes(key) || key.startsWith(prefix))) storage.removeItem(key);
      }
    } catch {
      /* Ignore browser storage restrictions during cleanup. */
    }
  }
  for (const listener of listeners) listener(userId);
}
