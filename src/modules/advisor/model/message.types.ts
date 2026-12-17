export type AdvisorConnection = { sessionId: number; attemptId: number; userID: number; title: string | null };
export type TurnIdentity = { sessionId: number; turnId: string };
export type AdvisorPhase = 'idle' | 'awaiting' | 'queued' | 'streaming' | 'stopping' | 'completed' | 'failed' | 'cancelled' | 'unknown';
export type AdvisorTurn = { sessionId: number; turnId: string | null; question: string; answer: string; savedKeys: readonly string[] };
export type AdvisorSnapshot = {
  connection: 'idle' | 'connecting' | 'ready' | 'disconnected' | 'auth' | 'locked';
  connected: AdvisorConnection | null;
  phase: AdvisorPhase;
  turn: AdvisorTurn | null;
  authPending: boolean;
  notice: string | null;
};
export function isRecord(value: unknown): value is Record<string, unknown> { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }
export function isPositiveId(value: unknown): value is number { return typeof value === 'number' && Number.isSafeInteger(value) && value > 0; }
export function isTurnIdentity(value: unknown): value is TurnIdentity & Record<string, unknown> {
  return isRecord(value) && isPositiveId(value.sessionId) && typeof value.turnId === 'string' && value.turnId.length > 0 && value.turnId.length <= 200;
}
export function isBusy(phase: AdvisorPhase): boolean { return ['awaiting', 'queued', 'streaming', 'stopping'].includes(phase); }
/** AI-Service rejects longer questions. */
export const MAX_QUESTION_LENGTH = 5000;
export function validQuestion(content: string): boolean { return Boolean(content.trim()) && content.length <= MAX_QUESTION_LENGTH; }

export const CURATED_PROMPTS = [
  'Mình chưa biết mình thích gì',
  'Mình phân vân giữa 2 nghề',
  'Giải thích kết quả Holland giúp mình',
] as const;
