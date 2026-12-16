import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Button } from 'antd';
import { browserDraftStorage, createAdvisorDraftStore } from '../model/advisor.draft';
import { isBusy, validQuestion } from '../model/message.types';
import type { AdvisorSnapshot } from '../model/message.types';
import type { createAdvisorController } from '../model/advisor.socket';
import type { useAdvisorQueries } from '../queries/advisor.queries';

export function AdvisorComposer({
  ownerId,
  sessionId,
  live,
  hollandReady,
  initialPrompt,
  view,
  controller,
  messages,
}: {
  ownerId: number;
  sessionId: number | null;
  live: boolean;
  hollandReady: boolean;
  initialPrompt?: string;
  view: AdvisorSnapshot;
  controller: ReturnType<typeof createAdvisorController>;
  messages: ReturnType<typeof useAdvisorQueries>['messages'];
}) {
  const store = createAdvisorDraftStore(ownerId, sessionId, browserDraftStorage());
  const draft = useSyncExternalStore(store.subscribe, store.read, store.read);
  const [checked, setChecked] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const seededPrompt = useRef(false);

  const busy = live && isBusy(view.phase);
  const historical = sessionId !== null && !live;
  const canWrite =
    !view.authPending &&
    !draft.needsReview &&
    !draft.blocked &&
    !busy &&
    (live
      ? view.connection === 'ready' && messages.isSuccess && !messages.isFetching
      : sessionId === null &&
        hollandReady &&
        (view.connection === 'idle' || view.connection === 'disconnected'));

  useEffect(() => {
    if (!initialPrompt || seededPrompt.current || historical) return;
    seededPrompt.current = true;
    const current = store.read();
    if (!current.content && !current.blocked && !current.needsReview) {
      store.write(initialPrompt, false);
    }
  }, [historical, initialPrompt, store]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(180, Math.max(52, el.scrollHeight))}px`;
  }, [draft.content]);

  return (
    <div className="advisor-composer">
      {draft.blocked && (
        <div role="alert" className="advisor-notice text-sm">
          <p>Chưa đọc được bản nháp. Nội dung cũ vẫn được giữ.</p>
          <Button className="text-sm" onClick={store.discard}>
            Bỏ bản nháp cũ
          </Button>
        </div>
      )}
      {draft.storageFailed && (
        <p className="advisor-caption text-xs">Chưa lưu được bản nháp. Giữ trang mở để tránh mất câu hỏi.</p>
      )}
      {draft.needsReview && !busy && (
        <div className="advisor-review text-sm">
          {!view.notice && (
            <p role="alert">Chưa xác nhận đã gửi câu hỏi. Nội dung vẫn được giữ để kiểm tra.</p>
          )}
          <p className="advisor-caption text-xs">
            Câu hỏi trước có thể đã được nhận. Kiểm tra tin nhắn đã lưu trước khi gửi tiếp.
          </p>
          <Button
            className="text-sm"
            disabled={messages.isFetching || sessionId === null}
            onClick={async () => {
              const result = await messages.refetch();
              setChecked(result.isSuccess);
            }}
          >
            Kiểm tra lịch sử
          </Button>
          {checked && live && (
            <Button
              className="text-sm"
              onClick={() => {
                store.write(draft.content, false);
                setChecked(false);
              }}
            >
              Đã kiểm tra lịch sử
            </Button>
          )}
        </div>
      )}

      {historical ? (
        <div className="advisor-historical-bar">
          <span>Bạn đang xem lại cuộc trò chuyện đã lưu.</span>
        </div>
      ) : (
        <form
          className="advisor-composer-pill"
          onSubmit={(event) => {
            event.preventDefault();
            const active = store.read();
            if (!canWrite || active.needsReview || active.blocked || !validQuestion(active.content)) return;
            setChecked(false);
            store.write('', false);
            if (!controller.askOrConnect(active.content, messages.data?.map((item) => item.id) ?? [])) {
              store.write(active.content, false);
            }
          }}
        >
          <label htmlFor="advisor-question" className="sr-only">
            Câu hỏi của bạn
          </label>
          <textarea
            ref={textareaRef}
            id="advisor-question"
            rows={1}
            value={draft.content}
            disabled={busy || draft.blocked}
            placeholder="Hỏi AIHN về kết quả Holland, ngành học hay điều bạn đang băn khoăn…"
            onChange={(event) => {
              store.write(event.target.value, draft.needsReview);
            }}
            onFocus={(event) => {
              event.currentTarget.scrollIntoView({ block: 'nearest' });
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          {draft.content.length > 8000 && (
            <p className="advisor-caption text-xs" role="alert">
              Tối đa 8.000 ký tự.
            </p>
          )}
          <div className="advisor-composer-actions">
            <span className="advisor-caption">
              Enter để gửi · Shift+Enter xuống dòng · Hạn chế nhập thông tin cá nhân
            </span>
            {live && ['queued', 'streaming', 'stopping'].includes(view.phase) ? (
              <button
                type="button"
                className="advisor-stop-btn"
                disabled={view.phase === 'stopping' || view.authPending}
                onClick={controller.stop}
              >
                {view.phase === 'stopping' ? 'Đang dừng…' : '■ Dừng'}
              </button>
            ) : (
              <button
                type="submit"
                className="advisor-send-btn"
                disabled={!canWrite || !validQuestion(draft.content)}
              >
                Gửi ↑
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
