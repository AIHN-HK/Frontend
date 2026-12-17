import type { Page, WebSocketRoute } from '@playwright/test';

export type StoredMessage = { role: 'student' | 'agent'; content: string; created_at: string; session_no: number };
export type AdvisorOptions = {
  authenticated?: boolean;
  owner?: number;
  assessment?: boolean;
  /** No message yet: the Backend returns the fixed welcome. */
  firstTime?: boolean;
  history?: StoredMessage[];
  messagesStatus?: number;
  messages?: unknown;
  mode?: 'complete' | 'hold' | 'failed' | 'silent' | 'early' | 'waiting';
  connectedOwner?: number;
  connectGate?: Promise<void>;
  /** The socket refuses the chat because the assessment is gone. */
  refuse?: boolean;
  long?: boolean;
};

export const welcomeText = 'Chào bạn, mình là AIHN.';
const at = (minute: number, session = 1) => new Date(Date.UTC(2026, 9, 12 + session, 7, minute)).toISOString();
/** `count` messages, alternating student and agent; a new counselling session every `perSession`. */
export function chatHistory(count: number, perSession = count): StoredMessage[] {
  return Array.from({ length: count }, (_, index) => {
    const session = Math.floor(index / perSession) + 1, role = index % 2 ? 'agent' : 'student';
    return { role, content: `${role === 'agent' ? 'Trả lời' : 'Câu hỏi'} số ${index + 1}.`, created_at: at(index % perSession, session), session_no: session };
  });
}

/** One chat per student: the socket always joins session 100 and history comes from the journey API. */
export async function advisorFixture(page: Page, options: AdvisorOptions = {}) {
  const requests: { path: string; method: string; query: URLSearchParams }[] = [], deleteBodies: unknown[] = [];
  const commands: { event: string; data: Record<string, unknown> }[] = [], sockets: WebSocketRoute[] = [], handshakes: { token: string }[] = [], closed: number[] = [];
  const stored: StoredMessage[] = options.firstTime ? [] : options.history ?? [
    { role: 'student', content: options.long ? 'Câu hỏi đã lưu rất dài '.repeat(100) : 'Câu hỏi đã lưu', created_at: at(1), session_no: 1 },
    { role: 'agent', content: options.long ? 'Nội dung AI đã lưu rất dài '.repeat(180) : 'Câu trả lời đã lưu từ máy chủ.', created_at: at(2), session_no: 1 },
  ];
  const sessionId = 100;
  let turn = 0;
  const save = (role: StoredMessage['role'], content: string) => {
    stored.push({ role, content, created_at: new Date(Date.UTC(2026, 9, 20, 7, 0, stored.length)).toISOString(), session_no: stored.at(-1)?.session_no ?? 1 });
  };
  const emit = (event: string, data: unknown, index = sockets.length - 1) => {
    try { sockets[index]?.send(`42${JSON.stringify([event, data])}`); } catch { /* closed fixture socket */ }
  };
  if (options.authenticated !== false) await page.addInitScript(() => {
    if (sessionStorage.getItem('advisor.fixture.initialized')) return;
    sessionStorage.setItem('advisor.fixture.initialized', 'true');
    sessionStorage.setItem('aihn.auth.v1', JSON.stringify({ version: 1, ownerId: 71, rememberMe: false, tokens: { accessToken: 'access', refreshToken: 'refresh' } }));
  });
  await page.route('http://localhost:3000/api/v1/**', async route => {
    const request = route.request(), url = new URL(request.url()), path = url.pathname, method = request.method();
    const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
    if (method === 'OPTIONS') { await route.fulfill({ status: 204, headers }); return; }
    requests.push({ path, method, query: url.searchParams });
    const owner = options.owner ?? 71;
    let status = 200, data: unknown = { id: owner, fullname: `Học sinh ${owner}`, role: 'USER' };
    if (path.endsWith('/login')) data = { user: data, accessToken: 'next-access', refreshToken: 'next-refresh' };
    if (path.endsWith('/refresh')) data = { accessToken: 'rotated-access', refreshToken: 'rotated-refresh' };
    if (path.endsWith('/history-by-user')) data = { formattedHistory: options.assessment === false ? [] : [{ attemptId: 812, finishAt: '2026-10-14T07:00:00.000Z', analyzeType: 'NORMAL', primaryAnalyze: null }], pageInfo: { hasNext: false, nextCursor: null } };
    if (path.endsWith('/journey')) data = { welcome: stored.length ? null : welcomeText };
    if (path.endsWith('/journey/messages')) {
      const before = url.searchParams.get('before'), limit = Number(url.searchParams.get('limit'));
      status = options.messagesStatus ?? 200;
      data = options.messages ?? (owner === 71 ? stored.filter(item => !before || item.created_at < before).slice(-limit) : []);
    }
    if (path.endsWith('/me')) {
      if (method === 'DELETE') { deleteBodies.push(request.postDataJSON()); data = { deleted: true }; }
      else data = { fullname: `Học sinh ${owner}`, phone: null, address: null, gender: null, class: null, email: 'a@example.test' };
    }
    try { await route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify({ status, data }) }); } catch { /* cancelled query */ }
  });
  await page.routeWebSocket('ws://localhost:3000/socket.io/**', ws => {
    const index = sockets.length; sockets.push(ws); let activeTurn = '';
    ws.send(`0${JSON.stringify({ sid: `engine-${index}`, upgrades: [], pingInterval: 100000, pingTimeout: 100000, maxPayload: 1000000 })}`);
    ws.onClose(() => { if (!closed.includes(index)) closed.push(index); });
    ws.onMessage(async raw => {
      const frame = String(raw);
      if (frame.startsWith('40')) {
        handshakes.push(JSON.parse(frame.slice(2)) as { token: string }); ws.send(`40${JSON.stringify({ sid: `socket-${index}` })}`); await options.connectGate;
        if (options.refuse) emit('error', { code: 'ASSESSMENT_REQUIRED', message: 'Complete the assessment first' }, index);
        else emit('connected', { sessionId, userID: options.connectedOwner ?? options.owner ?? 71, attemptId: 812, title: null }, index);
        return;
      }
      if (!frame.startsWith('42')) return;
      const [event, data] = JSON.parse(frame.slice(2)) as [string, Record<string, unknown>]; commands.push({ event, data });
      if (event === 'refresh_auth') emit('auth_refreshed', undefined, index);
      if (event === 'stop_generation') emit('generation_stopped', { sessionId, turnId: activeTurn }, index);
      if (event !== 'ask') return;
      activeTurn = `turn-${++turn}`;
      const token = (content: string) => { emit('answer_token', { sessionId, turnId: activeTurn, content }, index); };
      if (options.mode === 'silent') return;
      if (options.mode === 'early') token('Trả lời ');
      emit('queue_joined', { sessionId, turnId: activeTurn, message: 'Đang xử lý' }, index);
      if (options.mode === 'waiting') return;
      if (options.mode === 'failed') {
        const failure = { sessionId, turnId: activeTurn, status: 'failed', code: 'AI_CONNECTION_FAILED', message: 'AI connection failed.' };
        emit('answer_end', failure, index); emit('answer_error', failure, index); return;
      }
      if (options.mode !== 'early') token('Trả lời ');
      if (options.mode === 'hold') return;
      token('từ máy chủ.');
      // AI-Service stores both messages before it reports the end of the turn.
      save('student', String(data.content)); save('agent', 'Trả lời từ máy chủ.');
      emit('answer_end', { sessionId, turnId: activeTurn, status: 'completed' }, index);
    });
  });
  return { requests, deleteBodies, commands, sockets, handshakes, closed, emit, stored, current: () => ({ sessionId, turnId: `turn-${turn}` }) };
}
