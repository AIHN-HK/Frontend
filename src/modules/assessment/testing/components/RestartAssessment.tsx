import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { aiBlockedMessage, ApiError } from '@/shared/api/api-error';
import { useHttpClient } from '@/shared/api/api-context';
import { clearUserDrafts } from '@/shared/session/user-drafts';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { resetAssessment } from '../../api/assessment.api';
import { isAssessmentScopeCurrent } from '../../queries/assessment.queries';
import type { AssessmentScope } from '../../model/assessment.types';
import styles from '../pages/HollandTestPage.module.css';

function failureMessage(error: unknown): string {
  const blocked = aiBlockedMessage(error, 'Chưa xóa được, bạn thử lại sau.');
  if (blocked) return blocked;
  return error instanceof ApiError && error.outcomeUnknown
    ? 'Chưa xác nhận được việc xóa. Bạn kiểm tra mạng rồi thử lại nhé.'
    : 'Chưa xóa được, bạn thử lại sau.';
}

/** "Làm lại từ đầu": one assessment per student, so a new one replaces everything built on the old one. */
export function RestartAssessment({ scope, onRestarted }: { scope: AssessmentScope; onRestarted(): void }) {
  const http = useHttpClient(), queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const active = new AbortController();
    controller.current = active;
    return () => active.abort();
  }, []);

  const restart = async () => {
    const signal = controller.current?.signal;
    if (!signal || busy || !isAssessmentScopeCurrent(scope, signal)) return;
    setBusy(true);
    setError('');
    try {
      await resetAssessment(http, signal);
      if (!isAssessmentScopeCurrent(scope, signal)) return;
      clearUserDrafts(scope.ownerId, { keepProfile: true });
      for (const queryKey of [['journey'], ['assessment', 'result'], ['assessment', 'snapshot'], ['assessment', 'analysis']]) {
        queryClient.removeQueries({ queryKey });
      }
      await queryClient.resetQueries({ queryKey: ['assessment', 'history'] });
      onRestarted();
    } catch (failure) {
      if (isAssessmentScopeCurrent(scope, signal)) setError(failureMessage(failure));
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  };
  const change = (next: boolean) => {
    if (busy) return;
    setOpen(next);
    setError('');
  };

  return (
    <>
      <button type="button" className={styles.restart} onClick={() => change(true)}>
        Làm lại từ đầu
      </button>
      <Dialog open={open} onOpenChange={change} title="Làm lại từ đầu?">
        <p className={styles.dialogText}>
          Toàn bộ kết quả trắc nghiệm, Hành trình và lịch sử trò chuyện sẽ bị xóa. Bạn sẽ bắt đầu lại từ đầu.
        </p>
        {error && <p role="alert" className={styles.dialogError}>{error}</p>}
        <div className={styles.dialogActions}>
          <Button variant="secondary" disabled={busy} onClick={() => change(false)}>
            Giữ kết quả
          </Button>
          <Button disabled={busy} onClick={() => void restart()}>
            {busy ? 'Đang xóa…' : 'Xóa và làm lại'}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
