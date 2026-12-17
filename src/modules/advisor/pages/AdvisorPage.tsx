import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from 'antd';
import { useHasCompletedAssessment } from '@/modules/assessment';
import { useAuth } from '@/modules/auth';
import {
  flattenMessages,
  messageKey,
  useAppendLatestMessages,
  useJourneyMessagesQuery,
  useJourneyWelcomeQuery,
} from '@/modules/journey';
import { session, useSession } from '@/shared/session/session';
import { getEnvironment } from '@/shared/config/env';
import { formatVietnamDate } from '@/shared/format/vietnam-time';
import { paths } from '@/routes/paths';
import { AsyncState } from '@/shared/ui/AsyncState';
import { LockedAdvisorScreen } from '@/shared/ui/LockedAdvisorScreen';
import compassImg from '@/assets/craft/hero-compass.jpg';
import aihnCharmImg from '@/assets/craft/hero-aihn-charm.jpg';
import { createAdvisorController, socketTransport } from '../model/advisor.socket';
import { browserDraftStorage, createAdvisorDraftStore } from '../model/advisor.draft';
import { CURATED_PROMPTS, isBusy } from '../model/message.types';
import { AdvisorComposer } from '../components/AdvisorComposer';
import { AdvisorMessageBody } from '../components/AdvisorMessageBody';
import { AdvisorReplySkeleton } from '../components/AdvisorReplySkeleton';
import {
  isAdvisorSoundEnabled,
  playAdvisorReplySound,
  setAdvisorSoundEnabled,
} from '../model/advisor-sound';
import styles from './AdvisorPage.module.css';

const LOAD_OLDER_DISTANCE = 120;
const lockedScreen = (
  <LockedAdvisorScreen imageSrc={compassImg} assessmentPath={paths.assessment} homePath={paths.home} />
);

export function AdvisorPage() {
  const current = useSession();
  const { isLoading, isError, hasCompleted, latestAttempt, refetch } = useHasCompletedAssessment();

  if (!current.user || current.status === 'loading' || isLoading) {
    return <AsyncState state="loading" title="Đang chuẩn bị phòng trò chuyện AIHN…" />;
  }

  if (isError) {
    return (
      <AsyncState
        state="error"
        title="Chưa kiểm tra được kết quả Holland"
        description="Kiểm tra kết nối rồi thử tải lại để vào trò chuyện cùng AIHN."
        action={<Button onClick={() => void refetch()}>Thử lại</Button>}
      />
    );
  }

  if (!hasCompleted) return lockedScreen;

  return (
    <AdvisorWorkspace
      key={`${current.user.id}:${current.revision}`}
      ownerId={current.user.id}
      fullname={current.user.fullname}
      revision={current.revision}
      latestAttempt={latestAttempt}
    />
  );
}

function AdvisorWorkspace({
  ownerId,
  fullname,
  revision,
  latestAttempt,
}: {
  ownerId: number;
  fullname: string;
  revision: number;
  latestAttempt: ReturnType<typeof useHasCompletedAssessment>['latestAttempt'];
}) {
  const [params, setParams] = useSearchParams();
  const [initialPrompt] = useState(() => params.get('prompt')?.trim() ?? '');
  const [soundOn, setSoundOn] = useState(() => isAdvisorSoundEnabled());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const auth = useAuth();
  const messages = useJourneyMessagesQuery();
  const welcome = useJourneyWelcomeQuery();
  const appendLatest = useAppendLatestMessages();
  const log = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const heightBeforeOlder = useRef<number | null>(null);
  const autoConnectStarted = useRef(false);

  const controller = useMemo(
    () =>
      createAdvisorController({
        ownerId,
        revision,
        session,
        transport: socketTransport(getEnvironment().socketOrigin),
        onOutcome: (phase, question) => {
          const draft = createAdvisorDraftStore(ownerId, browserDraftStorage());
          if (phase === 'awaiting' || phase === 'failed' || phase === 'cancelled' || phase === 'unknown') {
            draft.write(question, true);
          }
          if (phase === 'completed') {
            if (draft.read().content === question) draft.write('', false);
            playAdvisorReplySound();
          }
          // The finished turn stays on screen, so a failed read here loses nothing.
          if (phase !== 'awaiting') void appendLatest().catch(() => undefined);
        },
        onPendingAskAbandoned: (question) => {
          const draft = createAdvisorDraftStore(ownerId, browserDraftStorage());
          if (!draft.read().content && !draft.read().blocked) draft.write(question, false);
        },
      }),
    [appendLatest, ownerId, revision],
  );

  const view = useSyncExternalStore(controller.subscribe, controller.read, controller.read);
  const live = view.connection === 'ready' || view.connection === 'auth';
  const locked = view.connection === 'locked';

  useEffect(() => {
    const dispose = controller.mount();
    return () => {
      autoConnectStarted.current = false;
      controller.disconnect();
      dispose();
    };
  }, [controller]);

  // One chat per student: opening or reloading the page always reconnects to it.
  useEffect(() => {
    if (view.connection === 'idle' && !autoConnectStarted.current) {
      autoConnectStarted.current = true;
      controller.begin();
    }
  }, [controller, view.connection]);

  useEffect(() => {
    if (locked) void queryClient.invalidateQueries({ queryKey: ['assessment', 'history'] });
  }, [locked, queryClient]);

  // `prompt` is used once; old `sessionId` links no longer select anything.
  useEffect(() => {
    if (params.size > 0) setParams({}, { replace: true });
  }, [params, setParams]);

  const pages = messages.data?.pages;
  const saved = useMemo(() => flattenMessages(pages ?? []), [pages]);
  const savedKeys = useMemo(() => saved.map(messageKey), [saved]);

  // Older messages are added above, so keep what the student is reading in place.
  useLayoutEffect(() => {
    const node = log.current, before = heightBeforeOlder.current;
    heightBeforeOlder.current = null;
    if (node && before !== null) node.scrollTop += node.scrollHeight - before;
  }, [pages?.length]);

  // Before the first question the welcome is read from its top.
  const started = saved.length > 0 || view.turn !== null;
  useEffect(() => {
    if (started && atEnd.current && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [started, saved, view.turn?.answer, view.phase]);

  useEffect(() => {
    const viewport = window.visualViewport;
    const keyboard = () => {
      if (document.activeElement instanceof HTMLTextAreaElement) {
        document.activeElement.scrollIntoView({ block: 'nearest' });
      }
    };
    viewport?.addEventListener('resize', keyboard);
    return () => {
      viewport?.removeEventListener('resize', keyboard);
    };
  }, []);

  if (locked) return lockedScreen;

  const turn = view.turn;
  // Saved after the question was asked; older pages may also have been loaded since then.
  const known = new Set(turn?.savedKeys);
  const sinceAsk = turn ? saved.slice(savedKeys.reduce((last, key, index) => (known.has(key) ? index : last), -1) + 1) : [];
  const storedQuestion = sinceAsk.some((item) => item.role === 'student');
  const storedAnswer = view.phase === 'completed' && sinceAsk.some((item) => item.role === 'agent');
  const showTurn = turn !== null && !storedAnswer;
  const waitingForReply = live && turn && !turn.answer && ['awaiting', 'queued', 'streaming'].includes(view.phase);
  const loaded = pages !== undefined;
  const canPrompt =
    !isBusy(view.phase) && !view.authPending && ['ready', 'idle', 'disconnected'].includes(view.connection);

  const loadOlder = () => {
    if (!messages.hasNextPage || messages.isFetching) return;
    atEnd.current = false;
    heightBeforeOlder.current = log.current?.scrollHeight ?? null;
    void messages.fetchNextPage();
  };

  const copyMessage = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      /* Ignore clipboard denial */
    }
  };

  const statusText = view.authPending
    ? 'Đang xác thực lại…'
    : view.phase === 'awaiting'
      ? 'Đang gửi câu hỏi…'
      : view.phase === 'queued'
        ? 'AIHN đang chuẩn bị trả lời…'
        : view.phase === 'streaming'
          ? 'AIHN đang trả lời…'
          : view.phase === 'stopping'
            ? 'Đang dừng trả lời…'
            : view.connection === 'connecting'
              ? 'Đang kết nối AIHN…'
              : live
                ? 'Đã kết nối · Sẵn sàng trò chuyện'
                : 'Chưa kết nối';

  return (
    <div className={`${styles.page} advisor-page`}>
      <section className="advisor-chat" aria-label="Trao đổi với AIHN">
        <header className="advisor-chat-header">
          <div className={styles.chatTitleWrap}>
            <h1>Trò chuyện cùng AIHN</h1>
            <p className={styles.statusRow} role="status">
              <span className={`${styles.statusDot} ${live ? styles.statusDotLive : ''}`} aria-hidden="true" />
              <span>{statusText}</span>
            </p>
          </div>

          <div className={styles.chatHeaderControls}>
            {view.connection === 'disconnected' && (
              <button type="button" className={styles.headerButton} onClick={() => controller.begin()}>
                Kết nối lại
              </button>
            )}
            {latestAttempt && (
              <Link to={paths.assessmentResult(latestAttempt.attemptId)} className={styles.headerButton}>
                Kết quả Holland
              </Link>
            )}
            <button
              type="button"
              className={styles.headerButton}
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setAdvisorSoundEnabled(next);
              }}
              title={soundOn ? 'Tắt âm thanh thông báo' : 'Bật âm thanh thông báo'}
              aria-label={soundOn ? 'Tắt âm thanh thông báo' : 'Bật âm thanh thông báo'}
            >
              <span aria-hidden="true">{soundOn ? '🔊' : '🔇'}</span>
              <span className={styles.soundLabel}>{soundOn ? 'Âm thanh' : 'Tắt âm'}</span>
            </button>
          </div>
        </header>

        {view.notice && (
          <div className="advisor-notice text-sm" role="alert">
            <p>{view.notice}</p>
            {view.connection === 'auth' && (
              <Button
                size="small"
                disabled={view.authPending}
                onClick={async () => {
                  if (!(await auth.refresh(revision))) return;
                  autoConnectStarted.current = false;
                  controller.authenticationRenewed();
                }}
              >
                Xác thực lại
              </Button>
            )}
          </div>
        )}

        <div
          ref={log}
          className="advisor-messages"
          role="log"
          aria-label="Tin nhắn hội thoại"
          aria-live={live && isBusy(view.phase) ? 'off' : 'polite'}
          tabIndex={0}
          onScroll={(event) => {
            const node = event.currentTarget;
            atEnd.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
            // After a failed load the student retries with the button, not by scrolling.
            if (node.scrollTop < LOAD_OLDER_DISTANCE && !atEnd.current && !messages.isFetchNextPageError) loadOlder();
          }}
        >
          <div className={styles.messagesColumn}>
            {!loaded && messages.isPending && (
              <p role="status" className="advisor-caption">
                Đang tải tin nhắn…
              </p>
            )}
            {!loaded && messages.isError && (
              <div role="alert" className="advisor-notice">
                <p>Chưa tải được cuộc trò chuyện của bạn.</p>
                <Button size="small" disabled={messages.isFetching} onClick={() => void messages.refetch()}>
                  Tải lại tin nhắn
                </Button>
              </div>
            )}

            {messages.hasNextPage && (
              <div className={styles.olderRow}>
                {messages.isFetchNextPageError && !messages.isFetchingNextPage && (
                  <p role="alert">Chưa tải được tin nhắn cũ.</p>
                )}
                <button
                  type="button"
                  className={styles.headerButton}
                  disabled={messages.isFetchingNextPage}
                  onClick={loadOlder}
                >
                  {messages.isFetchingNextPage ? 'Đang tải tin nhắn cũ…' : 'Xem tin nhắn cũ hơn'}
                </button>
              </div>
            )}

            {loaded && !messages.hasNextPage && welcome.data && (
              <article className="advisor-message assistant" aria-label="Lời chào của AIHN">
                <span className={styles.aiAvatar} aria-hidden="true">
                  <img src={aihnCharmImg} alt="" />
                </span>
                <div className={styles.aiBubbleContent}>
                  <AdvisorMessageBody content={welcome.data} />
                </div>
              </article>
            )}

            {loaded && saved.length === 0 && !turn && (
              <div className={styles.welcomeStage}>
                {!welcome.data && !welcome.isPending && (
                  <>
                    <div className={styles.welcomeCharm} aria-hidden="true">
                      <img src={aihnCharmImg} alt="" />
                    </div>
                    <h2>Chào {fullname}, hôm nay bạn đang phân vân điều gì?</h2>
                  </>
                )}
                <p>Chọn nhanh một gợi ý bên dưới hoặc viết bất cứ điều gì bạn muốn chia sẻ.</p>
                <div className={styles.promptGrid}>
                  {CURATED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className={styles.promptCard}
                      disabled={!canPrompt}
                      onClick={() => controller.askOrConnect(prompt, savedKeys)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {saved.map((item, index) => {
              const key = messageKey(item);
              return (
                <Fragment key={key}>
                  {item.sessionNo !== saved[index - 1]?.sessionNo && (
                    <p className={styles.sessionDivider}>
                      <span>
                        Buổi {item.sessionNo} · {formatVietnamDate(item.createdAt)}
                      </span>
                    </p>
                  )}
                  {item.role === 'student' ? (
                    <article className="advisor-message user">
                      <p>{item.content}</p>
                    </article>
                  ) : (
                    <article className="advisor-message assistant">
                      <span className={styles.aiAvatar} aria-hidden="true">
                        <img src={aihnCharmImg} alt="" />
                      </span>
                      <div className={styles.aiBubbleContent}>
                        <AdvisorMessageBody content={item.content || 'Tin nhắn này không có nội dung.'} />
                        <div className={styles.msgFooterRow}>
                          <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => void copyMessage(key, item.content)}
                          >
                            {copiedKey === key ? '✓ Đã sao chép' : 'Sao chép'}
                          </button>
                        </div>
                      </div>
                    </article>
                  )}
                </Fragment>
              );
            })}

            {showTurn && (
              <>
                {!storedQuestion && (
                  <article className="advisor-message user" aria-label="Câu hỏi đang gửi">
                    <p>{turn.question}</p>
                  </article>
                )}
                {turn.answer && (
                  <article className="advisor-message assistant" aria-label="Câu trả lời đang nhận">
                    <span className={styles.aiAvatar} aria-hidden="true">
                      <img src={aihnCharmImg} alt="" />
                    </span>
                    <div className={styles.aiBubbleContent}>
                      <AdvisorMessageBody content={turn.answer} />
                      {view.phase === 'streaming' && <span className={styles.streamCursor} aria-hidden="true" />}
                    </div>
                  </article>
                )}
              </>
            )}

            {waitingForReply && <AdvisorReplySkeleton />}
          </div>
        </div>

        <AdvisorComposer
          ownerId={ownerId}
          live={live}
          initialPrompt={initialPrompt}
          view={view}
          controller={controller}
          messages={{
            ready: loaded,
            refreshing: messages.isRefetching,
            savedKeys,
            refetch: async () => {
              try {
                await appendLatest();
                return { isSuccess: true };
              } catch {
                return { isSuccess: false };
              }
            },
          }}
        />
        <details className={styles.privacyDetails}>
          <summary>Quyền riêng tư khi trò chuyện</summary>
          <p>
            AIHN dùng kết quả Holland và nội dung bạn chia sẻ để tư vấn sát nhất; họ tên, email, ngày sinh và số điện
            thoại trong hồ sơ không được gửi sang AI. Muốn xóa cuộc trò chuyện, bạn chọn “Làm lại từ đầu” ở trang Trắc nghiệm.
          </p>
        </details>
      </section>
    </div>
  );
}
