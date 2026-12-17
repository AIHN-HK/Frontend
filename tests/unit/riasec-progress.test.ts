import { expect, test } from 'vitest';
import { summarizeRiasecProgress } from '@/modules/assessment/testing/model/riasec-progress';

const questions = [{ id: 1, type: 'I' }, { id: 2, type: 'I' }, { id: 3, type: 'S' }] as const;
test('unanswered RIASEC groups stay unknown, including groups with no questions', () => {
  const result = summarizeRiasecProgress(questions, {});
  expect(result.values).toEqual({ R: null, I: null, A: null, S: null, E: null, C: null });
  expect(result.groups.find(group => group.code === 'I')).toEqual({ code: 'I', total: 2, answered: 0, scored: 0, percentage: null });
});
test('the lowest level is a real zero; "Không rõ" is answered but not scored', () => {
  const result = summarizeRiasecProgress(questions, { '1': 0, '3': null });
  expect(result.values.I).toBe(0);
  expect(result.values.S).toBeNull();
  expect(result.groups.find(group => group.code === 'S')).toMatchObject({ answered: 1, scored: 0 });
});
test('live ratios use scored questions and recalculate when an answer changes', () => {
  expect(summarizeRiasecProgress(questions, { '1': 4 }).values.I).toBe(100);
  expect(summarizeRiasecProgress(questions, { '1': 4, '2': 1 }).values.I).toBe(62.5);
  expect(summarizeRiasecProgress(questions, { '1': 4, '2': null }).values.I).toBe(100);
});
test('orphan answers are ignored without modifying the catalog or draft', () => {
  const answers = Object.freeze({ '1': 0, '99': 4 } as const);
  const result = summarizeRiasecProgress(questions, answers);
  expect(result.groups.reduce((sum, group) => sum + group.answered, 0)).toBe(1);
  expect(answers).toEqual({ '1': 0, '99': 4 });
  expect(summarizeRiasecProgress([], answers).values.I).toBeNull();
});
