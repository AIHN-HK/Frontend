import { ANSWER_MAX, riasecCodes } from '../../model/assessment.types';
import type { AnswerValue, AssessmentPercentages, AssessmentQuestion } from '../../model/assessment.types';

export function summarizeRiasecProgress(questions: readonly Pick<AssessmentQuestion, 'id' | 'type'>[], answers: Readonly<Record<string, AnswerValue>>) {
  const groups = riasecCodes.map(code => {
    const entries = questions.filter(question => question.type === code);
    const values = entries.map(question => answers[String(question.id)]).filter(value => value !== undefined);
    // "Không rõ" counts as answered but stays out of the ratio, as on the server.
    const scored = values.filter(value => value !== null);
    const sum = scored.reduce<number>((total, value) => total + value, 0);
    return { code, total: entries.length, answered: values.length, scored: scored.length,
      percentage: scored.length ? sum / (scored.length * ANSWER_MAX) * 100 : null };
  });
  const values = Object.fromEntries(groups.map(group => [group.code, group.percentage])) as AssessmentPercentages;
  return { groups, values };
}
