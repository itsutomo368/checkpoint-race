// 本部ページとチームページで共有するコード（GAS の API とやりとりする）
import { API_URL } from './config.js';

export const COLORS = ['#e8382f', '#1f6fe0', '#e0a800', '#19a35b', '#8b4be0', '#e8559a'];
export const NAMES = ['レッド', 'ブルー', 'イエロー', 'グリーン', 'パープル', 'ピンク'];
export const SCHED = [['10:00', '教室からスタート'], ['13:00', 'サントムーンでボーリング＋お昼ご飯　中間発表'], ['14:30', '各チーム自由行動（プレゼントを買うのは絶対条件）'], ['16:00', '教室集合、中継結果'], ['16:10', '作った大戦ゲーム＋スマブラとか'], ['18:10', '結果発表、プレゼント交換'], ['18:30', 'ケンタッキー'], ['19:00', 'みんなでゲーム（カメラのやつとか）']];

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Math.random().toString(36).slice(2, 9);
export const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
export const hm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
export const left = u => { const s = Math.max(0, Math.round((u - Date.now()) / 1000)); return s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '時間切れ'; };
export const km = m => (num(m) / 1000).toFixed(1) + 'km';
export function dist(a, b) {
  const R = 6371000, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const CFG = ['teams', 'players', 'checkpoints', 'missions', 'games', 'rankPts', 'coef'];
export const config = r => { const o = {}; for (const k of CFG) o[k] = r[k]; return o; };

// 合言葉（URLの ?k= か、前回入力したもの）
// 本部ページとチームページで保存場所を分ける（同じスマホで両方開いても合言葉が混ざらない）
export function getKey(slot) {
  const u = new URLSearchParams(location.search).get('k');
  try { if (u) localStorage.setItem(slot, u); return u || localStorage.getItem(slot) || ''; } catch (e) { return u || ''; }
}
export function setKey(slot, k) { try { localStorage.setItem(slot, k); } catch (e) { } }

// GAS は Content-Type: text/plain で送ると追加の確認通信なしで受け取れる
async function call(body) {
  if (!/^https:\/\/script\.google\.com\//.test(API_URL)) throw new Error('config.js に GAS の URL が入っていません');
  const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
  if (!res.ok) throw new Error('通信エラー ' + res.status);
  return res.json();
}

/**
 * サーバーの状態を定期的に取りに行く。
 * accept() が false の間（本部が保存待ちのとき）は受け取った状態を捨て、次回また取り直す。
 */
export function start(key, onChange, { interval = 6000, accept = () => true, keep = () => false } = {}) {
  const st = { S: { teams: [], players: [], checkpoints: [], missions: [], games: [], rankPts: [], coef: 1 }, log: [], pos: {}, bases: {}, rev: 0, role: '', teamKey: '', ready: false, err: '', key };
  st.apply = (r, force) => {
    if (r.error) { st.err = r.message || r.error; st.errCode = r.error; onChange('error'); return; }
    st.err = ''; st.errCode = '';
    if (r.same) { onChange('same'); return; }
    if (!force && !accept()) return;
    st.rev = r.rev; st.role = r.role; st.teamKey = r.teamKey || st.teamKey;
    // keep() が true のとき（本部にまだ送っていない変更があるとき）は手元の設定を残す
    if (!keep()) { st.S = config(r); st.S.coef = num(st.S.coef, 1); }
    st.log = r.log || []; st.pos = r.pos || {}; st.bases = r.bases || {}; st.ready = true;
    onChange('state');
  };
  st.call = async (a, body = {}, force = true) => { const r = await call({ a, k: st.key, ...body }); st.apply(r, force); return r; };
  let timer = 0;
  st.poll = async () => {
    clearTimeout(timer);
    try { st.apply(await call({ a: 'state', k: st.key, since: st.rev })); }
    catch (e) { st.err = '接続できません（' + e.message + '）'; onChange('error'); }
    timer = setTimeout(st.poll, document.hidden ? interval * 4 : interval);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) st.poll(); });
  if (key) st.poll();
  return st;
}

// 得点の計算（記録シートの点を合計）
export const calc = st => {
  const S = st.S;
  const team = id => S.teams.find(t => t.id === id);
  const teamPts = id => st.log.reduce((a, e) => e.team === id ? a + num(e.pts) : a, 0);
  const gamePts = id => st.log.reduce((a, e) => e.player === id ? a + num(e.pts) : a, 0);
  const indiv = p => Math.round(teamPts(p.team) * S.coef) + gamePts(p.id);
  const rankTeams = () => S.teams.map(t => ({ t, p: teamPts(t.id), m: S.players.filter(p => p.team === t.id).length })).sort((a, b) => b.p - a.p);
  const rankPlayers = () => S.players.map(p => ({ p, t: team(p.team), tot: indiv(p), g: gamePts(p.id) })).sort((a, b) => b.tot - a.tot);
  const hasCp = (cid, tid) => st.log.some(e => e.kind === 'チェックイン' && e.ref === cid && e.team === tid);
  const hasClear = (mid, tid) => st.log.some(e => e.kind === 'ミッション' && e.ref === mid && e.team === tid);
  return { team, teamPts, gamePts, indiv, rankTeams, rankPlayers, hasCp, hasClear };
};
export const places = (arr, key) => arr.map((x, i) => i && arr[i - 1][key] === x[key] ? null : i + 1).map((r, i, a) => { while (r === null) r = a[--i]; return r; });
