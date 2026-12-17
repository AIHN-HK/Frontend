import { isAnswerValue } from '../../model/assessment.types';
import type { AssessmentDraft } from '../../model/assessment.types';
import { isAssessmentQuestion } from '../../model/assessment.validation';

type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type DraftRead = { kind: 'ready'; draft: AssessmentDraft } | { kind: 'missing' | 'incompatible' | 'unavailable' };
export const draftKey = (ownerId: number) => `aihn.assessment.likert5.v2.${ownerId}`;
// Yes/No drafts cannot become five-point answers, and the server now reopens an unfinished attempt itself.
const legacyKeys = (ownerId: number) => [`aihn.assessment.boolean.v1.${ownerId}`, `aihn.assessment.start.v1.${ownerId}`];
const positive = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);

function valid(value: unknown, ownerId: number): value is AssessmentDraft {
  if (!record(value) || value.version !== 2 || value.scale !== 'likert5' || value.ownerId !== ownerId ||
    !positive(ownerId) || !positive(value.attemptId) || !positive(value.totalQuestions) || value.totalQuestions > 1000 ||
    !Array.isArray(value.questions) || value.questions.length !== value.totalQuestions || !value.questions.every(isAssessmentQuestion) ||
    !Number.isSafeInteger(value.index) || (value.index as number) < 0 || (value.index as number) >= value.questions.length ||
    typeof value.needsReview !== 'boolean' || !record(value.answers)) return false;
  const ids = new Set(value.questions.map(question => String(question.id)));
  return ids.size === value.questions.length && Object.entries(value.answers).every(([id, answer]) => ids.has(id) && isAnswerValue(answer));
}

export function createAssessmentDraftStore(storage: StoragePort) {
  const read = (ownerId: number): DraftRead => {
    let raw: string | null;
    try {
      for (const key of legacyKeys(ownerId)) storage.removeItem(key);
      raw = storage.getItem(draftKey(ownerId));
    } catch { return { kind: 'unavailable' }; }
    if (raw === null) return { kind: 'missing' };
    try { const value: unknown = JSON.parse(raw); return valid(value, ownerId) ? { kind: 'ready', draft: value } : { kind: 'incompatible' }; }
    catch { return { kind: 'incompatible' }; }
  };
  return {
    read,
    write(ownerId: number, draft: AssessmentDraft): boolean {
      if (!valid(draft, ownerId)) return false;
      try { storage.setItem(draftKey(ownerId), JSON.stringify(draft)); return true; } catch { return false; }
    },
    clear(ownerId: number, attemptId: number): boolean {
      const existing = read(ownerId);
      if (existing.kind !== 'ready' || existing.draft.attemptId !== attemptId) return false;
      try { storage.removeItem(draftKey(ownerId)); return true; } catch { return false; }
    },
    discard(ownerId: number): boolean {
      try { storage.removeItem(draftKey(ownerId)); return true; } catch { return false; }
    },
  };
}

// Resolve Storage lazily so denied browser access becomes an honest UI state.
export const assessmentDraftStore = createAssessmentDraftStore({
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: key => window.localStorage.removeItem(key),
});
