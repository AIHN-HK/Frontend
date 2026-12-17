import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { paths } from '@/routes/paths';
import { ApiError, isApiErrorCode } from '@/shared/api/api-error';
import { formatVietnamDateTime } from '@/shared/format/vietnam-time';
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
  AnswerValue,
  AssessmentDraft,
  AssessmentScope,
  RiasecCode,
} from '../../model/assessment.types';
import { assessmentDraftStore } from '../model/assessment.draft';
import { readAttemptQuestions } from '../../api/assessment.api';
import { HollandWorkspace } from '../components/HollandWorkspace';
import { HollandProgress } from '../components/HollandProgress';
import { HollandKeyboard } from '../components/HollandKeyboard';
import { QuestionTransition } from '../components/QuestionTransition';
import { AssessmentProcessing } from '../components/AssessmentProcessing';
import { LiveRiasecSummary } from '../components/LiveRiasecSummary';
import { RestartAssessment } from '../components/RestartAssessment';
import styles from './HollandTestPage.module.css';

const groups: Record<RiasecCode, string> = {
  R: 'Thực tế',
  I: 'Nghiên cứu',
  A: 'Nghệ thuật',
  S: 'Xã hội',
  E: 'Quản lý',
  C: 'Nghiệp vụ',
};

const answerOptions: { value: AnswerValue; text: string; icon: string }[] = [
  { value: 0, text: 'Rất không thích', icon: '−−' },
  { value: 1, text: 'Không thích', icon: '−' },
  { value: 2, text: 'Bình thường', icon: '○' },
  { value: 3, text: 'Thích', icon: '+' },
  { value: 4, text: 'Rất thích', icon: '++' },
  { value: null, text: 'Không rõ', icon: '?' },
];
const allUnknownMessage =
  'Bạn đang chọn “Không rõ” cho tất cả các câu nên chưa tính được kết quả. Xem lại vài câu bạn thấy rõ hơn nhé.';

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
    { hasCompleted, isLoading: checkingHistory, latestAttempt, refetch: refetchHistory } = useHasCompletedAssessment();
  const [initial] = useState(() => assessmentDraftStore.read(scope.ownerId));
  const [draft, setDraft] = useState<AssessmentDraft | null>(() =>
    initial.kind === 'ready' ? initial.draft : null,
  );
  const [overview, setOverview] = useState(false);
  const [incompatible, setIncompatible] = useState(initial.kind === 'incompatible');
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
  const begin = async () => {
    const active = signal();
    if (!active || !current(active) || mutex.current || !questions.data?.length) return;
    mutex.current = true;
    setBusy('start');
    setMessage('');
    try {
      // The server reopens the unfinished attempt, so starting again never creates a second one.
      const attempt = await command.mutateAsync({ action: 'start', scope, signal: active });
      if (!current(active) || !('id' in attempt)) return;
      const catalog = await readAttemptQuestions(http, attempt.id, active);
      if (!current(active)) return;
      if (catalog.length !== attempt.totalQuestions) {
        setMessage('Chưa khớp bộ câu hỏi của bài đang làm. Bạn thử lại nhé.');
        return;
      }
      const next: AssessmentDraft = {
        version: 2,
        scale: 'likert5',
        ownerId: scope.ownerId,
        attemptId: attempt.id,
        totalQuestions: attempt.totalQuestions,
        questions: catalog,
        answers: {},
        index: 0,
        needsReview: false,
      };
      setStorageOk(assessmentDraftStore.write(scope.ownerId, next));
      setDraft(next);
      setOverview(false);
    } catch (error) {
      if (!current(active)) return;
      // Finished elsewhere, for example in another tab: show the result card instead.
      if (isApiErrorCode(error, 'ASSESSMENT_ALREADY_COMPLETED')) void refetchHistory();
      else setMessage('Chưa mở được bài. Bạn thử lại nhé.');
    } finally {
      mutex.current = false;
      if (current(active)) setBusy(null);
    }
  };
  const complete = (attemptId: number) => {
    assessmentDraftStore.clear(scope.ownerId, attemptId);
    void navigate(paths.assessmentResult(attemptId));
  };
  const send = async (action: 'submit' | 'check') => {
    const active = signal();
    if (!active || !current(active) || mutex.current || !draft) return;
    if (action === 'submit') {
      if (draft.questions.some((question) => draft.answers[String(question.id)] === undefined)) {
        setMessage('Trả lời các câu còn lại để xem kết quả.');
        return;
      }
      if (Object.values(draft.answers).every((answer) => answer === null)) {
        setMessage(allUnknownMessage);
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
          isApiErrorCode(error, 'ALL_ANSWERS_UNKNOWN')
            ? allUnknownMessage
            : unknown
              ? 'Chưa xác nhận đã nộp bài. Bản nháp vẫn được giữ. Kiểm tra kết quả trước khi nộp lại.'
              : // The attempt was erased by "Làm lại từ đầu" on another device.
                error.status === 403
                ? 'Bài này không còn trên hệ thống. Bạn bỏ bản nháp rồi làm lại nhé.'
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
    const attemptId = draft?.attemptId;
    mutex.current = true;
    setBusy('discard');
    try {
      if (attemptId) {
        const response = await http.delete(`/api/v1/test-session/${attemptId}/draft`, { signal: active });
        if (response.status !== 204) throw new Error('Draft was not closed');
      }
      if (!current(active)) return;
      if (!assessmentDraftStore.discard(scope.ownerId)) {
        setStorageOk(false);
        setMessage('Chưa xóa được bản nháp. Kiểm tra quyền lưu trữ rồi thử lại.');
        return;
      }
      setDraft(null);
      setOverview(false);
      setIncompatible(false);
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
  const locked = busy !== null;
  const catalog = draft?.questions ?? questions.data ?? [];
  // One assessment per student: once a result exists, an old local draft no longer matters.
  const finished = hasCompleted && busy === null;
  const showWelcome = !draft || overview || finished;
  const needsCatalog = !draft && !hasCompleted;
  const hasAnswered = Boolean(draft && completed > 0);
  const liveRadar = <LiveRiasecSummary questions={catalog} answers={draft?.answers ?? {}} />;

  const choose = (value: AnswerValue) => {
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
          {finished && latestAttempt ? (
            <section className={styles.welcome}>
              <h1>Trắc nghiệm Holland RIASEC</h1>
              <div className={styles.historyCard}>
                <div className={styles.historyTop}>
                  <span className={styles.historyBadge}>Đã có kết quả Holland</span>
                  <span className={styles.historyDate}>{formatVietnamDateTime(latestAttempt.finishAt)}</span>
                </div>
                <h2>{latestAttempt.primaryAnalyze?.title ?? 'Kết quả của bạn'}</h2>
                <p>Bạn có thể trò chuyện cùng AIHN hoặc xem lại biểu đồ 6 nhóm sở thích của mình.</p>
                <div className={styles.historyActions}>
                  <Link to={paths.advisor} className={styles.start}>
                    Trò chuyện với AIHN →
                  </Link>
                  <Link to={paths.assessmentResult(latestAttempt.attemptId)} className={styles.pillSecondary}>
                    Xem kết quả
                  </Link>
                </div>
              </div>
              <RestartAssessment
                scope={scope}
                onRestarted={() => {
                  setDraft(null);
                  setOverview(false);
                  setIncompatible(false);
                  setMessage('');
                  setReviewed(false);
                }}
              />
            </section>
          ) : !draft && checkingHistory ? (
            <AsyncState state="loading" title="Đang kiểm tra kết quả Holland…" />
          ) : needsCatalog && questions.isPending ? (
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
                  {`Đã trả lời ${completed} / ${draft!.totalQuestions} câu · Bản nháp được lưu trên thiết bị`}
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
                      <strong>5 mức</strong>
                      <span>CẢM NHẬN</span>
                    </div>
                    <div>
                      <strong>~10 phút</strong>
                      <span>HOÀN THÀNH</span>
                    </div>
                  </div>
                </>
              )}
              <div className={styles.startActions}>
                <button
                  type="button"
                  className={styles.start}
                  disabled={locked}
                  aria-label={hasAnswered ? 'Tiếp tục' : busy === 'start' ? 'Đang bắt đầu…' : 'Bắt đầu làm bài'}
                  onClick={() => {
                    if (draft) setOverview(false);
                    else void begin();
                  }}
                >
                  {hasAnswered
                    ? `Tiếp tục (${completed}/${draft!.totalQuestions} câu) →`
                    : busy === 'start'
                      ? 'Đang bắt đầu…'
                      : 'Bắt đầu làm bài →'}
                </button>
                {!incompatible && !confirmDiscard && draft && (
                  <Button variant="secondary" disabled={locked} onClick={() => setConfirmDiscard(true)}>
                    Bỏ bản nháp làm lại
                  </Button>
                )}
              </div>
              {!hasAnswered && (
                <p className={styles.help}>
                  Chưa chắc về câu nào, bạn chọn “Không rõ”; câu đó không tính vào điểm. Bạn có thể tạm dừng rồi làm tiếp bất kỳ lúc nào.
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
                      <legend>Bạn thích điều này đến mức nào?</legend>
                      <div className={styles.choices}>
                        {answerOptions.map((option, position) => (
                          <label
                            data-answer-card=""
                            key={option.text}
                            className={`holland-choice ${styles.choice} ${option.value === null ? styles.unknown : ''} ${selected === option.value ? styles.selected : ''}`}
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
                              {position + 1}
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
                        disabled={locked || selected === undefined}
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
                        disabled={locked || selected === undefined || (draft.needsReview && !reviewed)}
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
                    <p>Lần nộp vừa rồi chưa được xác nhận. Bản nháp vẫn được giữ, kể cả sau khi tải lại.</p>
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
