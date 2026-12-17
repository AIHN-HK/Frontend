export type HistoryResult = {
  attemptId: number;
  attemptNumber?: number;
  finishAt: string;
  analyzeType: 'NORMAL' | 'ALL_HIGH' | 'ALL_LOW' | 'OPPOSITE';
  primaryAnalyze: { code: string; title: string; description: string | null } | null;
};

export const riasecCodes = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
export type RiasecCode = typeof riasecCodes[number];
export type AssessmentQuestion = { id: number; content: string; type: RiasecCode; dimension: 'PERSONA' | 'ABILITY' | 'INTEREST' | null };
export type AssessmentScope = { ownerId: number; revision: number };
export type AssessmentAttempt = { id: number; userId: number; totalQuestions: number };
export type AssessmentScores = Record<RiasecCode, number>;
export type AssessmentConfirmation = { attemptId: number; scores: AssessmentScores; topCode: string };
/** 0 Rất không thích … 4 Rất thích; null is "Không rõ": answered, but not scored. */
export type AnswerValue = 0 | 1 | 2 | 3 | 4 | null;
export const ANSWER_MAX = 4;
export function isAnswerValue(value: unknown): value is AnswerValue {
  return value === null || value === 0 || value === 1 || value === 2 || value === 3 || value === 4;
}
export type AssessmentDraft = {
  version: 2;
  scale: 'likert5';
  ownerId: number;
  attemptId: number;
  totalQuestions: number;
  questions: AssessmentQuestion[];
  answers: Record<string, AnswerValue>;
  index: number;
  needsReview: boolean;
};

export type AssessmentResult = {
  attemptId: number;
  attemptNumber?: number;
  scores: AssessmentScores;
  topCode: string;
  ranked: { type: RiasecCode; score: number; rank: number }[];
};
export type AssessmentPercentages = Record<RiasecCode, number | null>;
/** `answered` counts the scored questions of each group; a group with none has no percentage. */
export type AssessmentNormalization = { answered: AssessmentScores; percentages: AssessmentPercentages; totalQuestions: number };
export type AssessmentAnalysisItem = {
  code: string;
  title: string;
  description: string | null;
  personality: string[];
  strengths: string[];
  weaknesses: string[];
  careers: string[];
};
export type AssessmentAnalysis = { finishAt: string; items: AssessmentAnalysisItem[] };
