import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router';
import { paths } from '@/routes/paths';
import { useHttpClient } from '@/shared/api/api-context';
import { ApiError } from '@/shared/api/api-error';
import { session } from '@/shared/session/session';
import { Button } from '@/shared/ui/Button';
import { AsyncState } from '@/shared/ui/AsyncState';
import { HollandWorkspace } from '../../testing/components/HollandWorkspace';
import { HollandProgress } from '../../testing/components/HollandProgress';
import { HollandKeyboard } from '../../testing/components/HollandKeyboard';
import { QuestionTransition } from '../../testing/components/QuestionTransition';
import { AssessmentProcessing } from '../../testing/components/AssessmentProcessing';
import { LiveRiasecSummary } from '../../testing/components/LiveRiasecSummary';
import careerGoalsImg from '@/assets/aihn/career-goals-illustration.jpg';
import { useAssessmentQuestionsQuery } from '../../queries/assessment.queries';
import { guestAssessmentStore } from '../model/guest-assessment';
import type { GuestDraft } from '../model/guest-assessment';
import { readGuestCatalog, previewGuestAssessment } from '../api/guest-assessment.api';
import { useGuestExpiry } from '../model/useGuestExpiry';
import type { RiasecCode } from '../../model/assessment.types';
import styles from '../../testing/pages/HollandTestPage.module.css';
import fade from './FadeContent.module.css';

const groups: Record<RiasecCode, string> = {
  R: 'Thực tế',
  I: 'Nghiên cứu',
  A: 'Nghệ thuật',
  S: 'Xã hội',
  E: 'Quản lý',
  C: 'Nghiệp vụ',
};

export function GuestHollandPage() {
  const http = useHttpClient();
  const navigate = useNavigate();
  const questions = useAssessmentQuestionsQuery(true);
  const draft = useSyncExternalStore(guestAssessmentStore.subscribe, guestAssessmentStore.read);
  const expired = useGuestExpiry(draft?.catalog.expiresAt);
  const [overview, setOverview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [discard, setDiscard] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const request = useRef<AbortController | null>(null);
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const advanceTimer = useRef<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clearTimer = () => {
    if (advanceTimer.current !== null) {
      window.clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
  };

  useEffect(() => () => {
    request.current?.abort();
    clearTimer();
  }, []);

  const focusKey = draft && !overview ? `${draft.catalog.id}:${draft.index}` : null;
  useEffect(() => {
    if (focusKey) heading.current?.focus({ preventScroll: true });
  }, [focusKey]);

  const save = (next: GuestDraft) => {
    guestAssessmentStore.write(next);
    setError('');
  };

  const start = async () => {
    if (pending.current) return;
    const controller = new AbortController();
    request.current = controller;
    pending.current = true;
    setBusy(true);
    setError('');
    const revision = session.read().revision;
    try {
      const catalog = await readGuestCatalog(http, controller.signal);
      if (controller.signal.aborted || session.read().revision !== revision) return;
      save({ version: 1, catalog, answers: {}, index: 0, result: null, claim: null });
      setOverview(false);
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof ApiError ? failure.message : 'Không bắt đầu được bài trắc nghiệm.');
      }
    } finally {
      pending.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const submit = async () => {
    if (!draft || pending.current) return;
    const controller = new AbortController();
    request.current = controller;
    pending.current = true;
    setBusy(true);
    setError('');
    setSubmitting(true);
    const revision = session.read().revision;
    try {
      const result = await previewGuestAssessment(http, draft, controller.signal);
      if (controller.signal.aborted || session.read().revision !== revision) return;
      save({ ...draft, result });
      void navigate(paths.guestAssessmentResult);
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure instanceof ApiError ? failure.message : 'Chưa xem được kết quả. Đáp án vẫn được giữ.');
      }
    } finally {
      pending.current = false;
      if (!controller.signal.aborted) {
        setBusy(false);
        setSubmitting(false);
      }
    }
  };

  const question = draft?.catalog.questions[draft.index];
  const total = draft?.catalog.questions.length ?? questions.data?.length;
  const answered = Object.keys(draft?.answers ?? {}).length;
  const welcome = !draft || overview;
  const isResuming = Boolean(draft && answered > 0);
  const liveRadar = draft ? <LiveRiasecSummary questions={draft.catalog.questions} answers={draft.answers} /> : undefined;

  const choose = (value: boolean) => {
    if (!draft || !question) return;
    clearTimer();
    const nextDraft: GuestDraft = {
      ...draft,
      answers: { ...draft.answers, [String(question.id)]: value },
    };
    save(nextDraft);
    if (autoAdvance && total && draft.index < total - 1) {
      advanceTimer.current = window.setTimeout(() => {
        save({ ...nextDraft, index: draft.index + 1 });
      }, 200);
    }
  };

  return (
    <HollandWorkspace
      started={!welcome}
      stage={submitting ? 'processing' : draft?.result ? 'complete' : 'test'}
      radar={liveRadar}
    >
      <HollandKeyboard enabled={!welcome && !draft?.result}>
        <div className={`holland-page ${styles.page}`}>
          {error && <p className={styles.error} role="alert">{error}</p>}
          {submitting && <AssessmentProcessing />}
          {!guestAssessmentStore.available() && (
            <p className={styles.notice} role="note">
              Chưa lưu được trên trình duyệt. Giữ trang mở để tránh mất câu trả lời.
            </p>
          )}
          {guestAssessmentStore.invalid() && (
            <p className={styles.notice}>Chưa đọc được bản nháp trước. Bạn có thể bắt đầu bài mới.</p>
          )}

          {draft?.result ? (
            <section className={styles.welcome}>
              <h1>Bạn đã làm xong bài Holland</h1>
              <p className={styles.description}>Kết quả tạm được giữ trong tab này.</p>
              <div className={styles.startActions}>
                <Link className="btn btn-primary" to={paths.guestAssessmentResult}>
                  Xem kết quả
                </Link>
                <Button variant="secondary" onClick={() => setDiscard(true)}>
                  Làm bài mới
                </Button>
              </div>
            </section>
          ) : welcome ? (
            <section className={styles.welcome}>
              <div className={fade.intro}>
                <h1>Trắc nghiệm Holland RIASEC</h1>
              </div>

              {isResuming ? (
                <p className={styles.compactResume}>
                  Đã trả lời {answered} / {total ?? '…'} câu · Có / Không · Bài được giữ trong tab này 24 giờ
                </p>
              ) : (
                <>
                  <p className={styles.description}>
                    Trả lời theo cảm nhận của bạn, không có đúng hay sai. Đăng ký sau nếu muốn lưu kết quả, hỏi AIHN hoặc tạo lộ trình.
                  </p>
                  <div className={styles.stats}>
                    <div>
                      <strong>{total ?? '…'} câu hỏi</strong>
                      <span>TRONG BÀI NÀY</span>
                    </div>
                    <div>
                      <strong>Có / Không</strong>
                      <span>THEO CẢM NHẬN</span>
                    </div>
                    <div>
                      <strong>Không cần tài khoản</strong>
                      <span>LÀM BÀI VÀ XEM KẾT QUẢ</span>
                    </div>
                  </div>
                </>
              )}

              {questions.isError && !draft ? (
                <AsyncState
                  state="error"
                  title="Không tải được bộ câu hỏi."
                  action={<Button onClick={() => void questions.refetch()}>Tải lại câu hỏi</Button>}
                />
              ) : questions.isPending && !draft ? (
                <AsyncState state="loading" title="Đang tải bộ câu hỏi…" />
              ) : !total ? (
                <p>Bộ đề chưa có câu hỏi.</p>
              ) : (
                <div className={styles.startActions}>
                  <Button
                    className={styles.start}
                    aria-label={isResuming ? 'Tiếp tục' : 'Bắt đầu'}
                    disabled={busy}
                    onClick={() => {
                      if (draft) setOverview(false);
                      else void start();
                    }}
                  >
                    {busy
                      ? 'Đang bắt đầu…'
                      : isResuming
                        ? `Tiếp tục (${answered}/${total} câu)`
                        : 'Bắt đầu làm bài'}
                  </Button>
                  {isResuming && (
                    <Button variant="secondary" disabled={busy} onClick={() => setDiscard(true)}>
                      Làm bài mới
                    </Button>
                  )}
                </div>
              )}

              {!isResuming && (
                <>
                  <p className={styles.help}>
                    Bài được giữ khi tải lại tab này, trong 24 giờ. Đóng tab có thể mất bài chưa lưu.
                  </p>
                  <figure className={styles.welcomeFigure}>
                    <img src={careerGoalsImg} alt="Học sinh tìm hiểu sở thích và định hướng nghề nghiệp" />
                    <figcaption>HÌNH · KHÁM PHÁ SỞ THÍCH HOLLAND RIASEC</figcaption>
                  </figure>
                  <div className={styles.outcomes}>
                    <h2>Bạn sẽ nhận được gì</h2>
                    <ul>
                      <li><strong>Nhóm sở thích nổi trội (TopCode)</strong> — Biểu đồ 6 nhóm Holland RIASEC và đặc điểm tính cách phù hợp với bạn.</li>
                      <li><strong>Nghề nghiệp gợi ý</strong> — Danh sách nghề đối chiếu theo sở thích kèm lý do gợi ý minh bạch.</li>
                      <li><strong>Bước tiếp theo rõ ràng</strong> — Đối chiếu kỹ năng, lập lộ trình học tập và hỏi đáp cùng Cố vấn AI.</li>
                    </ul>
                  </div>
                </>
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
                      {draft.index + 1} / {total}
                    </span>
                  </div>
                  <HollandProgress answered={answered} total={total!} />
                </div>

                {expired && (
                  <p className={styles.notice}>
                    Bài đã hết hạn. Bạn vẫn có thể xem lại đáp án.{' '}
                    <Button onClick={() => setDiscard(true)}>Bắt đầu bài mới</Button>
                  </p>
                )}

                <QuestionTransition questionKey={question.id}>
                  <section className={styles.question}>
                    <h1 ref={heading} tabIndex={-1}>
                      {question.content}
                    </h1>
                    <fieldset className={styles.answers} disabled={busy}>
                      <legend>Bạn có thích hoạt động này không?</legend>
                      <div className={styles.choices}>
                        {[
                          { check: true, label: 'Có, mình thích', key: '01' },
                          { check: false, label: 'Không, mình không thích', key: '02' },
                        ].map(option => {
                          const isSelected = draft.answers[String(question.id)] === option.check;
                          return (
                            <label
                              data-answer-card=""
                              key={option.key}
                              className={`holland-choice ${styles.choice} ${isSelected ? styles.selected : ''}`}
                            >
                              <input
                                type="radio"
                                name="guest-answer"
                                aria-label={option.label}
                                checked={isSelected}
                                onChange={() => choose(option.check)}
                              />
                              <span className={styles.choiceMain}>
                                <span className={styles.choiceIcon} aria-hidden="true">
                                  {option.check ? '✓' : '−'}
                                </span>
                                <strong>{option.label}</strong>
                              </span>
                              <span className={styles.choiceKey} aria-hidden="true">
                                {option.key}
                              </span>
                            </label>
                          );
                        })}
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
                      disabled={busy || draft.index === 0}
                      onClick={() => {
                        clearTimer();
                        save({ ...draft, index: draft.index - 1 });
                      }}
                    >
                      ← Quay lại
                    </button>
                    <button
                      type="button"
                      className={styles.subtleAction}
                      disabled={busy}
                      onClick={() => {
                        clearTimer();
                        setOverview(true);
                      }}
                    >
                      Lưu &amp; thoát
                    </button>
                  </div>
                  <div className={styles.secondaryRight}>
                    <label className={styles.autoToggle}>
                      <input
                        type="checkbox"
                        checked={autoAdvance}
                        onChange={e => setAutoAdvance(e.target.checked)}
                      />
                      <span>Tự chuyển câu</span>
                    </label>
                    {draft.index < total! - 1 ? (
                      <Button
                        variant="secondary"
                        aria-label="Tiếp theo"
                        disabled={busy || typeof draft.answers[String(question.id)] !== 'boolean'}
                        onClick={() => {
                          clearTimer();
                          save({ ...draft, index: draft.index + 1 });
                        }}
                      >
                        Tiếp theo
                      </Button>
                    ) : (
                      <Button
                        disabled={busy || typeof draft.answers[String(question.id)] !== 'boolean'}
                        onClick={() => {
                          void submit();
                        }}
                      >
                        {busy ? 'Đang tổng kết…' : 'Xem kết quả'}
                      </Button>
                    )}
                  </div>
                </nav>

                {liveRadar && (
                  <details className={styles.mobileRadar}>
                    <summary>Xem biểu đồ sở thích tạm thời ({answered}/{total})</summary>
                    <div className={styles.mobileRadarBody}>{liveRadar}</div>
                  </details>
                )}
              </>
            )
          )}

          {discard && (
            <section className={styles.notice} aria-label="Xác nhận làm bài mới">
              <p>Bài mới sẽ thay bài và kết quả tạm trong tab này.</p>
              <Button variant="secondary" onClick={() => setDiscard(false)}>
                Giữ bài hiện tại
              </Button>
              <Button
                disabled={busy}
                onClick={() => {
                  setDiscard(false);
                  void start();
                }}
              >
                Xác nhận làm bài mới
              </Button>
            </section>
          )}
        </div>
      </HollandKeyboard>
    </HollandWorkspace>
  );
}
