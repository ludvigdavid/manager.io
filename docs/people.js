// The managers as people: how much risk they take, how good they are, and how both change. Balanced and experienced managers act exactly as the rules say.
// The style is a number from -1 (cautious) to 1 (bold). Nobody is told it: the player sees the word for it, and what they do. Pure functions, except those that say otherwise.
import { COMPANY as C } from './company.js';
import { months } from './staff.js';
import { drive } from './pay.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const NAMES = ['Kim Berg', 'Robin Ek', 'Alex Lund', 'Charlie Holm', 'Sam Nyberg', 'Lo Sand', 'Mika Dahl', 'Eli Strand', 'Noa Lind', 'Billie Falk', 'Tove Ask', 'Jamie Hed', 'Love Bergman', 'Max Vik', 'Andrea Hall', 'Micha Roos', 'Sasha Blom', 'Nico Frank', 'Vanja Ström', 'Ricky Åberg', 'Juno Hult', 'Marion Ros', 'Kit Sund', 'Toni Wall'];
export const STYLES = {
  cautious: { name: 'Cautious', cfo: 'Wants a large buffer and little debt.', production: 'Suggests a smaller safety stock, and is slow to ask for more room.', sales: 'Changes the price in small steps.', marketing: 'Spends less, and stops early when an ad doesn\u2019t pay.', ceo: 'Wants money in the account first, and grows when it is there.' },
  balanced: { name: 'Balanced', cfo: 'Wants a few months of costs in the bank, and the mix of debt that is cheapest.', production: 'Follows the orders and the season.', sales: 'Changes the price when there is reason to.', marketing: 'Spends as long as the last krona pays.', ceo: 'Weighs growth against the account, by the targets you set.' },
  bold: { name: 'Bold', cfo: 'Is fine with a small buffer and more debt.', production: 'Suggests a larger safety stock, and wants to grow early.', sales: 'Changes the price a lot at a time.', marketing: 'Spends more, and gives the ads longer before stopping.', ceo: 'Puts growth first, and lives with little money in the account.' },
};
export const LEVELS = [{ k: 0.85, w: 0.9, name: 'New in the role', note: 'Gets less out of the job, for a lower wage' }, { k: 1, w: 1, name: 'Experienced', note: 'Does the job as described' }, { k: 1.15, w: 1.1, name: 'Very experienced', note: 'Gets more out of the job, for a higher wage' }];
export const kind = t => t < -0.33 ? 'cautious' : t > 0.33 ? 'bold' : 'balanced';
export const get = (s, id) => (id === 'analyst' || id === 'mna' ? s?.[id] : s?.people?.list?.[id]) || null;
/** The part of full time a manager works: in a small company there is less to look after. */
export const hours = s => { const l = s?.history?.slice(-12) || [], year = l.length ? l.reduce((a, h) => a + h.pl.revenue, 0) / l.length * 12 : 0; return C.hours.find(x => year < x.under)?.h ?? 1; };
export const share = (s, id) => { const p = get(s, id); return p ? p.h ?? ('start' in p ? 1 : hours(s)) : hours(s); };
/** In January the hours follow how large the company has become. Returns whether anybody's changed. */
export function rehour(s) { const h = hours(s); let n = 0; for (const p of Object.values(s.people?.list || {})) if ((p.h ?? 1) !== h) { p.h = h; n++; } return n ? h : 0; }
export const style = (s, id) => get(s, id)?.t ?? 0;
export const kindOf = (s, id) => kind(style(s, id));
export const levelOf = p => LEVELS.find(x => x.k === p.k) || LEVELS[1];
/** How much a manager gets out of the job: their experience, and a few months to get going. */
const own = (s, id) => { const p = get(s, id); return p ? p.k * (p.start === null ? 1 : [0.6, 0.8][s.month - p.start] ?? 1) : 1; };
/** With a CEO to lead them, the others get more out of theirs. */
export const skill = (s, id) => s?.coach?.[id] ? 0 : own(s, id) * (1 + drive(s, id)) * (id !== 'ceo' && s?.managers?.ceo ? 1 + C.managers.find(x => x.id === 'ceo').lead * own(s, 'ceo') : 1);
/** Whether they decide by themselves in their own area. With a CEO who has free rein, everyone they lead does, within the CEO’s limit. */
export const free = (s, id) => { const f = s.people?.rein || {}, in_ = x => !!s.managers?.[x] && !!s.plan.managers?.[x] && !s.coach?.[x]; return in_(id) && (in_('ceo') && f.ceo !== undefined || f[id] !== undefined); };
/** The CEO runs the whole company within the owner's rules (people.run). */
export const runs = s => free(s, 'ceo') && !!s.people.run && !s.coach?.ceo;
/** What the bank lends, as far as the owner lets the CEO borrow. */
export const lends = (s, most) => (runs(s) ? Math.max(s.b.loan, Math.round(most * s.people.run.loan / 10000) * 10000) : most);
export const start = seed => ({ seed: seed | 0, list: {}, round: {}, picks: {}, rein: {} });
/** For a game saved before managers were people: those employed are balanced and know the job. */
export function fromBefore(s) { const p = start(s.seed); for (const x of C.managers) if (s.managers?.[x.id]) p.list[x.id] = { ...candidates({ people: p }, x.id)[1], k: 1, w: 1, t: 0, born: 0, start: null, log: [], rest: {} }; return p; }

const hash = (...n) => { let h = 2166136261; for (const x of n) { h = Math.imul(h ^ x, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; } return h >>> 0; };
/** Three people to choose from, one of each style. The same three until somebody is hired or leaves. */
export function candidates(s, id) {
  const p = s.people, i = C.managers.findIndex(x => x.id === id), n = p.round[id] || 0, h = hash(p.seed, i + 1, n + 1), levels = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [1, 0, 2], [0, 2, 1], [2, 1, 0]][h % 6];
  const at = (hash(p.seed, 77) % NAMES.length + i * 3 + n * 5) % NAMES.length; // four managers never share a name
  return ['cautious', 'balanced', 'bold'].map((k, j) => { const l = LEVELS[levels[j]], born = { cautious: -0.7, balanced: 0, bold: 0.7 }[k] + (hash(h, j) % 21 - 10) / 100; return { name: NAMES[(at + j) % NAMES.length], t: born, born, k: l.k, w: l.w }; });
}
/** One month's wage as notice, and one more for each full year, at most three. The same rule as for everyone else, but a manager leaves at once and gets the wages for it. */
export const notice = (s, id) => { const p = get(s, id); return p && p.start !== null ? months(p.start, s.month) : 1; };
/** True when the one who is there now leaves when the month closes, also when somebody else takes over. */
export const leaves = (s, id) => !!s.managers[id] && (!s.plan.managers[id] || !!s.people?.picks[id]);
/** Those who leave, and those who start next month. Works on the state it is given, before the managers are changed. */
export function change(s) {
  const p = s.people; if (!p) return;
  for (const { id } of C.managers) {
    const next = !!s.plan.managers[id], had = !!s.managers[id];
    if (had && (!next || p.picks[id])) { delete p.list[id]; delete p.rein[id]; if (id === 'ceo' && !next) { delete p.run; delete p.calm; } if (!next) p.round[id] = (p.round[id] || 0) + 1; }
    if (next && (!had || p.picks[id])) { const x = p.picks[id] || { ...candidates(s, id)[1], k: 1, w: 1 }; p.list[id] = { ...x, h: hours(s), start: s.month, log: [], rest: {} }; p.round[id] = (p.round[id] || 0) + 1; }
  }
  p.picks = {};
}
/** The analyst starts and leaves by the same rules. */
export function report(s) { for (const k of ['analyst', 'mna']) if (!s.plan[k]) delete s[k]; else if (!s[k]) { const taken = [...Object.values(s.people?.list || {}), s.analyst, s.mna].filter(Boolean).map(x => x.name), n = hash(s.seed | 0, s.month, k === 'mna' ? 17 : 9) % NAMES.length; s[k] = { start: s.month, name: [...NAMES.slice(n), ...NAMES.slice(0, n)].find(x => !taken.includes(x)), h: hours(s), said: {} }; } }
/** What a month does to them: a loss makes them more careful, good months bring back who they are. */
export function drift(s, h, mood) {
  const good = s.history.slice(-3);
  for (const [id, p] of Object.entries(s.people?.list || {})) {
    const was = kind(p.t), loss = h.pl.pretax < 0, up = !loss && good.length === 3 && good.every(x => x.pl.pretax > 0);
    p.t = clamp(p.t + (p.born - p.t) * 0.06 + (loss ? -0.1 : up ? 0.02 : 0) + (mood === 'falling' || mood === 'weak' ? -0.02 : mood === 'rising' || mood === 'strong' ? 0.015 : 0), -1, 1);
    turn(p, was, s.month, loss ? 'The company has been losing money' : up ? 'Several good months in a row have given them confidence' : 'They are getting back to how they usually work');
  }
}
/** Being shouted at makes people careful. */
export function scold(s, id) { const p = get(s, id); if (!p) return; const was = kind(p.t); p.t = clamp(p.t - 0.18, -1, 1); turn(p, was, s.month, 'You raised your voice at the meeting'); }
function turn(p, was, m, why) { const now = kind(p.t); if (now !== was) p.turned = { m, from: was, to: now, why }; }
