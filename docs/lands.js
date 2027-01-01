// Country managers. Every country abroad has somebody who runs it: the price, the ads and the shops there, within the company policy. They answer to the CEO, or to the owner when there is none.
// The person is kept with the country (mk.boss). mk.next starts when the month closes, mk.out means the one who is there leaves then, and mk.by is the month a country without anybody begins to suffer.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as P from './people.js';
import * as Pay from './pay.js';

const r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sum = (l, f) => l.reduce((a, x) => a + f(x), 0), kr = n => E.fmt(n) + '\u00a0kr';
export const key = id => 'land_' + id, of = k => (typeof k === 'string' && k.startsWith('land_') ? k.slice(5) : null);
export const title = id => `Country manager, ${Mk.info(id).name}`;
/** The rules for every country, set once. low: the lowest price against the one at home. ads: the most a country may spend, of its own sales. loss: months it may lose money. */
export const policy = s => ({ ...C.lands.policy, ...s.strategy?.policy });
export const here = mk => mk?.boss || null;
/** Three people who know the country, one of each style. The same three until somebody is hired. */
export function candidates(s, id) {
  const i = C.markets.findIndex(x => x.id === id), names = C.lands.names[id], n = s.people?.lands?.[id] || 0, l = P.candidates({ people: { seed: ((s.people?.seed ?? s.seed) ^ (i + 3) * 7919) | 0, round: { cfo: n } } }, 'cfo'), at = (n * 3 + Math.abs((s.people?.seed ?? s.seed) % 7)) % names.length;
  return l.map((x, j) => ({ ...x, name: names[(at + j) % names.length] }));
}
/** Who the CEO would choose: somebody with experience and years left. */
export const pick = (s, id) => { const l = candidates(s, id), k = P.kindOf(s, 'ceo'); return l.filter(y => y.k >= 1 && y.age < 60).sort((a, b) => (P.kind(b.t) === k) - (P.kind(a.t) === k))[0] || l[1]; };
export const wage = (s, id, p = Mk.get(s, id)?.boss) => (p ? Pay.wage(s, r(Mk.info(id).boss * p.w * P.hours(s) * (p.c ? C.hire.interim : 1))) : 0);
export const notice = (s, id) => { const p = Mk.get(s, id)?.boss; return p ? wage(s, id, p) * (p.c ? 0 : p.n ?? C.hire.boss) : 0; };
/** Countries where nobody is in charge and nobody is on the way. */
export const empty = s => Mk.list(s).filter(mk => (!mk.boss || mk.out) && !mk.next && s.plan.exit !== mk.id);
export function hire(s, id, p) { const mk = Mk.get(s, id); if (mk) { if (p) mk.next = { ...p }; else delete mk.next; } }
/** What a manager does for the orders: a good one wins some more, and with a CEO to lean on more still. Without anybody the country slowly slips away. */
export function lead(s, mk) {
  if (!mk.boss) return 1 - Math.min(C.lands.slip[1], Math.max(0, s.month - (mk.by ?? s.month)) * C.lands.slip[0]);
  return 1 + (mk.boss.k * ([0.8, 0.9][s.month - mk.boss.start] ?? 1) - 1) * 0.5 + (s.managers?.ceo ? C.lands.led : 0);
}
/** Whose help they have: they do the same job without it, only slower and more roughly. */
export const help = s => ({ marketing: E.has(s, 'marketing'), sales: E.has(s, 'sales'), cfo: E.has(s, 'cfo') });
/** The lowest price the policy allows there, and the most that may go to ads. */
export function floor(s, id) { const [lo, hi, step] = Mk.priceRange(s, id); return clamp(Math.ceil(s.plan.price * policy(s).low / 100 / Mk.rate(s, id) / step) * step, lo, hi); }
export function most(s, mk) { const l = Mk.past(s, mk.id).slice(-3), sales = l.length ? sum(l, y => y.rev) / l.length : 0, young = s.month - mk.since - mk.wait < 15; return Math.max(young ? Mk.firstAds(mk.id) * 2 : 0, r(sales * policy(s).ads / 100 / 5000) * 5000); }
/** The country has lost money for as long as the policy allows, and is still losing. One that earned more than that in the months before gets time to come back. */
export function over(s, mk) { const n = policy(s).loss, l = Mk.past(s, mk.id), a = l.slice(-n), lost = -sum(a, y => y.left), before = sum(l.slice(-2 * n, -n), y => y.left); return l.length >= n && lost > Math.max(0, before) && sum(a.slice(-3), y => y.left) < 0 ? { lost, months: n } : null; }

/** What each of them decides as a month begins. Everything is kept in their own record. */
export function act(s) {
  if (!s.history.length || s.over) return; const with_ = help(s);
  for (const mk of Mk.open(s)) {
    const p = mk.boss; if (!p || p.acted === s.month || s.plan.exit === mk.id) continue; p.acted = s.month;
    const x = Mk.info(mk.id), [lo, hi, step] = Mk.priceRange(s, mk.id), at = s.month - p.start, rough = k => !with_[k] && at % 3 !== 0, bold = P.kind(p.t) === 'bold' ? 1.3 : P.kind(p.t) === 'cautious' ? 0.7 : 1;
    const set = (k, to, why) => { const from = mk[k]; if (to === from || (p.rest?.[k] ?? 0) > s.month) return; mk[k] = to; p.made = (p.made || 0) + 1; p.log = [{ m: s.month, key: `${k}_${mk.id}`, from, to, why }, ...(p.log || [])].slice(0, 24); };
    const low = floor(s, mk.id), v = Mk.priceView(s, mk);
    if (mk.price < low) set('price', low, `The company policy is at least ${policy(s).low}% of the price at home.`);
    else if (v && !rough('sales')) { const to = clamp(r((mk.price + (v.to - mk.price) * bold) / step) * step, Math.max(lo, low), hi); if (v.act === 'raise' ? to > mk.price : to < mk.price) set('price', to, v.why); }
    const top = most(s, mk), a = Mk.adView(s, mk);
    if (mk.ads > top) set('ads', top, `The company policy is at most ${policy(s).ads}% of the sales.`);
    else if (a && !rough('marketing')) { const to = Math.min(top, r((a.from + (a.to - a.from) * bold) / 5000) * 5000); if (a.act === 'raise' ? to > mk.ads : to < mk.ads) set('ads', to, a.why); }
    const l = Mk.past(s, mk.id).slice(-3), n = sum(l, y => y.sold); if (l.length < 3 || n < 20) continue; const shop = Mk.inKr(s, mk) * C.wholesaleShare, left = shop * (1 - x.agent - x.duty) - sum(l, y => y.goods + y.sent) / n, last = l.at(-1);
    if (!mk.agent && left > shop * 0.12 && last.aware >= 25 && last.brand >= 40 && !l.some(y => y.missed > y.want * 0.1)) set('agent', true, `A pair to a shop would leave ${kr(r(left))} after the agent and the customs.`);
    else if (mk.agent && left < 0) set('agent', false, `We lose ${kr(r(-left))} on every pair to the shops.`);
  }
}
/** Notice pay to those who leave when this month closes, and to those whose country is left. */
export const parting = s => Mk.list(s).filter(mk => mk.boss && (mk.out || mk.next) && s.plan.exit !== mk.id).map(mk => ({ id: mk.id, n: mk.boss.name, paid: notice(s, mk.id) })).filter(x => x.paid);
/** Those who leave and those who start, as the new month begins. */
export function change(s) {
  const next = s.month;
  for (const mk of Mk.list(s)) {
    const p = mk.boss, n = mk.next; if (p?.emp) { delete p.c; delete p.emp; p.n = C.hire.boss; }
    const old = p && p.till <= next && !mk.out && !n;
    if (p && (mk.out || n || old)) {
      const heir = old && P.runs(s) ? pick(s, mk.id) : null; gone(s, mk, old ? 'retired' : 'owner', next, heir); delete mk.boss; mk.by = next + C.lands.calm; if (heir) start(s, mk, heir, next);
    }
    if (n) start(s, mk, n, next); delete mk.next; delete mk.out;
  }
}
function gone(s, mk, why, m, heir) { const p = mk.boss, id = key(mk.id); s.gone = [{ id, n: p.name, m, why, ...(heir ? { next: heir.name } : {}), from: p.start, t: p.t, mad: 0, made: p.made || 0, log: p.log || [], age: P.age(s, p), no: (s.gone?.find(x => x.id === id)?.no || 0) + 1 }, ...(s.gone || []).filter(x => x.id !== id)]; }
export function start(s, mk, p, m) { const l = (s.people.lands ??= {}); l[mk.id] = (l[mk.id] || 0) + 1; mk.boss = P.aged({ ...p, id: undefined, ...(p.c ? {} : { n: C.hire.boss }), start: m, log: [] }, m, p.age, Math.abs(s.seed ^ m * 131 ^ mk.id.charCodeAt(0) * 977)); delete mk.by; return mk.boss; }
/** Games from before 0.80: the countries that are open get half a year to find somebody, and are run as before until then. */
export function upgrade(s) { for (const mk of Mk.list(s)) if (!mk.boss && mk.by === undefined) mk.by = s.month + C.lands.grace; }
/** What the CEO tells about the countries, a quarter at a time. Null when there is nothing. */
export function quarter(s) { const l = Mk.open(s).map(mk => ({ id: mk.id, name: Mk.info(mk.id).name, left: sum(Mk.past(s, mk.id).slice(-3), y => y.left), n: Mk.past(s, mk.id).length })).filter(x => x.n); return l.length ? l : null; }
