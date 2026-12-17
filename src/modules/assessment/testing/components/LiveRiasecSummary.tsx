import { RadarChart } from '@/shared/ui/ce/RadarChart';
import type { AnswerValue, AssessmentQuestion } from '../../model/assessment.types';
import { summarizeRiasecProgress } from '../model/riasec-progress';
import styles from './LiveRiasecSummary.module.css';

export function LiveRiasecSummary({
  questions,
  answers,
}: {
  questions: readonly Pick<AssessmentQuestion, 'id' | 'type'>[];
  answers: Readonly<Record<string, AnswerValue>>;
}) {
  const { values } = summarizeRiasecProgress(questions, answers);
  return (
    <div className={styles.summary} data-live-riasec="">
      <RadarChart
        values={values}
        showPartial
        label="Biểu đồ câu trả lời RIASEC tạm thời, chưa phải kết quả Holland"
      />
    </div>
  );
}
