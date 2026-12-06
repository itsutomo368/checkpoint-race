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
// ---------- ミッション ----------
// 種類ごとの名前と、自動判定かどうか
export const MTYPES = {
  reach: { label: '地点に行け', auto: true },
  all: { label: '複数の地点を回れ', auto: true },
  secret: { label: '秘密の地点', auto: true },
  move: { label: '速さ別の移動距離', auto: true },
  still: { label: '乗り物禁止', auto: true },
  away: { label: '遠くへ・方角へ', auto: true },
  near: { label: '他チームに接近', auto: true },
  avoid: { label: '他チームから逃げ切れ', auto: true },
  bonus: { label: 'ボーナスタイム', auto: true },
  quiz: { label: '現地クイズ', auto: true },
  word: { label: '隠しワード', auto: true },
  manual: { label: '本部が判定', auto: false }
};
// スプレッドシート「ミッション」シートの20個。cps は地点名（含まれていれば一致）で指定
export const TEMPLATES = [
  { g: '場所', type: 'reach', title: '30分以内に三嶋大社へ行け', desc: '制限時間内に三嶋大社の判定範囲に入ったらクリア', pts: 20, min: 30, cfg: { cps: ['三嶋大社'], n: 0 } },
  { g: '場所', type: 'reach', title: '一番乗りチャレンジ：白滝公園', desc: '最初に着いた1チームだけが得点', pts: 25, min: 60, cfg: { cps: ['白滝公園'], n: 1 } },
  { g: '場所', type: 'reach', title: '源兵衛川に先着2チーム', desc: '着いた順に2チームまで得点', pts: 15, min: 60, cfg: { cps: ['源兵衛川'], n: 2 } },
  { g: '場所', type: 'secret', title: '秘密のチェックポイント', desc: 'ヒントだけを頼りに場所を探せ', pts: 30, min: 30, cfg: { hint: '梅花藻が咲く小さな庭', at: '梅花藻', r: 100 } },
  { g: '場所', type: 'all', title: '20分以内に駅を2つ回れ', desc: '三島駅と三島広小路駅の両方に行けばクリア', pts: 20, min: 20, cfg: { cps: ['三島駅', '三島広小路駅'], order: false } },
  { g: '場所', type: 'all', title: '楽寿園 → 白滝公園 → 三嶋大社の順で回れ', desc: '順番どおりに回ったらクリア', pts: 25, min: 45, cfg: { cps: ['楽寿園', '白滝公園', '三嶋大社'], order: true } },
  { g: '移動', type: 'move', title: 'バスで3km以上移動せよ', desc: '時速15〜60kmの移動を合計3km', pts: 15, min: 40, cfg: { km: 3, min: 15, max: 60 } },
  { g: '移動', type: 'move', title: '電車で1駅以上移動せよ', desc: '時速30km以上の移動を合計1.5km（電車1駅ぶんの目安）', pts: 15, min: 30, cfg: { km: 1.5, min: 30, max: 160 } },
  { g: '移動', type: 'move', title: '歩いて合計2km移動せよ', desc: '時速7km以下の移動を合計2km', pts: 10, min: 30, cfg: { km: 2, min: 0, max: 7 } },
  { g: '移動', type: 'still', title: '15分間、乗り物禁止', desc: '15分間ずっと時速7km以下でいればクリア。自動判定をONにしたままにすること', pts: 10, min: 15, cfg: { max: 7 } },
  { g: '移動', type: 'away', title: '今いる場所から1km以上離れろ', desc: '発令時の位置から直線で1km', pts: 10, min: 20, cfg: { km: 1, dir: '' } },
  { g: '移動', type: 'away', title: '北へ向かえ：500m以上北へ', desc: '発令時の位置から北へ500m', pts: 10, min: 20, cfg: { km: 0.5, dir: 'N' } },
  { g: 'チーム', type: 'manual', title: '全員集合：チーム全員が半径50m以内に集まれ', desc: '全員が写った写真を本部に送ったらクリア', pts: 10, min: 10, cfg: {} },
  { g: 'チーム', type: 'manual', title: '分散作戦：同時に2か所の別々のチェックポイントにいろ', desc: '同じ時刻の写真を2か所から本部に送ったらクリア', pts: 20, min: 30, cfg: {} },
  { g: 'チーム', type: 'near', title: '他チームに接近せよ', desc: '他チームの100m以内に入ったらクリア', pts: 15, min: 30, cfg: { m: 100 } },
  { g: 'チーム', type: 'avoid', title: '逃げ切れ：他チームの200m以内に入るな', desc: '時間いっぱい逃げ切ればクリア。自動判定をONにしたままにすること', pts: 15, min: 20, cfg: { m: 200 } },
  { g: '時間', type: 'bonus', title: 'ボーナスタイム：チェックポイント2倍', desc: 'この時間に通過したチェックポイントは点数2倍', pts: 0, min: 20, cfg: { mult: 2 } },
  { g: '入力', type: 'quiz', title: '現地クイズ：三嶋大社', desc: '三嶋大社に着くと問題が出る', pts: 15, min: 30, cfg: { cp: '三嶋大社', q: '', a: '' } },
  { g: '入力', type: 'word', title: '隠しワード：3地点で文字を集めて言葉を完成させろ', desc: '各地点で1文字ずつ手に入る', pts: 25, min: 60, cfg: { cps: ['白滝公園', '源兵衛川', '三嶋大社'], letters: '', a: '' } },
  { g: '時間', type: 'reach', title: 'ぴったり到着：15:55〜16:00に教室へ戻れ', desc: 'この5分間に教室に着いたらクリア', pts: 10, from: '15:55', to: '16:00', cfg: { cps: ['教室', 'スクール'], n: 0 } }
];
export const DIRS = { '': 'どの方向でも', N: '北', S: '南', E: '東', W: '西' };
const minutes = s => { const m = String(s || '').match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : null; };
// チェックポイントの有効時間帯（開始・終了が空なら終日）
export function inWindow(c, t = Date.now()) {
  const f = minutes(c.from), to = minutes(c.to);
  if (f == null && to == null) return true;
  const d = new Date(t), m = d.getHours() * 60 + d.getMinutes();
  return (f == null || m >= f) && (to == null || m <= to);
}
export const windowText = c => (c.from || c.to) ? `${c.from || ''}〜${c.to || ''}` : '';
// 今日の「15:55」などを時刻（ミリ秒）にする
export function todayAt(s) { const m = minutes(s); if (m == null) return NaN; const d = new Date(); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d.getTime(); }
// ミッションの判定条件を短い文章にする
export function describe(m, cps) {
  const g = m.cfg || {}, nm = id => (cps.find(c => c.id === id) || { name: '?' }).name, list = (g.cps || []).map(nm);
  switch (m.type) {
    case 'reach': return `${list.join('・')} に行く` + (Number(g.n) > 0 ? `（先着${g.n}チーム）` : '');
    case 'all': return `${list.join(g.order ? ' → ' : '・')} を${g.order ? '順番に' : '全部'}回る`;
    case 'secret': return `ヒント：${g.hint || ''}`;
    case 'move': return `時速${num(g.min)}〜${num(g.max, 999)}kmの移動を合計${num(g.km)}km`;
    case 'still': return `時間いっぱい時速${num(g.max, 7)}km以下（自動判定ONのまま）`;
    case 'away': return `発令時の位置から${DIRS[g.dir || ''] === 'どの方向でも' ? '' : DIRS[g.dir] + 'へ'}${num(g.km)}km`;
    case 'near': return `他チームの${num(g.m, 100)}m以内に入る`;
    case 'avoid': return `時間いっぱい他チームの${num(g.m, 200)}m以内に入らない（自動判定ONのまま）`;
    case 'bonus': return `この時間のチェックポイントは${num(g.mult, 2)}倍`;
    case 'quiz': return `${nm(g.cp)} に着くと問題が出る`;
    case 'word': return `${list.join('・')} で1文字ずつ集めて答える`;
    default: return '本部が判定';
  }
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
  const st = { S: { teams: [], players: [], checkpoints: [], missions: [], games: [], rankPts: [], coef: 1 }, log: [], pos: {}, prog: {}, rev: 0, role: '', teamKey: '', ready: false, err: '', key };
  st.apply = (r, force) => {
    if (r.error) { st.err = r.message || r.error; st.errCode = r.error; onChange('error'); return; }
    st.err = ''; st.errCode = '';
    if (r.same) { onChange('same'); return; }
    if (!force && !accept()) return;
    // 新しい版の GAS は prog を返す。無ければ Apps Script が古いまま
    st.oldServer = !('prog' in r);
    st.rev = r.rev; st.role = r.role; st.teamKey = r.teamKey || st.teamKey;
    // keep() が true のとき（本部にまだ送っていない変更があるとき）は手元の設定を残す
    if (!keep()) { st.S = config(r); st.S.coef = num(st.S.coef, 1); }
    st.log = r.log || []; st.pos = r.pos || {}; st.prog = r.prog || {}; st.ready = true;
    onChange('state');
  };
  st.call = async (a, body = {}, force = true) => { const r = await call({ a, k: st.key, ...body }); st.apply(r, force); return r; };
  let timer = 0;
  st.poll = async () => {
    clearTimeout(timer);
    // 隠していたミッションの開始時刻を過ぎたら、変更がなくても全部取り直す（中身を受け取るため）
    if (st.S.missions.some(m => m.hidden && m.start <= Date.now())) st.rev = 0;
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
