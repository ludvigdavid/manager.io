// Shares in the other companies, bought and sold in steps. How they are shown follows the size of the part, as in a real annual report:
// under 20% a holding at market value, 20 to 50% an associate that is booked with your part of its profit, over 50% a subsidiary that is added line by line in the group's reports.
// The company's own books hold one figure for all shares (s.b.shares). For associates and subsidiaries it moves with their profit, so your equity is the same in both kinds of report.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as De from './deals.js';
import * as M from './rivals.js';
import * as Adv from './advice.js';
import * as Rs from './research.js';

const r = Math.round, X = C.shares, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), k1 = n => r(n / 1000) * 1000;
const worth = v => v.b.cash + v.b.inventory + v.b.equipment - v.b.loan;
/** Prices are talked about in tens of thousands. */
export const round = n => r(n / 10000) * 10000;
export const held = (s, id) => De.held(s, id); // percent of the company that is owned
export const kindOf = p => (p > 50 ? 'sub' : p >= 20 ? 'assoc' : p > 0 ? 'hold' : null);
export const list = s => Object.entries(s.shares || {}).map(([id, x]) => ({ id, ...x, v: De.find(s, id), name: M.about({ id }).name, kind: kindOf(x.own) }));
/** What the whole company is priced at when small parts change hands. Less than for all of it at once, because a small part decides nothing. Never under a small part of its sales: the owners can't lose more than the shares, and it may recover. */
export const market = v => { const x = De.value(v); return Math.max(1000, x.sales * X.floor, x.worth * X.minor, Math.min(x.own, x.worth)) * (1 + (v.hot || 0)); };
/** What it takes to go from what you have to another part, in percent. The main owner has the shares that give control, and wants more for them. Selling a lot at once lowers the price. */
export function price(s, v, to) {
  const from = held(s, v.id); if (to === from) return 0;
  if (to < from) return -k1(market(v) * (from - to) / 100 * (1 - X.spread - X.push * (from - to) / 100));
  const free = clamp(50, from, to) - from, rest = to - from - free, up = 1 + X.push * (to - from) / 100;
  return k1(market(v) * free / 100 * (1 + X.spread) * up + De.ask(s, v) * rest / 100);
}
/** Why a change can't be made, or null. */
export function stop(s, v, to) {
  const from = held(s, v.id); if (v.closed) return 'closed'; if (to <= from) return null;
  if (s.place === 'home' || s.plan.place === 'home') return 'home'; if (s.history.length < 6) return 'early';
  if (to > 50) { const t = De.together(s, v); if (t && t.both > C.deals.most) return 'large'; }
  return s.b.cash + s.plan.loan - De.planned(s) < price(s, v, to) ? 'money' : null;
}
/** The largest part the money is enough for. */
export function afford(s, v) { let lo = held(s, v.id), hi = 100; while (hi - lo > 0) { const mid = Math.ceil((lo + hi) / 2); if (stop(s, v, mid)) hi = mid - 1; else lo = mid; } return lo; }
export function clean(s) {
  const p = s.plan, x = p.stake; if (!x) return; const v = De.find(s, x.id); x.to = v ? clamp(r(x.to), 0, 100) : 0;
  if (!v || p.buy === x.id || x.to === held(s, x.id) || stop(s, v, x.to)) delete p.stake;
}
/** What the planned change costs when the month closes, and what a sale brings in as a negative figure. */
export const planned = s => { const x = s.plan.stake, v = x && De.find(s, x.id); return v ? price(s, v, x.to) : 0; };

/** Last month's result of the companies you own a part of. Their reports take a month to arrive. */
export function earn(s, { cash, result }) {
  const notes = []; for (const [id, x] of Object.entries(s.shares || {})) {
    const v = De.find(s, id), name = M.about({ id }).name, l = v?.last, share = x.own / 100;
    if (!v || v.closed) { if (x.book) result('shares', -x.book); notes.push(`${name} has closed, and your ${x.own}% are worth nothing. ${E.fmt(x.book)} kr was written off`); s.b.shares -= x.book; delete s.shares[id]; continue; }
    if (l?.m !== s.month - 1) continue; const div = r(l.div * share), got = kindOf(x.own) === 'hold' ? r(market(v) * share) - x.book + div : r(l.net * share);
    if (div) { cash('shares', div); x.got = (x.got || 0) + div; notes.push(`${name} paid a dividend. Your part is ${E.fmt(div)} kr`); }
    let n = got; if (x.book + got - div < 0) n = div - x.book; // the part can't be worth less than nothing
    // Twice a year: is it still worth what it stands for in the books?
    const low = r(Math.max(0, kindOf(x.own) === 'sub' ? De.value(v).worth : market(v), worth(v)) * share); if (kindOf(x.own) !== 'hold' && s.month % 6 === 5 && x.book + n - div > low * 1.15) { const down = x.book + n - div - low; x.down = (x.down || 0) + down; n -= down; notes.push(`Your shares in ${name} were written down by ${E.fmt(down)} kr, because the company earns less than when you bought them`); }
    result('shares', n); x.book += n - div; s.b.shares += n - div; x.year = [...(x.year || []), n].slice(-12);
  } return notes;
}
/** The planned change, when the month closes. */
export function trade(s, { cash, result }) {
  const { id, to } = s.plan.stake, v = De.find(s, id), from = held(s, id), n = price(s, v, to), name = M.about({ id }).name, x = (s.shares ||= {})[id] ||= { own: 0, book: 0, paid: 0, got: 0, since: s.month }; let note;
  cash('deals', -n); if (to > from) { x.book += n; x.paid += n; s.b.shares += n; v.hot = Math.min(X.hot, (v.hot || 0) + X.notice * (to - from) / 100); note = `Bought ${to - from}% of ${name} for ${E.fmt(n)} kr`; }
  else { const part = r(x.book * (from - to) / from), gain = -n - part; x.book -= part; s.b.shares -= part; x.paid = r(x.paid * to / from); result('shares', gain); note = `Sold ${from - to}% of ${name} for ${E.fmt(-n)} kr, ${E.fmt(Math.abs(gain))} kr ${gain < 0 ? 'less' : 'more'} than it stood for in the books`; }
  x.own = to; if (!to) delete s.shares[id];
  // Whoever decides there: no more copies and no price answers against the owner. What nobody told comes up when the books are opened
  if (to > 50 && !v.ruled) { v.ruled = 1; const f = De.flaw(s, v); if (f && !x.flaw) { x.flaw = { ...f, at: s.month + 2, known: De.finds(s, v) }; v.due = { m: s.month + 2, n: f.cost }; } } else if (to <= 50) { delete v.ruled; delete v.pays; delete x.team; }
  return note;
}
/** What the subsidiaries looked like when the month closed, for the group's reports. */
export const snapshot = s => list(s).filter(x => x.kind === 'sub').map(x => { const l = x.v.last, now = l?.m === s.month - 1 && x.since < s.month ? l : null; return { id: x.id, own: x.own, book: x.book, b: { cash: x.v.b.cash, inventory: x.v.b.inventory, equipment: x.v.b.equipment, loan: x.v.b.loan }, ...(now ? { pl: { ...now.pl }, net: now.net, div: now.div } : {}) }; });

/* ---------- The group's reports ---------- */
const FROM = [['online', 'rev', 1], ['material', 'goods', -1], ['salesStaff', 'staff', -1], ['other', 'other', -1], ['depreciation', 'wear', -1], ['interest', 'interest', -1], ['tax', 'tax', -1]];
/** One month for the company and its subsidiaries together. What they own is added in full, and what belongs to the other owners is shown as theirs. */
function whole(h, was) {
  const pl = { ...h.pl, minority: 0 }, cf = { ...h.cf, minority: 0 }, b = { ...h.b, minority: 0 }, all = h.group || [];
  for (const x of all) {
    const y = x.pl, before = (was?.all || []).find(q => q.id === x.id); for (const k of ['cash', 'inventory', 'equipment', 'loan']) b[k] += x.b[k];
    const own = r((x.b.cash + x.b.inventory + x.b.equipment - x.b.loan) * x.own / 100); b.goodwill += x.book - own; b.shares -= x.book; b.minority += x.b.cash + x.b.inventory + x.b.equipment - x.b.loan - own;
    if (!y || !before) continue; for (const [to, k, sign] of FROM) pl[to] += sign * y[k]; const mine = r(x.net * before.own / 100), div = r(x.div * before.own / 100);
    pl.shares -= mine; pl.minority -= x.net - mine; cf.shares -= div; cf.minority -= x.div - div; cf.tax -= y.tax; cf.fromCustomers += y.rev; cf.toSuppliers -= y.goods + x.b.inventory - before.b.inventory; cf.staff -= y.staff; cf.running -= y.other; cf.interest -= y.interest;
    cf.loan += x.b.loan - before.b.loan; cf.equipment -= x.b.equipment - before.b.equipment + y.wear;
  }
  E.totals(pl); pl.mine = pl.net + pl.minority;
  const open = was ? { ...was.b } : { ...h.open, minority: 0 }; for (const x of all) if (!(was?.all || []).some(q => q.id === x.id)) for (const k of ['inventory', 'equipment', 'loan']) open[k] += x.b[k]; for (const x of was?.all || []) if (!all.some(q => q.id === x.id)) for (const k of ['inventory', 'equipment', 'loan']) open[k] -= x.b[k];
  const g = { ...h, pl, cf, b, open }, used = pl.pretax - pl.depreciation - pl.disposal - (pl.impairment || 0) - pl.shares + cf.tax - (b.inventory - open.inventory) + (h.taken?.inventory || 0) - (b.receivables - open.receivables) + (b.payables - open.payables) + ((b.bonusDebt || 0) - (open.bonusDebt || 0));
  cf.deals = b.cash - open.cash - used - cf.equipment - cf.loan - cf.dividend - cf.shares - cf.minority; // companies bought, less the cash that came with them
  return g;
}
export const grouped = history => { let was = null; return history.map(h => { const g = whole(h, was); was = { b: g.b, all: h.group || [] }; return g; }); };
export const hasGroup = s => s.history.some(h => h.group?.length);
/** What a part gives a year: your share of the profit of the last twelve months, and the same against what it would cost now. */
/** What the CFO thinks of buying up to this part: what it gives against what it costs, whether the last year was an ordinary one, and what is left for the bills. */
export function view(s, v, to) {
  const from = held(s, v.id); if (!E.has(s, 'cfo') || to <= from || !v.hist.length) return null; const cost = price(s, v, to), a = v.hist.slice(-12), b = v.hist.slice(-24, -12), year = l => l.reduce((t, h) => t + h.net, 0) * 12 / Math.max(1, l.length), off = Rs.off(s, v, 'profit'), now = year(a) * off, was = b.length === 12 ? year(b) * off : null;
  const back = now * (to - from) / 100 / Math.max(1, cost) * 100, usual = was === null ? back : (now + was) / 2 * (to - from) / 100 / Math.max(1, cost) * 100, left = Adv.afford(s) + s.plan.loan - (Adv.booked(s) - Math.max(0, planned(s))) - cost, loan = E.rate(s) * 100;
  return { back, usual, left, loan, verdict: left < 0 ? 'cash' : now <= 0 ? 'loss' : was !== null && now > was * 1.4 ? 'peak' : was !== null && now < was * 0.7 ? 'falling' : usual > loan ? 'pays' : 'thin' };
}
export function gives(s, v, to = held(s, v.id)) { const l = v.hist.slice(-12), net = l.reduce((a, h) => a + h.net, 0) * 12 / Math.max(1, l.length); return { net: r(net * to / 100), rate: De.value(v).worth > 0 ? net / market(v) * 100 : 0 }; }
