// Buying a competitor: what its owners want for it, what comes with it, the goodwill it leaves in the balance sheet, and what the others do about it.
// Pure functions. Everything is worked out from closed months, as an outsider or a CFO would do it, so a deal can turn out worse than it looked.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Rs from './research.js';
import * as M from './rivals.js';
import * as Adv from './advice.js';
import * as K from './customers.js';
import * as Pay from './pay.js';
import { fixedCosts } from './insights.js';
import { copy } from './copy.js';

const r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), D = C.deals, kr = n => E.fmt(n) + '\u00a0kr', sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
export const find = (s, id) => s.rivals.list.find(v => v.id === id);
const TIER = { basic: 0, standard: 1, premium: 2 }, near = (s, v) => Math.abs(TIER[s.plan.quality] - TIER[v.quality]);
const year = v => v.hist.slice(-12), months = v => Math.max(1, year(v).length);
/** How much of the company you already own, in percent. */
export const held = (s, id) => s.shares?.[id]?.own || 0;
/** What the company is worth by itself: ten times its EBITDA over the last year, more or less by how it has grown, and its cash less its debts. Never less than what is left if everything is sold. */
export function value(v) {
  const n = months(v), ebit = sum(year(v), h => h.pre) * 12 / n + v.b.loan * 0.08, own = v.b.cash + v.b.inventory + v.b.equipment - v.b.loan, wear = r(v.lines * C.line.cost / C.line.life) * 12, ebitda = ebit + Math.min(wear, Math.max(0, v.b.equipment)), before = v.hist.slice(-24, -12), growth = before.length === 12 ? clamp(sum(year(v), h => h.rev) / Math.max(1, sum(before, h => h.rev)) - 1, -0.3, 0.4) : 0, times = D.years * (1 + D.growth * growth);
  return { ebit: r(ebit), ebitda: r(ebitda), growth, times, net: v.b.cash - v.b.loan, own, sales: r(sum(year(v), h => h.rev) * 12 / n), worth: r(Math.max(own, ebitda * times + v.b.cash - v.b.loan)) };
}
/** Something the seller hasn't told. A CFO finds it before the deal and gets the price down, otherwise it comes as a bill later. */
/** A CFO finds it, and so does whoever has looked into the company well enough. */
export const finds = (s, v) => E.has(s, 'cfo') || !!s.mna || Rs.level(s, v.id) > 2;
export const FLAWS = { returns: 'a faulty series that customers are sending back', tax: 'unpaid tax from earlier years', lease: 'shop leases that can\u2019t be ended early' };
export function flaw(s, v) { const f = s.rivals.flaws?.[v.id]; return f ? { id: f.id, text: FLAWS[f.id], cost: r(value(v).sales * f.share / 10000) * 10000 } : null; }
/** What the owners want. Those who do well want more, and those who have lost money for months are glad to sell. */
export function ask(s, v) {
  const x = value(v), wants = v.red > 3 ? D.sad : D.extra[M.about(v).like || v.id] ?? D.extra.other, extra = wants > 1 ? Math.max(1, Math.min(wants, D.tops / x.times)) : wants, f = finds(s, v) ? flaw(s, v) : null;
  const again = (1 + D.dearer * s.deals.length) * (1 + (v.hot || 0)) * (s.mna ? 1 - C.mna.deal : 1);
  return Math.max(D.least, r((Math.max(x.worth, 0) * extra * again - (f ? f.cost : 0)) / 50000) * 50000, Math.ceil(x.own / 50000) * 50000 - (f ? f.cost : 0));
}
/** What is left to pay for the whole of it. */
export const rest = (s, v) => r(ask(s, v) * (1 - held(s, v.id) / 100) / 10000) * 10000;
/** What it costs to put the two companies together, paid at once. */
export const joining = v => r(value(v).sales * D.joining / 10000) * 10000;
/** Share of sales over the last half year, with and without them. The competition authority stops the largest from buying more. */
export function together(s, v) {
  const l = s.history.filter(h => h.market).slice(-6), all = sum(l, h => h.market.all), own = sum(l, h => h.pl.online + h.pl.wholesale), ms = new Set(l.map(h => h.m)); if (!all) return null;
  return { you: own / all * 100, both: (own + sum(v.hist.filter(h => ms.has(h.m)), h => h.rev)) / all * 100 };
}
/** Why it can't be bought now, or null. */
export function stop(s, v) {
  if (v.closed) return 'closed'; if (s.place === 'home' || s.plan.place === 'home') return 'home';
  if (s.history.length < 6) return 'early'; if (s.plan.buy && s.plan.buy !== v.id) return 'other';
  const t = together(s, v); if (t && t.both > D.most) return 'large';
  return s.b.cash + s.plan.loan < rest(s, v) + joining(v) ? 'money' : null;
}
/** What the planned purchase costs in all when the month closes. */
export const planned = s => { const v = s.plan.buy && find(s, s.plan.buy); return v ? rest(s, v) + joining(v) : 0; };
export function clean(s) { const p = s.plan; if (!p.buy) return; const v = find(s, p.buy); if (!v || stop(s, v)) p.buy = null; }

/** What comes with them: how many customers and shops stay, the stock, the lines, the people and the debts. Stock of another kind than yours is sold off, and so are the lines if somebody else makes your shoes. */
export function gets(s, v) {
  const far = near(s, v), o = M.own(v), make = !E.buys({ place: s.plan.place }), keep = D.keep[far] * clamp(0.5 + v.sat / 120, 0.6, 1.2), units = far ? 0 : v.units, stock = far ? r(v.b.inventory * D.clearing) : v.b.inventory;
  const now = E.demand({ ...s, plan: { ...s.plan, promo: 'none' } }, true), each = Math.max(D.pairs, now.online / Math.max(0.3, s.scale || 1)), online = o.online * keep, use = (v.wants.length ? sum(v.wants, x => x) / v.wants.length : o.online + o.shops);
  return { far, make, keep, units, stock, sold: far ? stock : 0, lines: make ? v.lines : 0, gear: make ? v.b.equipment : r(v.b.equipment * D.clearing), people: make ? clamp(Math.ceil(Math.min(use, v.lines * C.line.capacity) / C.worker.output), 1, v.lines * C.line.seats) : 0,
    shops: r(v.shops * D.shops[far]), reps: Math.min(12 - Math.min(12, s.plan.reps), Math.ceil(v.shops * D.shops[far] / C.rep.retailers)), online: r(online), scale: r(online / each * 1000) / 1000, regular: r(online * 3), known: r(v.aware * 0.12 * (3 - far) / 3), cash: v.b.cash, loan: v.b.loan };
}
/** Everything about the deal in figures. goodwill is what is paid beyond what can be counted. */
export function terms(s, v) {
  const x = value(v), price = rest(s, v), had = s.shares?.[v.id]?.book || 0, g = gets(s, v), net = g.stock + g.gear + g.cash - g.loan; return { ...x, price, gets: g, assets: net, had, goodwill: Math.max(0, price + had - net), joining: joining(v), flaw: finds(s, v) ? flaw(s, v) : null };
}
/** Customers, shops and people move over. Used for the deal itself and to work out what it would give. */
function absorb(s, v, g) {
  s.scale = r(((s.scale || 1) + g.scale) * 1000) / 1000; s.retailers = r((s.retailers + g.shops) * 10) / 10; s.awareness = clamp(s.awareness + g.known, 5, 100);
  s.customers = { ...s.customers, ready: s.customers.ready + g.regular }; v.closed = 1; v.bought = s.month; v.sale = 0; v.model = 0;
}
/** The CFO's sums, on the careful side because the others answer and customers can leave later too: more pairs, less the new costs, for as many years as a company usually is paid for. */
export function advise(s, v) {
  if (!E.has(s, 'cfo') && !s.mna) return null; const u = Adv.normal(s); if (!u) return null;
  const t = terms(s, v), g = t.gets, a = { ...copy({ ...s, history: null, mail: null, reviews: null, budgets: null, markets: null }), history: s.history, markets: s.markets }, before = E.demand(s), all = d => d.online + d.wholesale; absorb(a, find(a, v.id), g); a.lines += g.lines; a.workers = a.plan.workers = s.plan.workers + g.people; a.reps = a.plan.reps = s.plan.reps + g.reps; a.awareness = s.awareness; a.retailers = Math.min(a.retailers, Math.max(s.retailers, E.retailerRoom(a.reps, E.has(s, 'sales'))));
  const more = u.want * Rs.off(s, v, 'deal') * Math.max(0, all(E.demand(a)) / Math.max(1, all(before)) - 1), room = x => E.buys(x) ? E.storage(x) : E.makes(x), b = { ...s, workers: s.plan.workers, lines: s.lines + s.plan.lines };
  const sold = Math.min(u.want + more, room(a)) - Math.min(u.want, room(b)), cost = x => sum(fixedCosts({ ...x, plan: { ...x.plan } }), y => y[1]), wear = g.lines * C.line.cost / C.line.life, fixed = r(cost(a) - cost({ ...s, workers: s.plan.workers, reps: s.plan.reps }) + wear), gives = r(sold * Math.max(0, u.left) * 0.7), gain = gives - fixed, worth = r(gain * 12 * D.ours + t.assets - t.joining - (t.flaw?.cost || 0)), rate = worth / Math.max(1, ask(s, v));
  const left = Adv.afford(s) + s.plan.loan - (Adv.booked(s) - planned(s)) - t.price - t.joining + g.cash + g.sold, back = gain > 0 ? Math.ceil(Math.max(0, t.price + t.joining - g.cash - g.sold + g.loan) / gain) : null;
  return { ...t, more: r(more), sold: r(sold), full: more > sold * 1.1 + 5, fixed, gives, gain, worth, rate, left, back, verdict: rate < 0.85 ? 'no' : left < 0 ? 'cash' : rate < 1.1 ? 'even' : 'yes' };
}

/** The deal, when the month closes. */
export function close(s, { cash, result, spend }, noise = true) {
  const v = find(s, s.plan.buy), t = terms(s, v), g = t.gets, hidden = flaw(s, v), name = M.about(v).name;
  cash('deals', g.cash + g.sold + (g.make ? 0 : g.gear) - t.price); s.b.loan += g.loan;
  if (g.units) { s.units += g.units; s.b.inventory += g.stock; }
  if (g.make && v.lines) { s.b.equipment += g.gear; let rest = g.gear; for (let i = 0; i < v.lines; i++) { const n = i === v.lines - 1 ? rest : r(g.gear / v.lines); rest -= n; s.lineAssets.push({ left: n, monthly: C.line.cost / C.line.life }); } s.newLines = (s.newLines || 0) + v.lines; s.plan.workers += g.people; }
  if (t.had) { s.b.shares -= t.had; delete s.shares[v.id]; }
  const paid = t.price + t.had - t.assets; s.b.goodwill += Math.max(0, paid); if (paid < 0) result('disposal', -paid); // less than what can be counted is a gain
  s.plan.reps += g.reps; if (t.joining) spend('other', 'running', t.joining); s.sat = clamp(s.sat - D.upset, 0, 100);
  absorb(s, v, g); v.moves = [{ m: s.month, icon: 'coins', text: `Was bought by ${s.name}` }, ...v.moves].slice(0, 12);
  s.deals.push({ id: v.id, m: s.month, price: t.price, joining: t.joining, sales: t.sales, ebit: t.ebit, goodwill: Math.max(0, paid), left: Math.max(0, paid), pairs: g.online, shops: g.shops, lines: g.lines, people: g.people, loan: g.loan, ...(hidden && !v.due && !v.ruled ? { flaw: { ...hidden, at: s.month + 2, known: finds(s, v), by: E.has(s, 'cfo') ? 'cfo' : s.mna ? 'mna' : 'you' } } : {}) });
  // The others don't sit still, and an empty place in the market draws somebody new
  const rest = s.rivals.list.filter(x => !x.closed); for (const x of rest) if (x.b.cash > 200000 && x.ads < 4) { x.ads++; x.moves = [{ m: s.month, icon: 'horn', text: `Spends more on marketing to win customers from ${name}` }, ...x.moves].slice(0, 12); }
  if (rest.some(M.canSale)) M.startSale(s);
  const pool = C.newcomers.filter(x => !find(s, x.id) && !(s.rivals.enter || []).some(y => y.id === x.id)); if (pool.length) (s.rivals.enter ||= []).push({ id: pool[0].id, at: s.month + 9 + (s.month * 7 + v.lines * 3) % 7 });
  return { note: `Bought ${name} for ${E.fmt(t.price)} kr`, taken: { inventory: g.units ? g.stock : 0 }, joined: { workers: g.make && v.lines ? g.people : 0, reps: g.reps } };
}
/** What the month brings after a deal: bills nobody told about, and somebody new in the market. */
export function month(s, { spend }) {
  const notes = [];
  for (const d of s.deals) if (d.flaw?.at === s.month) { spend('other', 'running', d.flaw.cost); notes.push(`${M.about(d).name} had ${d.flaw.text}. It cost ${E.fmt(d.flaw.cost)} kr${d.flaw.known ? d.flaw.by === 'you' ? ', as you had counted on' : `, as your ${d.flaw.by === 'mna' ? 'M&A manager' : 'CFO'} had counted on` : ''}`); }
  return notes;
}
export function newcomers(s) { const l = (s.rivals.enter || []).filter(x => x.at <= s.month); if (!l.length) return; s.rivals.enter = s.rivals.enter.filter(x => x.at > s.month); for (const x of l) M.enter(s, x.id); return l; }

/** Goodwill is tested twice a year: does the business earn enough to be worth what it stands for in the books? If not, the goodwill is written down. */
export function test(s, pl) {
  if (!s.b.goodwill || s.month % 6 !== 5 || !s.deals.some(d => d.left && s.month - d.m >= 6)) return null;
  const l = [...s.history.slice(-11), { pl }], ebit = sum(l, h => h.pl.ebit - (h.pl.odd || 0)) * 12 / l.length, worth = ebit * D.years, books = s.b.goodwill + s.b.equipment + s.b.inventory + s.b.receivables - s.b.payables, n = Math.min(s.b.goodwill, r((books - Math.max(0, worth)) / 10000) * 10000);
  if (n < 20000) return null; let left = n; for (const d of s.deals) { const x = Math.min(d.left, left); d.left -= x; left -= x; } return { n, worth: r(worth), books };
}
/** Where a purchase stands: what it cost and what is left of the goodwill. */
export const done = s => (s.deals || []).map(d => ({ ...d, name: M.about(d).name }));
/** The CFO brings it up when one of them is worth more than it costs and the money is there. */
export function idea(s, spare = Infinity) {
  if (!E.has(s, 'cfo') || s.plan.buy || s.month - (s.deals.at(-1)?.m ?? -99) < 9) return null;
  const l = s.rivals.list.filter(v => { const x = stop(s, v); return !x || x === 'money'; }).filter(v => rest(s, v) <= Math.max(spare, s.b.cash) * 1.1).map(v => ({ v, a: advise(s, v) })).filter(x => x.a?.verdict === 'yes').sort((a, b) => b.a.rate - a.a.rate)[0];
  if (!l) return null; const n = M.about(l.v).name;
  return { id: l.v.id, a: l.a, title: `${n} would be worth buying`, why: `The owners want ${kr(l.a.price)}. By my sums it is worth about ${kr(r(l.a.worth / 100000) * 100000)} to us, mostly through ${l.a.sold > l.a.more * 0.3 && l.a.full ? 'the pairs it can make' : 'its customers and shops'}. Not all of them will stay, and that is the risk.` };
}
