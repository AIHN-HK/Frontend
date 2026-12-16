import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { paths } from '@/routes/paths';
import { ApiError } from '@/shared/api/api-error';
import { useHttpClient } from '@/shared/api/api-context';
import { useSession } from '@/shared/session/session';
import { Button } from '@/shared/ui/Button';
import { AsyncState } from '@/shared/ui/AsyncState';
import notebookRollImg from '@/assets/craft/hero-notebook-roll.jpg';
import {
  isAssessmentScopeCurrent,
  useAssessmentCommand,
  useAssessmentQuestionsQuery,
  useHasCompletedAssessment,
} from '../../queries/assessment.queries';
import type {
  AssessmentAttempt,
  AssessmentDraft,
  AssessmentScope,
  RiasecCode,
} from '../../model/assessment.types';
import { formatAttemptLabel } from '../../results/model/result.model';
import { assessmentDraftStore } from '../model/assessment.draft';
import { readAttemptQuestions } from '../../api/assessment.api';
import { HollandWorkspace } from '../components/HollandWorkspace';
import { HollandProgress } from '../components/HollandProgress';
import { HollandKeyboard } from '../components/HollandKeyboard';
import { QuestionTransition } from '../components/QuestionTransition';
import { AssessmentProcessing } from '../components/AssessmentProcessing';
import { LiveRiasecSummary } from '../components/LiveRiasecSummary';
import styles from './HollandTestPage.module.css';

const groups: Record<RiasecCode, string> = {
  R: 'Thực tế',
  I: 'Nghiên cứu',
  A: 'Nghệ thuật',
  S: 'Xã hội',
  E: 'Quản lý',
  C: 'Nghiệp vụ',
};

export function HollandTestPage() {
  const current = useSession();
  if (current.status !== 'authenticated' || !current.user) return <AsyncState state="loading" />;
  return (
    <HollandTest
      key={`${current.user.id}:${current.revision}`}
      scope={{ ownerId: current.user.id, revision: current.revision }}
    />
  );
}

function HollandTest({ scope }: { scope: AssessmentScope }) {
  const navigate = useNavigate(),
    questions = useAssessmentQuestionsQuery(),
    command = useAssessmentCommand(),
    { hasCompleted, latestAttempt, attempts } = useHasCompletedAssessment();
  const [initial] = useState(() => assessmentDraftStore.read(scope.ownerId));
  const [draft, setDraft] = useState<AssessmentDraft | null>(() =>
    initial.kind === 'ready' ? initial.draft : null,
  );
  const [overview, setOverview] = useState(false);
  const [incompatible, setIncompatible] = useState(initial.kind === 'incompatible');
  const [startCheckpoint, setStartCheckpoint] = useState(() => assessmentDraftStore.readStart(scope.ownerId));
  const [storageOk, setStorageOk] = useState(initial.kind !== 'unavailable');
  const [busy, setBusy] = useState<'start' | 'submit' | 'check' | 'discard' | null>(null);
  const [message, setMessage] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const mutex = useRef(false),
    controller = useRef<AbortController | null>(null),
    heading = useRef<HTMLHeadingElement>(null),
    advanceTimer = useRef<number | null>(null);
  const clearTimer = () => {
    if (advanceTimer.current !== null) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
  };
  useEffect(() => {
    const active = new AbortController();
    controller.current = active;
    return () => {
      active.abort();
      clearTimer();
    };
  }, []);
  const index = draft?.index;
  useEffect(() => {
    if (index === undefined || overview) return;
    heading.current?.focus({ preventScroll: true });
  }, [index, overview]);
  const signal = () => controller.current?.signal;
  const current = (active: AbortSignal) => isAssessmentScopeCurrent(scope, active);
  const persist = (next: AssessmentDraft) => {
    const active = signal();
    if (!active || !current(active)) return;
    setStorageOk(assessmentDraftStore.write(scope.ownerId, next));
    setDraft(next);
  };
  const http = useHttpClient();
  const resumable = startCheckpoint.kind === 'ready' && startCheckpoint.attempt !== null;
  const begin = async () => {
    const active = signal();
    if (!active || !current(active) || mutex.current || (!resumable && !questions.data?.length)) return;
    mutex.current = true;
    setBusy('start');
    setMessage('');
    let attempt: AssessmentAttempt | null = startCheckpoint.kind === 'ready' ? startCheckpoint.attempt : null;
    try {
      if (!attempt) {
        setStorageOk(assessmentDraftStore.markStart(scope.ownerId, null));
        setStartCheckpoint({ kind: 'ready', attempt: null });
        const response = await command.mutateAsync({ action: 'start', scope, signal: active });
        if (!current(active) || !('id' in response)) return;
        attempt = response;
        setStorageOk(assessmentDraftStore.markStart(scope.ownerId, attempt));
        setStartCheckpoint({ kind: 'ready', attempt });
      }
      const catalog = await readAttemptQuestions(http, attempt.id, active);
      if (!current(active)) return;
      if (catalog.length !== attempt.totalQuestions) {
        setMessage(
          `Chưa khớp bộ câu hỏi của lần làm #${attempt.id}. Hãy tải lại câu hỏi để tiếp tục, không tạo lần làm khác.`,
        );
        return;
      }
      const next: AssessmentDraft = {
        version: 1,
        scale: 'boolean',
        ownerId: scope.ownerId,
        attemptId: attempt.id,
        totalQuestions: attempt.totalQuestions,
        questions: catalog,
        answers: {},
        index: 0,
        needsReview: false,
      };
      const saved = assessmentDraftStore.write(scope.ownerId, next);
      setStorageOk(saved);
      setDraft(next);
      setOverview(false);
      if (saved) assessmentDraftStore.clearStart(scope.ownerId);
      setStartCheckpoint({ kind: 'missing' });
    } catch (error) {
      if (!current(active)) return;
      const unknown = error instanceof ApiError && error.outcomeUnknown;
      if (!unknown && !attempt) {
        assessmentDraftStore.clearStart(scope.ownerId);
        setStartCheckpoint({ kind: 'missing' });
      }
      setMessage(
        unknown
          ? 'Chưa xác nhận đã mở được bài. Kiểm tra trước khi chọn bắt đầu bài mới.'
          : 'Chưa mở được bài. Bạn thử lại nhé.',
      );
    } finally {
      mutex.current = false;
      if (current(active)) setBusy(null);
    }
  };
  const complete = (attemptId: number) => {
    assessmentDraftStore.clear(scope.ownerId, attemptId);
    assessmentDraftStore.clearStart(scope.ownerId);
    void navigate(paths.assessmentResult(attemptId));
  };
  const send = async (action: 'submit' | 'check') => {
    const active = signal();
    if (!active || !current(active) || mutex.current || !draft) return;
    if (action === 'submit') {
      if (draft.questions.some((question) => typeof draft.answers[String(question.id)] !== 'boolean')) {
        setMessage('Trả lời các câu còn lại để xem kết quả.');
        return;
      }
      if (!Object.values(draft.answers).some(Boolean)) {
        setMessage(
          'Bài cần ít nhất một lựa chọn Có để tính kết quả. Bạn xem lại có hoạt động nào mình thích nhé.',
        );
        return;
      }
      if (draft.needsReview && !reviewed) {
        setMessage('Kiểm tra kết quả trước khi nộp lại.');
        return;
      }
    }
    mutex.current = true;
    setBusy(action);
    setMessage('');
    setReviewed(false);
    const pending = action === 'submit' ? { ...draft, needsReview: true } : draft;
    if (action === 'submit') persist(pending);
    try {
      const response = await command.mutateAsync(
        action === 'submit'
          ? { action, scope, signal: active, draft: pending }
          : { action, scope, signal: active, attemptId: draft.attemptId },
      );
      if (current(active) && 'attemptId' in response) complete(response.attemptId);
    } catch (error) {
      if (!current(active)) return;
      if (action === 'check') {
        if (error instanceof ApiError && error.status === 404) {
          setReviewed(true);
          setMessage(
            'Chưa thấy kết quả. Bài có thể đang được xử lý. Chờ và kiểm tra trước khi nộp lại.',
          );
        } else {
          setMessage('Chưa kiểm tra được kết quả. Bản nháp vẫn được giữ. Kiểm tra lại trước khi nộp.');
        }
      } else {
        const unknown = !(error instanceof ApiError) || error.outcomeUnknown || error.status === 409;
        if (!unknown) persist({ ...pending, needsReview: false });
        setMessage(
          unknown
            ? 'Chưa xác nhận đã nộp bài. Bản nháp vẫn được giữ. Kiểm tra kết quả trước khi nộp lại.'
            : 'Chưa nộp được bài. Bản nháp vẫn còn. Kiểm tra đáp án rồi thử lại.',
        );
      }
    } finally {
      mutex.current = false;
      if (current(active)) setBusy(null);
    }
  };
  const discard = async () => {
    const active = signal();
    if (!active || !current(active) || mutex.current) return;
    const attemptId = draft?.attemptId ?? (startCheckpoint.kind === 'ready' ? startCheckpoint.attempt?.id : undefined);
    mutex.current = true;
    setBusy('discard');
    try {
      if (attemptId) {
        const response = await http.delete(`/api/v1/test-session/${attemptId}/draft`, { signal: active });
        if (response.status !== 204) throw new Error('Draft was not closed');
      }
      if (!current(active)) return;
      const removed = assessmentDraftStore.discard(scope.ownerId),
        removedStart = assessmentDraftStore.clearStart(scope.ownerId);
      if (!removed || !removedStart) {
        setStorageOk(false);
        setMessage('Chưa xóa được bản nháp. Kiểm tra quyền lưu trữ rồi thử lại.');
        return;
      }
      setDraft(null);
      setOverview(false);
      setIncompatible(false);
      setStartCheckpoint({ kind: 'missing' });
      setConfirmDiscard(false);
      setMessage('');
      setReviewed(false);
    } catch {
      if (current(active)) setMessage('Chưa xác nhận đã bỏ bài. Bản nháp vẫn còn, bạn có thể thử lại.');
    } finally {
      mutex.current = false;
      if (current(active)) setBusy(null);
    }
  };
  const question = draft?.questions[draft.index];
  const completed = draft ? Object.keys(draft.answers).length : 0;
  const selected = question && draft ? draft.answers[String(question.id)] : undefined;
  const blockedStart =
    startCheckpoint.kind === 'incompatible' ||
    (startCheckpoint.kind === 'ready' && startCheckpoint.attempt === null);
  const locked = busy !== null;
  const catalog = draft?.questions ?? questions.data ?? [];
  const showWelcome = !draft || overview;
  const needsCatalog = !draft && !resumable;
  const hasAnswered = Boolean(draft && completed > 0);
  const liveRadar = <LiveRiasecSummary questions={catalog} answers={draft?.answers ?? {}} />;

  const choose = (value: boolean) => {
    if (!draft || !question) return;
    clearTimer();
    const nextDraft: AssessmentDraft = {
      ...draft,
      answers: { ...draft.answers, [String(question.id)]: value },
    };
    persist(nextDraft);
    setMessage('');
    if (autoAdvance && draft.index < draft.totalQuestions - 1) {
      advanceTimer.current = window.setTimeout(() => {
        persist({ ...nextDraft, index: draft.index + 1 });
      }, 200);
    }
  };

  return (
    <HollandWorkspace started={!showWelcome} stage={busy === 'submit' || busy === 'check' ? 'processing' : 'test'}>
      <HollandKeyboard enabled={!showWelcome}>
        <div className={`holland-page ${styles.page}`}>
          <div className={styles.utility} hidden={showWelcome && storageOk}>
            <span role="status">
              {draft ? (storageOk ? 'Đã lưu nháp trên thiết bị' : 'Chưa lưu trên thiết bị') : 'Đã lưu trên thiết bị'}
            </span>
          </div>
          {!storageOk && (
            <p className={styles.notice} role="note">
              Chưa lưu được trên thiết bị. Giữ trang mở để tránh mất câu trả lời.
            </p>
          )}
          {message && (
            <p className={styles.error} role="alert">
              {message}
            </p>
          )}
          {(busy === 'submit' || busy === 'check') && <AssessmentProcessing checking={busy === 'check'} />}
          {needsCatalog && questions.isPending ? (
            <AsyncState state="loading" title="Đang tải bộ câu hỏi…" />
          ) : needsCatalog && questions.isError ? (
            <AsyncState
              state="error"
              title="Không tải được bộ câu hỏi."
              description="Bản nháp hiện có được giữ lại."
              action={
                <Button disabled={locked} onClick={() => void questions.refetch()}>
                  Tải lại câu hỏi
                </Button>
              }
            />
          ) : incompatible ? (
            <section className={styles.notice}>
              <h1>Bản nháp cần kiểm tra lại</h1>
              <p>Bộ đề hoặc thang trả lời đã thay đổi. Bản nháp vẫn được giữ, đáp án chưa được chuyển đổi.</p>
              {draft?.needsReview && (
                <Button disabled={locked} onClick={() => void send('check')}>
                  Kiểm tra kết quả đã nộp
                </Button>
              )}
              <Button variant="secondary" onClick={() => setConfirmDiscard(true)}>
                Bỏ bản nháp
              </Button>
            </section>
          ) : needsCatalog && !questions.data?.length ? (
            <AsyncState
              state="empty"
              title="Bộ đề chưa có câu hỏi."
              action={<Button onClick={() => void questions.refetch()}>Tải lại câu hỏi</Button>}
            />
          ) : showWelcome ? (
            <section className={styles.welcome}>
              <div className={styles.welcomeObject} aria-hidden="true">
                <img src={notebookRollImg} alt="" />
              </div>
              <h1>Trắc nghiệm Holland RIASEC</h1>
              {hasAnswered ? (
                <p className={styles.compactResume}>
                  {`Đã trả lời ${completed} / ${draft!.totalQuestions} câu · Có / Không · Bản nháp được lưu trên thiết bị`}
                </p>
              ) : (
                <>
                  <p className={styles.description}>
                    Trả lời theo cảm nhận tự nhiên của bạn. Kết quả là tấm bản đồ sở thích để bạn và AIHN trò chuyện sâu hơn, không đóng khung lựa chọn nghề.
                  </p>
                  <div className={styles.stats}>
                    <div>
                      <strong>{catalog.length || 36} câu hỏi</strong>
                      <span>TRONG BÀI</span>
                    </div>
                    <div>
                      <strong>Có / Không</strong>
                      <span>CẢM NHẬN</span>
                    </div>
                    <div>
                      <strong>~5 phút</strong>
                      <span>HOÀN THÀNH</span>
                    </div>
                  </div>
                </>
              )}

              {hasCompleted && latestAttempt && !hasAnswered && (
                <div className={styles.historyCard}>
                  <div className={styles.historyTop}>
                    <span className={styles.historyBadge}>Đã có kết quả Holland</span>
                    <span className={styles.historyDate}>{latestAttempt.finishAt}</span>
                  </div>
                  <h2>
                    {formatAttemptLabel(latestAttempt.attemptId, latestAttempt.attemptNumber)}
                    {latestAttempt.primaryAnalyze ? ` · Nhóm ${latestAttempt.primaryAnalyze.code}` : ''}
                  </h2>
                  <p>
                    Bạn đã sẵn sàng trò chuyện cùng AIHN hoặc xem lại biểu đồ 6 nhóm sở thích của mình.
                  </p>
                  <div className={styles.historyActions}>
                    <Link to={paths.advisor} className={styles.start}>
                      Trò chuyện với AIHN →
                    </Link>
                    <Link
                      to={paths.assessmentResult(latestAttempt.attemptId)}
                      className={styles.pillSecondary}
                    >
                      Xem kết quả gần nhất
                    </Link>
                  </div>
                  {attempts.length > 1 && (
                    <details className={styles.attemptListDetails}>
                      <summary>Xem lại {attempts.length} lần làm trắc nghiệm</summary>
                      <ul className={styles.attemptList}>
                        {attempts.map((item) => (
                          <li key={item.attemptId}>
                            <Link to={paths.assessmentResult(item.attemptId)}>
                              <span>
                                {formatAttemptLabel(item.attemptId, item.attemptNumber)}
                                {item.primaryAnalyze ? ` · ${item.primaryAnalyze.title}` : ''}
                              </span>
                              <span>{item.finishAt}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}

              {blockedStart ? (
                <div className={styles.notice}>
                  <p>Chưa xác nhận lần làm trước. Không có mã nên chưa tìm lại được bài đang làm.</p>
                  <Button variant="secondary" onClick={() => setConfirmDiscard(true)}>
                    Bắt đầu bài mới
                  </Button>
                </div>
              ) : (
                <div className={styles.startActions}>
                  <button
                    type="button"
                    className={hasCompleted && !hasAnswered ? styles.pillSecondary : styles.start}
                    disabled={locked}
                    aria-label={
                      hasAnswered
                        ? 'Tiếp tục'
                        : busy === 'start'
                          ? 'Đang bắt đầu…'
                          : startCheckpoint.kind === 'ready'
                            ? `Tiếp tục lần làm #${startCheckpoint.attempt?.id}`
                            : hasCompleted
                              ? 'Làm lại trắc nghiệm'
                              : 'Bắt đầu làm bài'
                    }
                    onClick={() => {
                      if (draft) setOverview(false);
                      else void begin();
                    }}
                  >
                    {hasAnswered
                      ? `Tiếp tục (${completed}/${draft!.totalQuestions} câu) →`
                      : busy === 'start'
                        ? 'Đang bắt đầu…'
                        : startCheckpoint.kind === 'ready'
                          ? `Tiếp tục lần làm #${startCheckpoint.attempt?.id}`
                          : hasCompleted
                            ? 'Làm lại trắc nghiệm'
                            : 'Bắt đầu làm bài →'}
                  </button>
                  {!incompatible && !confirmDiscard && (draft || resumable) && (
                    <Button variant="secondary" disabled={locked} onClick={() => setConfirmDiscard(true)}>
                      Bỏ bản nháp làm lại
                    </Button>
                  )}
                </div>
              )}
              {!hasAnswered && (
                <p className={styles.help}>
                  Chọn ít nhất một hoạt động Có để hệ thống tính TopCode 6 nhóm RIASEC. Bạn có thể tạm dừng rồi làm tiếp bất kỳ lúc nào.
                </p>
              )}
            </section>
          ) : (
            draft &&
            question && (
              <>
                <div className={styles.topProgress}>
                  <div className={styles.topProgressRow}>
                    <span className={styles.groupLabel}>
                      NHÓM {question.type} · {groups[question.type]}
                    </span>
                    <span className={styles.counter}>
                      {draft.index + 1} / {draft.totalQuestions}
                    </span>
                  </div>
                  <HollandProgress answered={completed} total={draft.totalQuestions} />
                </div>
                <QuestionTransition questionKey={question.id}>
                  <section className={styles.question} aria-busy={locked}>
                    <h1 tabIndex={-1} ref={heading}>
                      {question.content}
                    </h1>
                    <fieldset className={styles.answers} disabled={locked}>
                      <legend>Bạn có thích hoạt động này không?</legend>
                      <div className={styles.choices}>
                        {[
                          { value: true, text: 'Có, mình thích', icon: '✓', key: '01' },
                          { value: false, text: 'Không, mình không thích', icon: '−', key: '02' },
                        ].map((option) => (
                          <label
                            data-answer-card=""
                            key={option.key}
                            className={`holland-choice ${styles.choice} ${selected === option.value ? styles.selected : ''}`}
                          >
                            <input
                              type="radio"
                              name="holland-answer"
                              aria-label={option.text}
                              checked={selected === option.value}
                              onChange={() => choose(option.value)}
                            />
                            <span className={styles.choiceMain}>
                              <span className={styles.choiceIcon} aria-hidden="true">
                                {option.icon}
                              </span>
                              <strong>{option.text}</strong>
                            </span>
                            <span className={styles.choiceKey} aria-hidden="true">
                              {option.key}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </section>
                </QuestionTransition>
                <nav className={styles.secondaryRow} aria-label="Chuyển câu hỏi">
                  <div className={styles.secondaryLeft}>
                    <button
                      type="button"
                      className={styles.subtleAction}
                      aria-label="Câu trước đó"
                      disabled={locked || draft.index === 0}
                      onClick={() => {
                        clearTimer();
                        persist({ ...draft, index: draft.index - 1 });
                        setMessage('');
                      }}
                    >
                      ← Quay lại
                    </button>
                    <Link
                      className={styles.subtleAction}
                      to={paths.home}
                      aria-disabled={locked}
                      onClick={(event) => {
                        clearTimer();
                        if (locked) event.preventDefault();
                      }}
                    >
                      Lưu &amp; thoát
                    </Link>
                    <button
                      type="button"
                      className={styles.subtleAction}
                      disabled={locked}
                      onClick={() => {
                        clearTimer();
                        setConfirmDiscard(true);
                      }}
                    >
                      Bỏ bản nháp
                    </button>
                  </div>
                  <div className={styles.secondaryRight}>
                    <label className={styles.autoToggle}>
                      <input
                        type="checkbox"
                        checked={autoAdvance}
                        onChange={(e) => setAutoAdvance(e.target.checked)}
                      />
                      <span>Tự chuyển câu</span>
                    </label>
                    {draft.index < draft.totalQuestions - 1 ? (
                      <Button
                        variant="secondary"
                        aria-label="Tiếp theo"
                        disabled={locked || typeof selected !== 'boolean'}
                        onClick={() => {
                          clearTimer();
                          persist({ ...draft, index: draft.index + 1 });
                          setMessage('');
                        }}
                      >
                        Tiếp theo
                      </Button>
                    ) : (
                      <Button
                        disabled={locked || typeof selected !== 'boolean' || (draft.needsReview && !reviewed)}
                        onClick={() => void send('submit')}
                      >
                        {busy === 'submit' ? 'Đang nộp…' : draft.needsReview ? 'Nộp lại sau khi kiểm tra' : 'Xem kết quả →'}
                      </Button>
                    )}
                  </div>
                </nav>
                <details className={styles.mobileRadar}>
                  <summary>Xem biểu đồ sở thích tạm thời ({completed}/{draft.totalQuestions})</summary>
                  <div className={styles.mobileRadarBody}>{liveRadar}</div>
                </details>
                {draft.needsReview && (
                  <section className={styles.notice}>
                    <p>Lần nộp #{draft.attemptId} chưa được xác nhận. Bản nháp vẫn được giữ, kể cả sau khi tải lại.</p>
                    <Button variant="secondary" disabled={locked} onClick={() => void send('check')}>
                      {busy === 'check' ? 'Đang kiểm tra…' : 'Kiểm tra kết quả đã nộp'}
                    </Button>
                  </section>
                )}
              </>
            )
          )}
          {confirmDiscard && (
            <section className={styles.notice} aria-label="Xác nhận bỏ bản nháp">
              <p>Bỏ bản nháp để làm bài mới? Đáp án chưa nộp sẽ mất.</p>
              <div className={styles.secondaryRow}>
                <Button variant="secondary" disabled={locked} onClick={() => setConfirmDiscard(false)}>
                  Giữ bản nháp
                </Button>
                <Button disabled={locked} onClick={() => void discard()}>
                  {busy === 'discard' ? 'Đang bỏ bài…' : 'Bỏ bản nháp'}
                </Button>
              </div>
            </section>
          )}
        </div>
      </HollandKeyboard>
    </HollandWorkspace>
  );
}
