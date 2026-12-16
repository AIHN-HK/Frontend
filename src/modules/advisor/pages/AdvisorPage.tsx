import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from 'antd';
import { formatAttemptLabel, useHasCompletedAssessment } from '@/modules/assessment';
import { useAuth } from '@/modules/auth';
import { useHttpClient } from '@/shared/api/api-context';
import { ApiError } from '@/shared/api/api-error';
import { session, useSession } from '@/shared/session/session';
import { getEnvironment } from '@/shared/config/env';
import { paths } from '@/routes/paths';
import { AsyncState } from '@/shared/ui/AsyncState';
import { LockedAdvisorScreen } from '@/shared/ui/LockedAdvisorScreen';
import compassImg from '@/assets/craft/hero-compass.jpg';
import aihnCharmImg from '@/assets/craft/hero-aihn-charm.jpg';
import { deleteAdvisorSession } from '../api/advisor.api';
import { createAdvisorController, socketTransport } from '../model/advisor.socket';
import { browserDraftStorage, createAdvisorDraftStore } from '../model/advisor.draft';
import { CURATED_PROMPTS, isBusy, parseSessionId } from '../model/message.types';
import { advisorMessagesKey, useAdvisorQueries } from '../queries/advisor.queries';
import { AdvisorComposer } from '../components/AdvisorComposer';
import { AdvisorMessageBody } from '../components/AdvisorMessageBody';
import { AdvisorReplySkeleton } from '../components/AdvisorReplySkeleton';
import {
  isAdvisorSoundEnabled,
  playAdvisorReplySound,
  setAdvisorSoundEnabled,
} from '../model/advisor-sound';
import styles from './AdvisorPage.module.css';

function bucketSessions<T extends { createdAt: string }>(items: readonly T[]) {
  const now = Date.now();
  const oneDay = 86_400_000;
  const sevenDays = 7 * oneDay;
  const today: T[] = [];
  const week: T[] = [];
  const older: T[] = [];

  for (const item of items) {
    const ts = Date.parse(item.createdAt);
    const diff = Number.isFinite(ts) ? now - ts : Number.POSITIVE_INFINITY;
    if (diff < oneDay) today.push(item);
    else if (diff < sevenDays) week.push(item);
    else older.push(item);
  }

  return [
    { label: 'Hôm nay', items: today },
    { label: '7 ngày qua', items: week },
    { label: 'Trước đó', items: older },
  ].filter((group) => group.items.length > 0);
}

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

  if (!hasCompleted) {
    return <LockedAdvisorScreen imageSrc={compassImg} assessmentPath={paths.assessment} homePath={paths.home} />;
  }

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
  const [params] = useSearchParams();
  const rawId = params.get('sessionId');
  const selectedId = parseSessionId(rawId);
  const invalidId = rawId !== null && selectedId === null;
  const initialPrompt = params.get('prompt')?.trim() ?? '';

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isAdvisorSoundEnabled());
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const http = useHttpClient();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const auth = useAuth();
  const { sessions, messages } = useAdvisorQueries(invalidId ? null : selectedId);
  const log = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const autoConnectStarted = useRef(false);

  const controller = useMemo(
    () =>
      createAdvisorController({
        ownerId,
        revision,
        session,
        transport: socketTransport(getEnvironment().socketOrigin),
        onConnected: (connected) => {
          const newDraft = createAdvisorDraftStore(ownerId, null, browserDraftStorage());
          const target = createAdvisorDraftStore(ownerId, connected.sessionId, browserDraftStorage());
          if (newDraft.read().content && !target.read().content && !target.read().blocked && !newDraft.read().needsReview) {
            if (target.write(newDraft.read().content, false)) newDraft.write('', false);
          }
          navigate(paths.advisorSession(connected.sessionId), { replace: true });
          void queryClient.invalidateQueries({ queryKey: ['history', 'chats', ownerId, revision] });
        },
        onOutcome: (phase, sessionId, question) => {
          const draft = createAdvisorDraftStore(ownerId, sessionId, browserDraftStorage());
          if (phase === 'awaiting' || phase === 'failed' || phase === 'cancelled' || phase === 'unknown') {
            draft.write(question, true);
          }
          if (phase === 'completed') {
            if (draft.read().content === question) draft.write('', false);
            void queryClient.invalidateQueries({ queryKey: advisorMessagesKey(ownerId, revision, sessionId) });
            playAdvisorReplySound();
          }
          if (phase !== 'awaiting') {
            void queryClient.invalidateQueries({ queryKey: ['history', 'chats', ownerId, revision] });
          }
        },
        onPendingAskAbandoned: (question) => {
          const draft = createAdvisorDraftStore(ownerId, null, browserDraftStorage());
          if (!draft.read().content && !draft.read().blocked) draft.write(question, false);
        },
      }),
    [ownerId, revision, navigate, queryClient],
  );

  const view = useSyncExternalStore(controller.subscribe, controller.read, controller.read);
  const live =
    selectedId !== null &&
    view.connected?.sessionId === selectedId &&
    (view.connection === 'ready' || view.connection === 'auth');

  useEffect(() => {
    const dispose = controller.mount();
    return () => {
      autoConnectStarted.current = false;
      controller.disconnect();
      dispose();
    };
  }, [controller]);

  // Auto-connect Socket.IO when landing on a new chat session
  useEffect(() => {
    if (selectedId === null && !invalidId && view.connection === 'idle' && !autoConnectStarted.current) {
      autoConnectStarted.current = true;
      controller.begin();
    }
  }, [controller, invalidId, selectedId, view.connection]);

  useEffect(() => {
    const active = controller.read().connected;
    if (active && active.sessionId !== selectedId) controller.disconnect();
  }, [controller, selectedId]);

  useEffect(() => {
    if (atEnd.current && log.current) {
      log.current.scrollTop = log.current.scrollHeight;
    }
  }, [selectedId, messages.data, view.turn?.answer, view.phase]);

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

  const saved = messages.data ?? [];
  const selected = sessions.data?.find((item) => item.id === selectedId);
  const turn = view.turn?.sessionId === selectedId ? view.turn : null;
  const storedUser = turn
    ? saved.some((item) => item.role === 'user' && item.content === turn.question && !turn.savedIds.includes(item.id))
    : false;
  const storedAnswer =
    turn && view.phase === 'completed' && saved.some((item) => item.role === 'assistant' && !turn.savedIds.includes(item.id));
  const showTurn = turn && !storedAnswer;
  const waitingForReply = live && turn && !turn.answer && ['awaiting', 'queued', 'streaming'].includes(view.phase);

  const startNew = () => {
    autoConnectStarted.current = false;
    controller.disconnect();
    setConfirmDeleteId(null);
    setDeleteError(null);
    setDrawerOpen(false);
    navigate(paths.advisor);
  };

  const removeSession = async (idToDelete: number) => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      if (controller.read().connected?.sessionId === idToDelete) {
        controller.disconnect();
      }
      await deleteAdvisorSession(http, idToDelete);
      createAdvisorDraftStore(ownerId, idToDelete, browserDraftStorage()).write('', false);
      setConfirmDeleteId(null);
      await queryClient.invalidateQueries({ queryKey: ['history', 'chats', ownerId, revision] });
      queryClient.removeQueries({ queryKey: advisorMessagesKey(ownerId, revision, idToDelete) });
      if (selectedId === idToDelete) {
        autoConnectStarted.current = false;
        navigate(paths.advisor, { replace: true });
      }
    } catch (error) {
      setDeleteError(error instanceof ApiError ? error.message : 'Chưa xóa được hội thoại này. Bạn thử lại nhé.');
    } finally {
      setDeleting(false);
    }
  };

  const copyMessage = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1800);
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
                : selectedId !== null
                  ? 'Cuộc trò chuyện đã lưu'
                  : 'Chưa kết nối';

  const groupedSessions = bucketSessions(sessions.data ?? []);
  const showWelcomeStage =
    !invalidId &&
    ((selectedId === null && !showTurn) ||
      (live && messages.isSuccess && saved.length === 0 && !showTurn && !waitingForReply));

  return (
    <div className={`${styles.page} ${drawerOpen ? styles.drawerOpen : ''} advisor-page`}>
      <div className={styles.drawerBackdrop} onClick={() => setDrawerOpen(false)} aria-hidden="true" />

      <aside
        id="advisor-history-drawer"
        className="advisor-context"
        data-open={drawerOpen ? 'true' : 'false'}
        aria-label="Lịch sử trò chuyện và hồ sơ Holland"
      >
        <div className={styles.drawerHeaderRow}>
          <button type="button" className={styles.newChatBtn} onClick={startNew}>
            <span>+ Cuộc trò chuyện mới</span>
          </button>
          <button
            type="button"
            className={styles.drawerCloseBtn}
            onClick={() => setDrawerOpen(false)}
            aria-label="Đóng lịch sử trò chuyện"
          >
            ✕ Đóng
          </button>
        </div>

        {latestAttempt && (
          <div className={styles.hollandCard}>
            <span className={styles.hollandCardLabel}>Cơ sở Holland hiện tại</span>
            <strong className={styles.hollandCardTitle}>
              {formatAttemptLabel(latestAttempt.attemptId, latestAttempt.attemptNumber)}
              {latestAttempt.primaryAnalyze ? ` · Nhóm ${latestAttempt.primaryAnalyze.code}` : ''}
            </strong>
            <Link
              to={paths.assessmentResult(latestAttempt.attemptId)}
              className={styles.hollandCardLink}
              onClick={() => setDrawerOpen(false)}
            >
              Xem kết quả chi tiết ↗
            </Link>
          </div>
        )}

        <div className={styles.sessionListWrap}>
          {sessions.isPending ? (
            <p className="advisor-caption" role="status">
              Đang tải lịch sử trò chuyện…
            </p>
          ) : sessions.isError ? (
            <div role="alert">
              <p className="advisor-caption">Không tải được danh sách phiên.</p>
              <Button size="small" onClick={() => void sessions.refetch()}>
                Tải lại
              </Button>
            </div>
          ) : groupedSessions.length === 0 ? (
            <p className="advisor-caption">Chưa có cuộc trò chuyện nào được lưu.</p>
          ) : (
            groupedSessions.map((group) => (
              <div key={group.label}>
                <h2 className={styles.sessionGroupTitle}>{group.label}</h2>
                <ul className={styles.sessionList}>
                  {group.items.map((item) => {
                    const isActive = item.id === selectedId;
                    return (
                      <li key={item.id}>
                        <div className={`${styles.sessionRow} ${isActive ? styles.sessionRowActive : ''}`}>
                          <button
                            type="button"
                            className={styles.sessionBtn}
                            onClick={() => {
                              controller.disconnect();
                              setConfirmDeleteId(null);
                              setDeleteError(null);
                              setDrawerOpen(false);
                              navigate(paths.advisorSession(item.id));
                            }}
                          >
                            <span className={styles.sessionTitle}>
                              {item.title?.trim() || `Phiên tư vấn #${item.id}`}
                            </span>
                            <span className={styles.sessionMeta}>
                              {item.status === 'ACTIVE' ? 'Đang mở' : 'Đã lưu'}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={styles.sessionDeleteBtn}
                            aria-label={`Xóa hội thoại ${item.title?.trim() || `#${item.id}`}`}
                            onClick={() => {
                              setConfirmDeleteId(item.id);
                              setDeleteError(null);
                            }}
                          >
                            ✕
                          </button>
                        </div>

                        {confirmDeleteId === item.id && (
                          <div className={styles.deleteConfirmBar} role="group" aria-label="Xác nhận xóa hội thoại">
                            <span>Xóa cuộc trò chuyện này?</span>
                            <div className={styles.deleteConfirmBtns}>
                              <Button
                                danger
                                size="small"
                                disabled={deleting}
                                onClick={() => void removeSession(item.id)}
                              >
                                {deleting ? 'Đang xóa…' : 'Xóa'}
                              </Button>
                              <Button
                                size="small"
                                disabled={deleting}
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  setDeleteError(null);
                                }}
                              >
                                Hủy
                              </Button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
          {deleteError && (
            <p role="alert" className="advisor-caption">
              {deleteError}
            </p>
          )}
        </div>

        <details className={styles.privacyDetails}>
          <summary>Quyền riêng tư khi trò chuyện</summary>
          <p>
            AIHN dùng kết quả Holland và nội dung bạn chia sẻ trong buổi trò chuyện để tư vấn sát nhất; họ tên, email, ngày sinh và số điện thoại không được gửi sang AI. Hội thoại không hoạt động được dọn sau 180 ngày.
          </p>
        </details>
      </aside>

      <section className="advisor-chat" aria-label="Trao đổi với AIHN">
        <header className="advisor-chat-header">
          <div className={styles.chatHeaderLeft}>
            <button
              type="button"
              className={styles.mobileDrawerToggle}
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="advisor-history-drawer"
              aria-label="Mở lịch sử trò chuyện"
            >
              ☰ Lịch sử
            </button>
            <div className={styles.chatTitleWrap}>
              <h1>
                {selectedId === null
                  ? 'Trò chuyện cùng AIHN'
                  : selected?.title?.trim() || `Phiên tư vấn #${selectedId}`}
              </h1>
              <p className={styles.statusRow} role="status">
                <span className={`${styles.statusDot} ${live ? styles.statusDotLive : ''}`} aria-hidden="true" />
                <span>{statusText}</span>
              </p>
            </div>
          </div>

          <div className={styles.chatHeaderControls}>
            {selectedId !== null && !live && (
              <button type="button" className={styles.reconnectBtn} onClick={startNew}>
                + Mở hội thoại mới
              </button>
            )}
            {view.connection === 'disconnected' && selectedId === null && (
              <button type="button" className={styles.reconnectBtn} onClick={() => controller.begin()}>
                Kết nối lại
              </button>
            )}
            <button
              type="button"
              className={styles.soundButton}
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setAdvisorSoundEnabled(next);
              }}
              title={soundOn ? 'Tắt âm thanh thông báo' : 'Bật âm thanh thông báo'}
              aria-label={soundOn ? 'Tắt âm thanh thông báo' : 'Bật âm thanh thông báo'}
            >
              <span aria-hidden="true">{soundOn ? '🔊' : '🔇'}</span>
              <span>{soundOn ? 'Âm thanh' : 'Tắt âm'}</span>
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
                  if (await auth.refresh(revision)) controller.authenticationRenewed();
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
          }}
        >
          <div className={styles.messagesColumn}>
            {invalidId ? (
              <p role="alert">Đường dẫn hội thoại chưa đúng.</p>
            ) : showWelcomeStage ? (
              <div className={styles.welcomeStage}>
                <div className={styles.welcomeCharm} aria-hidden="true">
                  <img src={aihnCharmImg} alt="" />
                </div>
                <h2>Chào {fullname}, hôm nay bạn đang phân vân điều gì?</h2>
                <p>
                  Mình đã nắm kết quả Holland của bạn. Hãy chọn nhanh một câu hỏi gợi ý bên dưới hoặc viết bất cứ điều gì bạn muốn chia sẻ.
                </p>
                <div className={styles.promptGrid}>
                  {CURATED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className={styles.promptCard}
                      disabled={isBusy(view.phase)}
                      onClick={() => {
                        if (live) {
                          controller.askOrConnect(prompt, saved.map((item) => item.id));
                        } else {
                          createAdvisorDraftStore(ownerId, selectedId, browserDraftStorage()).write(prompt, false);
                        }
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.isPending && (
                  <p role="status" className="advisor-caption">
                    Đang tải tin nhắn…
                  </p>
                )}
                {messages.isError && (
                  <div role="alert" className="advisor-notice">
                    <p>Chưa tải được tin nhắn của hội thoại này.</p>
                    <Button size="small" disabled={messages.isFetching} onClick={() => void messages.refetch()}>
                      Tải lại tin nhắn
                    </Button>
                  </div>
                )}

                {saved.map((item) =>
                  item.role === 'user' ? (
                    <article className="advisor-message user" key={item.id}>
                      <p>{item.content}</p>
                    </article>
                  ) : (
                    <article className="advisor-message assistant" key={item.id}>
                      <span className={styles.aiAvatar} aria-hidden="true">
                        <img src={aihnCharmImg} alt="" />
                      </span>
                      <div className={styles.aiBubbleContent}>
                        <AdvisorMessageBody content={item.content || 'Tin nhắn này không có nội dung.'} />
                        <div className={styles.msgFooterRow}>
                          <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => void copyMessage(`saved-${item.id}`, item.content)}
                          >
                            {copiedId === `saved-${item.id}` ? '✓ Đã sao chép' : 'Sao chép'}
                          </button>
                        </div>
                      </div>
                    </article>
                  ),
                )}

                {showTurn && (
                  <>
                    {!storedUser && (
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
              </>
            )}
          </div>
        </div>

        <AdvisorComposer
          key={`${selectedId ?? 'new'}:${invalidId}`}
          ownerId={ownerId}
          sessionId={selectedId}
          live={live && !invalidId}
          hollandReady
          initialPrompt={initialPrompt}
          view={view}
          controller={controller}
          messages={messages}
        />
      </section>
    </div>
  );
}
