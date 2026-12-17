import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSessionStore } from '@/shared/session/session';
import { clearUserDrafts } from '@/shared/session/user-drafts';
import { createAdvisorController } from '@/modules/advisor/model/advisor.socket';
import type { AdvisorTransport } from '@/modules/advisor/model/advisor.socket';
import { createAdvisorDraftStore, advisorDraftKey } from '@/modules/advisor/model/advisor.draft';
function setup() {
  const session = createSessionStore(); session.establish({ id: 71, fullname: 'A', role: 'USER' }, { accessToken: 'a1', refreshToken: 'r1' });
  const transports: { listeners: Map<string, (data?: unknown) => void>; socket: AdvisorTransport; live: boolean }[] = [];
  const factory = vi.fn(() => {
    const entry = { listeners: new Map<string, (data?: unknown) => void>(), socket: {} as AdvisorTransport, live: false };
    entry.socket = { get connected() { return entry.live; }, on: (name, fn) => { entry.listeners.set(name, fn); }, emit: vi.fn(), connect: vi.fn(() => { entry.live = true; }), close: vi.fn(() => { entry.live = false; entry.listeners.clear(); }), updateAuth: vi.fn() }; transports.push(entry); return entry.socket;
  });
  const outcome = vi.fn();
  const controller = createAdvisorController({ ownerId: 71, revision: session.read().revision, session, transport: factory, onOutcome: outcome });
  const dispose = controller.mount(), event = (name: string, payload?: unknown) => transports.at(-1)?.listeners.get(name)?.(payload);
  const begin = () => { controller.begin(); event('connected', { sessionId: 100, attemptId: 812, userID: 71, title: null }); };
  const queue = () => event('queue_joined', { sessionId: 100, turnId: 't1' });
  return { session, controller, event, begin, queue, dispose, transports, factory, outcome };
}
afterEach(() => { vi.useRealTimers(); });
describe('advisor transport ownership and terminal correlation', () => {
  it('creates no socket on mount, one on explicit connection and rejects blank/oversized/double asks', () => {
    const f = setup(); expect(f.factory).not.toHaveBeenCalled(); f.begin(); f.controller.begin(); expect(f.factory).toHaveBeenCalledTimes(1);
    expect(f.controller.ask('  ')).toBe(false); expect(f.controller.ask('x'.repeat(5001))).toBe(false); expect(f.controller.ask('Câu hỏi')).toBe(true); expect(f.controller.ask('Câu hỏi')).toBe(false);
    expect(f.transports[0]!.socket.emit).toHaveBeenCalledExactlyOnceWith('ask', { sessionId: 100, content: 'Câu hỏi' }); f.dispose();
  });
  it('binds early tokens after queue ack and filters other sessions/turns and duplicate terminals', () => {
    const f = setup(); f.begin(); f.controller.ask('Câu hỏi'); f.event('answer_token', { sessionId: 100, turnId: 't1', content: 'A' }); expect(f.controller.read().turn?.answer).toBe(''); f.queue(); expect(f.controller.read().turn?.answer).toBe('A');
    f.event('answer_token', { sessionId: 21, turnId: 't1', content: 'X' }); f.event('answer_token', { sessionId: 100, turnId: 't2', content: 'Y' }); f.event('answer_end', { sessionId: 100, turnId: 't2', status: 'completed' }); expect(f.controller.read().phase).toBe('streaming');
    f.event('answer_end', { sessionId: 100, turnId: 't1', status: 'failed' }); f.event('answer_error', { sessionId: 100, turnId: 't1', status: 'failed' }); f.event('answer_token', { sessionId: 100, turnId: 't1', content: 'Z' }); expect(f.controller.read().turn?.answer).toBe('A'); expect(f.outcome.mock.calls.map(x => x[0])).toEqual(['awaiting','failed']); f.dispose();
  });
  it('retires completed turn IDs so late old queue/token/end cannot complete a later pending ask', () => {
    const f = setup(); f.begin(); f.controller.ask('First'); f.queue(); f.event('answer_end', { sessionId: 100, turnId: 't1', status: 'completed' }); f.controller.ask('Second', ['student:1', 'agent:2']); f.queue(); f.event('answer_token', { sessionId: 100, turnId: 't1', content: 'old' }); f.event('answer_end', { sessionId: 100, turnId: 't1', status: 'completed' }); expect(f.controller.read().phase).toBe('awaiting');
    f.event('queue_joined', { sessionId: 100, turnId: 't2' }); f.event('answer_token', { sessionId: 100, turnId: 't2', content: 'new' }); expect(f.controller.read().turn).toMatchObject({ question: 'Second', answer: 'new', savedKeys: ['student:1', 'agent:2'] }); f.dispose();
  });
  it('stop has one command and only matching cancellation acknowledges completion', () => {
    const f = setup(); f.begin(); f.controller.ask('Stop'); f.queue(); f.controller.stop(); f.controller.stop(); expect(f.transports[0]!.socket.emit).toHaveBeenLastCalledWith('stop_generation', { sessionId: 100 }); f.event('generation_stopped', { sessionId: 100, turnId: 'other' }); expect(f.controller.read().phase).toBe('stopping'); f.event('generation_stopped', { sessionId: 100, turnId: 't1' }); expect(f.controller.read().phase).toBe('cancelled'); expect(f.outcome).toHaveBeenLastCalledWith('cancelled', 'Stop'); f.dispose();
  });
  it('token rotation renews the same socket and blocks asks until auth_refreshed; owner change clears view and closes', () => {
    const f = setup(); f.begin(); f.session.rotate({ accessToken: 'a2', refreshToken: 'r2' }, f.session.read().revision); expect(f.factory).toHaveBeenCalledTimes(1); expect(f.transports[0]!.socket.emit).toHaveBeenLastCalledWith('refresh_auth', { token: 'a2' }); expect(f.controller.ask('wait')).toBe(false); f.event('auth_refreshed'); expect(f.controller.ask('Now')).toBe(true);
    f.session.establish({ id: 72, fullname: 'B', role: 'USER' }, { accessToken: 'b', refreshToken: 'br' }); expect(f.transports[0]!.socket.close).toHaveBeenCalledTimes(1); expect(f.controller.read().turn).toBeNull(); expect(f.controller.read().connected).toBeNull(); expect(f.controller.ask('No')).toBe(false); f.dispose();
  });
  it('queue/stream/stop/connect deadlines release busy state without mutation replay', () => {
    vi.useFakeTimers(); const f = setup(); f.begin(); f.controller.ask('Unknown'); vi.advanceTimersByTime(15_001); expect(f.controller.read().phase).toBe('unknown'); expect(f.outcome).toHaveBeenLastCalledWith('unknown','Unknown'); expect(f.transports[0]!.socket.emit).toHaveBeenCalledTimes(1); f.dispose(); expect(vi.getTimerCount()).toBe(0);
    for (const stop of [false,true]) { const run = setup(); run.begin(); run.controller.ask('Unknown'); run.queue(); if (stop) run.controller.stop(); vi.advanceTimersByTime(stop ? 10_001 : 35_001); expect(run.controller.read().phase).toBe('unknown'); run.dispose(); expect(vi.getTimerCount()).toBe(0); }
    const connection = setup(); connection.controller.begin(); vi.advanceTimersByTime(12_001); expect(connection.controller.read().connection).toBe('disconnected'); connection.dispose(); expect(vi.getTimerCount()).toBe(0);
  });
  it('cleanup stops only the acknowledged current turn, removes handlers/timers and never auto-reconnects', () => {
    vi.useFakeTimers(); const f = setup(); f.begin(); f.controller.ask('Running'); f.queue(); const late = f.transports[0]!.listeners.get('answer_token')!; f.dispose(); late({ sessionId:100,turnId:'t1',content:'late' }); expect(f.controller.read().turn?.answer).toBe(''); expect(f.transports[0]!.socket.emit).toHaveBeenLastCalledWith('stop_generation', { sessionId:100 }); expect(f.transports[0]!.listeners.size).toBe(0); expect(vi.getTimerCount()).toBe(0); vi.advanceTimersByTime(200_000); expect(f.factory).toHaveBeenCalledTimes(1);
  });
  it('rejects a connected owner mismatch and malformed token content without exposing data', () => {
    const f = setup(); f.controller.begin(); f.event('connected', { sessionId:100,attemptId:812,userID:72,title:'Private' }); expect(f.controller.read().connected).toBeNull(); f.dispose();
    const run = setup(); run.begin(); run.controller.ask('Protocol'); run.queue(); run.event('answer_token', {sessionId:100,turnId:'t1',content:{unsafe:true}}); expect(run.controller.read().phase).toBe('unknown'); expect(run.controller.read().turn?.answer).toBe(''); run.dispose();
  });
  it('locks the chat when the assessment is gone and keeps a pending question', () => {
    const f = setup(); f.controller.askOrConnect('Câu hỏi'); f.event('error', { code: 'ASSESSMENT_REQUIRED', message: 'Assessment required' });
    expect(f.controller.read()).toMatchObject({ connection: 'locked', connected: null, notice: null });
    expect(f.transports[0]!.socket.close).toHaveBeenCalledTimes(1); expect(f.controller.ask('Nữa')).toBe(false); expect(f.controller.askOrConnect('Nữa')).toBe(false); f.dispose();
  });
  it('sends a question queued while connecting exactly once', () => {
    const f = setup(); expect(f.controller.askOrConnect('Câu hỏi')).toBe(true); f.event('connected', { sessionId: 100, attemptId: 812, userID: 71, title: null });
    expect(f.transports[0]!.socket.emit).toHaveBeenCalledExactlyOnceWith('ask', { sessionId: 100, content: 'Câu hỏi' }); f.dispose();
  });
  it('ignores empty heartbeat answer_token frames while resetting the turn deadline', () => {
    vi.useFakeTimers();
    const f = setup();
    f.begin();
    f.controller.ask('Heartbeat');
    f.queue();
    vi.advanceTimersByTime(25_000);
    f.event('answer_token', { sessionId: 100, turnId: 't1', content: '' });
    expect(f.controller.read().phase).toBe('queued');
    expect(f.controller.read().turn?.answer).toBe('');
    vi.advanceTimersByTime(20_000);
    expect(f.controller.read().phase).toBe('queued');
    vi.advanceTimersByTime(16_000);
    expect(f.controller.read().phase).toBe('unknown');
    f.dispose();
  });
});
describe('advisor draft persistence', () => {
  it('keeps one failed question per student and clears only on explicit confirmation', () => {
    const values = new Map<string,string>(), storage = { getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);},removeItem:(key:string)=>{values.delete(key);} };
    const draft = createAdvisorDraftStore(9001,storage); draft.write('Unknown',true); expect(JSON.parse(values.get(advisorDraftKey(9001))!)).toMatchObject({ownerId:9001,content:'Unknown',needsReview:true}); expect(createAdvisorDraftStore(9002,storage).read().content).toBe(''); draft.write('',false); expect(values.has(advisorDraftKey(9001))).toBe(false);
  });
  it('restores review-required drafts and preserves corrupt/foreign versions until explicit discard', () => {
    const raw = (ownerId:number,version:number)=>({getItem:()=>JSON.stringify({version,ownerId,content:'Preserved',needsReview:true}),setItem:vi.fn(),removeItem:vi.fn()});
    expect(createAdvisorDraftStore(9003,raw(9003,1)).read()).toMatchObject({content:'Preserved',needsReview:true});
    const storage = raw(9004,2), draft = createAdvisorDraftStore(9004,storage); expect(draft.read().blocked).toBe(true); expect(draft.write('Overwrite',false)).toBe(false); expect(storage.setItem).not.toHaveBeenCalled(); draft.discard(); expect(draft.read().blocked).toBe(false);
  });
  it('storage denial retains question in memory and reports persistence failure', () => {
    const storage={getItem:()=>null,setItem:()=>{throw new Error('denied');},removeItem:()=>{throw new Error('denied');}};const draft=createAdvisorDraftStore(9005,storage);draft.write('Keep',true);expect(draft.read()).toMatchObject({content:'Keep',needsReview:true,storageFailed:true});
  });
  it('forgets the in-memory draft of a restarted student only', () => {
    const mine = createAdvisorDraftStore(9006), other = createAdvisorDraftStore(9007); mine.write('Mine', true); other.write('Other', false);
    vi.stubGlobal('window', {}); clearUserDrafts(9006); vi.unstubAllGlobals();
    expect(mine.read()).toMatchObject({ content: '', needsReview: false }); expect(other.read().content).toBe('Other');
  });
});
