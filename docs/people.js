// The managers as people: how much risk they take, how good they are, and how both change. Balanced and experienced managers act exactly as the rules say.
// The style is a number from -1 (cautious) to 1 (bold). Nobody is told it: the player sees the word for it, and what they do. Pure functions, except those that say otherwise.
import { COMPANY as C } from './company.js';
import * as St from './staff.js';
import { drive } from './pay.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const NAMES = ['Kim Berg', 'Robin Ek', 'Alex Lund', 'Charlie Holm', 'Sam Nyberg', 'Lo Sand', 'Mika Dahl', 'Eli Strand', 'Noa Lind', 'Billie Falk', 'Tove Ask', 'Jamie Hed', 'Love Bergman', 'Max Vik', 'Andrea Hall', 'Micha Roos', 'Sasha Blom', 'Nico Frank', 'Vanja Ström', 'Ricky Åberg', 'Juno Hult', 'Marion Ros', 'Kit Sund', 'Toni Wall'];
export const STYLES = {
  cautious: { name: 'Cautious', cfo: 'Wants a large buffer and little debt.', production: 'Suggests a smaller safety stock, and is slow to ask for more room.', sales: 'Changes the price in small steps.', marketing: 'Spends less, and stops early when an ad doesn\u2019t pay.', ceo: 'Wants money in the account first, and grows when it is there.', land: 'Changes prices and ads in small steps.' },
  balanced: { name: 'Balanced', cfo: 'Wants a few months of costs in the bank, and the mix of debt that is cheapest.', production: 'Follows the orders and the season.', sales: 'Changes the price when there is reason to.', marketing: 'Spends as long as the last krona pays.', ceo: 'Weighs growth against the account, by the targets you set.', land: 'Follows the customers there, and changes things when there is reason to.' },
  bold: { name: 'Bold', cfo: 'Is fine with a small buffer and more debt.', production: 'Suggests a larger safety stock, and wants to grow early.', sales: 'Changes the price a lot at a time.', marketing: 'Spends more, and gives the ads longer before stopping.', ceo: 'Puts growth first, and lives with little money in the account.', land: 'Takes large steps with prices and ads.' },
};
export const LEVELS = [{ k: 0.85, w: 0.9, name: 'New in the role', note: 'Gets less out of the job, for a lower wage' }, { k: 1, w: 1, name: 'Experienced', note: 'Does the job as described' }, { k: 1.15, w: 1.1, name: 'Very experienced', note: 'Gets more out of the job, for a higher wage' }];
export const kind = t => t < -0.33 ? 'cautious' : t > 0.33 ? 'bold' : 'balanced';
export const get = (s, id) => (id?.startsWith?.('land_') ? s?.markets?.find(x => x.id === id.slice(5))?.boss : ['analyst', 'mna', 'rd'].includes(id) ? s?.[id] : s?.people?.list?.[id]) || null;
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
/** What a decision may cost with free rein: what the owner has set, or the same part of a month's sales when the company has grown since. */
const month = s => { const l = s.history.slice(-12); return l.length ? l.reduce((a, h) => a + h.pl.revenue, 0) / l.length : 0; }, tidy = n => { const k = n >= 1e7 ? 5e5 : n >= 1e6 ? 1e5 : 1e4; return Math.ceil(n / k) * k; };
export const limit = (s, id) => { const n = s.people?.rein?.[id]; return n === undefined ? undefined : Math.max(n, tidy((s.people.part?.[id] || 0) * month(s))); };
/** Sets it. Without a sum it is what the company is large enough for. */
export function allow(s, id, n) { const sales = month(s), p = s.people, usual = C.rein[id] || 0; n ??= Math.max({ production: 1500000, marketing: 50000, ceo: 1000000 }[id] || 300000, tidy(usual * sales)); p.rein[id] = n; (p.part ??= {})[id] = sales ? n / sales : usual; }
/** Limits from before 0.79 were sums that stayed the same however large the company became. Nobody's gets lower. */
export function widen(s) { for (const id of Object.keys(s.people?.rein || {})) if (C.rein[id] && s.people.part?.[id] === undefined) { const sales = month(s); (s.people.part ??= {})[id] = Math.max(C.rein[id], sales ? s.people.rein[id] / sales : 0); } }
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
  return ['cautious', 'balanced', 'bold'].map((k, j) => { const l = LEVELS[levels[j]], born = { cautious: -0.7, balanced: 0, bold: 0.7 }[k] + (hash(h, j) % 21 - 10) / 100; const [lo, hi] = A.from[levels[j]]; return { name: NAMES[(at + j) % NAMES.length], t: born, born, k: l.k, w: l.w, age: lo + hash(h, j, 5) % (hi - lo + 1) }; });
}
/** Who the CEO would choose: somebody with experience and years left, of the CEO's own kind if there is one. */
export const pick = (s, id) => { const l = candidates(s, id); return l.filter(y => y.k >= 1 && y.age < 60).sort((a, b) => (kind(b.t) === kindOf(s, 'ceo')) - (kind(a.t) === kindOf(s, 'ceo')))[0] || l[1]; };
/* ---------- Ages: everyone retires some day ---------- */
const A = C.age, ALL = [...C.managers.map(x => x.id), 'analyst', 'mna', 'rd'];
/** birth and till: the month of their birth, and the month they have left. */
export const aged = (p, m, age, n) => { p.birth = m - age * 12 - n % 12; p.till = p.birth + (A.out[0] + (n >>> 4) % (A.out[1] - A.out[0] + 1)) * 12 + n % 7; delete p.age; return p; };
export const age = (s, p) => p.age ?? Math.floor((s.month - p.birth) / 12);
/** Everyone who has no age yet gets one. Those who were employed before 0.77 stay for some years still. */
export function ages(s, old) {
  ALL.forEach((id, i) => { const p = get(s, id); if (!p || p.birth !== undefined) return; const n = hash(s.seed | 0, i + 1, p.start ?? 0, 3), [lo, hi] = i < C.managers.length ? A.from[LEVELS.findIndex(x => x.k === p.k)] || A.from[1] : A.helper;
    aged(p, s.month, p.age ?? lo + n % (hi - lo + 1) + (old ? Math.floor((s.month - (p.start ?? 0)) / 12) : 0), n); if (old) { const out = s.month + A.calm + i * A.apart + n % 9; if (p.till < out) { p.birth += out - p.till; p.till = out; } } });
}
/** Months until somebody retires, once they have said so. Null before that. */
export const retires = (s, id) => { const p = get(s, id), n = p?.till === undefined ? Infinity : p.till - s.month; return n <= A.tell ? Math.max(1, n) : null; };
export const heir = (s, id) => s.people?.heirs?.[id] || null;
/** The month a successor starts: in time to work alongside the one who leaves. */
export const joins = (s, id) => heir(s, id)?.start ?? Math.max(s.month + 1, (get(s, id)?.till ?? 0) - A.side);
export function succeed(s, id, who) { const l = s.people.heirs ||= {}; if (who) l[id] = { ...who }; else delete l[id]; }
/** Successors who are here already, and are paid next to the one they follow. */
export const beside = s => Object.entries(s.people?.heirs || {}).filter(([id, x]) => x.start !== undefined && s.managers?.[id]);
/** Six months' wages as notice. They leave at once and get the wages for it. Nobody on contract has any, and whoever was hired before 0.79 has one month, and one more for each full year, at most three. */
export const notice = (s, id) => { const p = get(s, id); return p?.c ? 0 : p?.n ?? (p && p.start !== null ? St.months(p.start, s.month) : 1); };
/** True when the one who is there now leaves when the month closes, also when somebody else takes over. */
export const leaves = (s, id) => !!s.managers[id] && (!s.plan.managers[id] || !!s.people?.picks[id]);
/** Who left a job last, when and why: 'retired', 'pay', 'ceo' or 'owner'. next: who took over. m is the first month without them. */
export function left(s, id, why, m = s.month) { const p = get(s, id); if (p) s.gone = [{ id, n: p.name, m, why, ...(heir(s, id) && why === 'retired' ? { next: heir(s, id).name } : {}), from: p.start, t: p.t, mad: p.mad || 0, made: p.made || 0, log: p.log || [], age: p.birth === undefined ? null : age(s, p), no: (s.gone?.find(x => x.id === id)?.no || 0) + 1 }, ...(s.gone || []).filter(x => x.id !== id)]; }
/** What to say about it, in one line. */
export const farewell = g => ({ retired: `${g.n} has retired`, pay: `${g.n} left for a better paid job`, ceo: `The CEO let ${g.n} go`, owner: `${g.n} has left` })[g.why];
/** True for a job somebody has had before. */
export const had = (s, id) => !!s.gone?.some(x => x.id === id) || (s.people?.round?.[id] || 0) > 0;
/** Those who leave, and those who start next month. Works on the state it is given, before the managers are changed. */
export function change(s) {
  const p = s.people, notes = []; if (!p) return notes;
  for (const { id } of C.managers) {
    const now = p.list[id], h = p.heirs?.[id]; if (h && (!s.plan.managers[id] || p.picks[id] || !s.managers[id])) delete p.heirs[id];
    else if (h && h.start === undefined && s.month >= now.till - A.side) h.start = s.month;
    if (s.managers[id] && s.plan.managers[id] && !p.picks[id] && now?.till <= s.month) {
      left(s, id, 'retired'); notes.push(`${now.name} has retired${h ? `, and ${h.name} takes over as ${title(id)}` : `. Nobody has taken over as ${title(id)}`}`);
      if (h) { p.list[id] = aged({ ...h, n: C.hire.boss, h: hours(s), start: h.start ?? s.month, log: [], rest: {} }, s.month, h.age, hash(s.seed | 0, s.month, 7)); delete p.heirs[id]; p.round[id] = (p.round[id] || 0) + 1; continue; }
      s.plan.managers[id] = false;
    }
    if (now?.emp) employ(now);
    const next = !!s.plan.managers[id], had = !!s.managers[id];
    if (had && !next && !s.gone?.some(g => g.id === id && g.m === s.month)) left(s, id, s.auto?.m === s.month - 1 && s.auto.done.some(x => x.key === 'hire_' + id && x.to === false) ? 'ceo' : 'owner');
    if (had && (!next || p.picks[id])) { delete p.list[id]; delete p.rein[id]; if (id === 'ceo' && !next) { delete p.run; delete p.calm; } if (!next) p.round[id] = (p.round[id] || 0) + 1; }
    if (next && (!had || p.picks[id])) { const x = p.picks[id] || { ...candidates(s, id)[1], k: 1, w: 1, age: A.from[1][0] + hash(s.seed | 0, s.month, 11) % 9 }; // whoever is hired without a choice is in the middle of their working life
      p.list[id] = { ...x, ...(x.c ? {} : { n: C.hire.boss }), h: hours(s), start: s.month, log: [], rest: {} }; if (x.age !== undefined) aged(p.list[id], s.month, x.age, hash(s.seed | 0, s.month, 7)); p.round[id] = (p.round[id] || 0) + 1; }
  }
  p.picks = {}; return notes;
}
/** From contract to an ordinary job, when the month closes. */
const employ = p => { delete p.c; delete p.emp; p.n = C.hire.boss; };
/** The analyst starts and leaves by the same rules. */
export function report(s) { const notes = []; for (const k of ['analyst', 'mna', 'rd']) { if (s.plan[k] && s[k]?.till <= s.month) { left(s, k, 'retired'); notes.push(`${s[k].name}, your ${title(k)}, has retired. Somebody new starts now`); delete s[k]; } if (s[k]?.emp) employ(s[k]); if (!s.plan[k]) delete s[k]; else if (!s[k]) { const taken = [...Object.values(s.people?.list || {}), s.analyst, s.mna, s.rd].filter(Boolean).map(x => x.name), n = hash(s.seed | 0, s.month, { mna: 17, rd: 23 }[k] || 9) % NAMES.length; s[k] = { ...(s.plan[k] === 'temp' ? { c: 1 } : { n: C.hire.boss }), start: s.month, name: [...NAMES.slice(n), ...NAMES.slice(0, n)].find(x => !taken.includes(x)), h: hours(s), said: {} }; const g = s.gone?.find(x => x.id === k && x.m === s.month); if (g) g.next = s[k].name; } }
  ages(s); return notes; }
const title = id => (x => /^(CFO|CEO|FP&A|M&A)/.test(x) ? x : x.toLowerCase())({ analyst: C.analyst, mna: C.mna, rd: C.rd }[id]?.name || C.managers.find(x => x.id === id).name);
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
export function scold(s, id) { const p = get(s, id); if (!p) return; p.mad = (p.mad || 0) + 1; const was = kind(p.t); p.t = clamp(p.t - 0.18, -1, 1); turn(p, was, s.month, 'You raised your voice at the meeting'); }
function turn(p, was, m, why) { const now = kind(p.t); if (now !== was) p.turned = { m, from: was, to: now, why }; }
