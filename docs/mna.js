// Companies that work together, and the M&A manager who looks for them: what one of the others would add, by what it is made of, what it is worth at most and whether it came true.
// The gains are real and work without the manager too, only more slowly and not as far. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as De from './deals.js';
import * as Sa from './shares.js';
import * as Rs from './research.js';
import * as M from './rivals.js';
import * as P from './people.js';
import * as Pay from './pay.js';
import * as Adv from './advice.js';
import { guess } from './coach.js';

const r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), kr = n => E.fmt(n) + '\u00a0kr', X = () => C.together, TIER = { basic: 0, standard: 1, premium: 2 }, mean = (l, f) => l.length ? l.reduce((a, x) => a + f(x), 0) / l.length : 0;
const near = (s, v) => X().near[Math.abs(TIER[s.plan.quality] - TIER[v.quality])], made = v => mean(v.hist.slice(-6), h => h.made);
/** How much of what they could gain that comes true: nothing at first, all of it after half a year, and less when nobody has it as their job. */
export const degree = (s, x) => (x?.team ? clamp((s.month - x.team.m) / X().months, 0, 1) * (s.mna ? 1 : X().alone) : 0);
const joined = s => Object.entries(s.shares || {}).filter(([, x]) => x.team && x.own > 50).map(([id, x]) => ({ id, x, v: De.find(s, id), k: degree(s, x) })).filter(y => y.v && !y.v.closed);
/** Pairs a month that the companies order together with you, as far as the shoes are made of the same. */
export const volume = s => joined(s).reduce((a, y) => a + made(y.v) * near(s, y.v) * y.k, 0);
/** Shops that take your shoes because they already buy from a company you control. */
export const shops = s => (s.place === 'home' ? 0 : joined(s).reduce((a, y) => a + y.v.shops * X().shops * near(s, y.v) * y.k, 0));
const cutOf = (s, v, k) => { const q = M.matter(v), n = made(v); return Math.max(0, E.bulkCut(s, q, n + E.volume(s) * near(s, v)) - E.bulkCut(s, q, n)) * k; }, office = (s, k) => r((C.overhead.rent + C.overhead.rivals) * Pay.prices(s) * X().office * k);
/** What the companies you control get out of it, set on them before their month is played. */
export function help(s) { for (const v of s.rivals.list) delete v.help; for (const y of joined(s)) y.v.help = { cut: r(cutOf(s, y.v, y.k) * 1000) / 1000, office: office(s, y.k) }; }
/** What it costs to start: systems, contracts and moving desks. */
export const cost = v => r(De.value(v).sales * X().cost / 10000) * 10000;
export function clean(s) { const id = s.plan.team; if (!id) return; const x = s.shares?.[id], v = De.find(s, id); if (!x || x.own <= 50 || x.team || !v || v.closed || s.plan.buy === id || (s.plan.stake?.id === id && s.plan.stake.to <= 50) || s.b.cash + s.plan.loan < cost(v)) delete s.plan.team; }
export function start(s, { spend }) { const id = s.plan.team, x = s.shares[id], v = De.find(s, id), n = cost(v); spend('other', 'running', n, 'Starting to work together'); x.team = { m: s.month, cost: n, ...(s.mna ? { said: gains(s, v).sum } : {}) }; return `Started to work together with ${M.about(v).name}, for ${E.fmt(n)} kr`; }

/** What working together gives a month when it is in full effect, part by part. mine: in your company, theirs: in the other one, of which you own a part. */
export function gains(s, v, k = 1) {
  const q = E.quality(s), had = E.volume(s) + (s.shares?.[v.id]?.team ? volume(s) - made(v) * near(s, v) * degree(s, s.shares[v.id]) : volume(s)), more = made(v) * near(s, v) * k, now = E.bulkCut(s, q, had), then = E.bulkCut(s, q, had + more), u = Adv.normal(s);
  const pairs = E.volume(s), mine = r(pairs * E.materialCost(s) / (1 - E.bulkCut(s, q, E.joint(s))) * (then - now)), cut = cutOf(s, v, k), theirs = r(made(v) * M.pairCost(v) * cut), desk = office(s, k);
  const each = u ? Math.max(0, r(s.plan.price * C.wholesaleShare) - E.materialCost(s)) : 0, sh = s.retailers > 0 || s.reps ? v.shops * X().shops * near(s, v) * k : 0, orders = s.retailers > 1 ? clamp(mean(s.history.slice(-6), h => h.wholesale) / s.retailers, 0, C.rep.orders) : C.rep.orders * 0.5, sold = r(sh * orders * each);
  const list = [['You buy more at once', mine, 'mine', `${now < 0.0005 ? 'Nothing' : E.dec(now * 100) + '%'} off now, ${E.dec(then * 100)}% together`], ['They buy more at once', theirs, 'theirs', `${E.dec(cut * 100)}% lower cost a pair`], ['One office for both', desk, 'theirs', 'Rent, bookkeeping and systems'], ['Their shops take your shoes', sold, 'mine', `About ${r(sh)} ${r(sh) === 1 ? 'shop' : 'shops'} more`]].filter(x => x[1] > 0);
  const sum = w => list.filter(x => x[2] === w).reduce((a, x) => a + x[1], 0); return { list, mine: sum('mine'), theirs: sum('theirs'), sum: sum('mine') + sum('theirs') };
}

/* ---------- The manager ---------- */
/** Too small a company has nothing to buy others with. */
export const ready = s => s.plan.place !== 'home' && s.history.length >= 6 && mean(s.history.slice(-12), h => h.pl.revenue) * 12 >= C.mna.sales;
/** How well they know what they are talking about: the company looked into, months in the job, and in the real world nobody is exact. */
const sight = (s, v) => Rs.off(s, v, 'mna') * guess(s, 'mna');
/** One company through their eyes: the options with what each is worth to you against what it costs, and the best of them. Null without a manager. */
export function view(s, v) {
  if (!s.mna || v.closed || !v.hist.length) return null; const own = De.held(s, v.id), l = v.hist.slice(-24), eye = sight(s, v), last = r(mean(v.hist.slice(-12), h => h.net) * 12 * eye), usual = ((a, b) => r(b < a ? (a + b) / 2 : a))(mean(l, h => h.net) * 12 * eye, last), g = gains(s, v), T = 1 - E.TAX, one = cost(v), need = C.mna.need;
  const list = []; for (const to of C.mna.steps) { if (to <= own) continue; const p = to - own, price = Sa.price(s, v, to), rule = to > 50, new_ = rule && own <= 50, syn = rule ? (new_ ? g.mine * 12 * T * eye : 0) + g.theirs * 12 * T * eye * (new_ ? to : p) / 100 : 0, worth = r(usual * p / 100 / need + syn * C.mna.years - (new_ ? one : 0)); list.push({ id: rule ? 'control' : to >= 20 ? 'assoc' : 'hold', to, price, worth, syn: r(syn), rate: price > 0 ? worth / price : 0, stop: Sa.stop(s, v, to) }); }
  { const a = De.advise(s, v); if (a) list.push({ id: 'join', to: 100, price: a.price + a.joining, worth: r(a.worth * C.mna.doubt + a.joining), span: De.span(a), syn: 0, rate: (a.worth * C.mna.doubt + a.joining) / Math.max(1, a.price + a.joining), stop: De.stop(s, v) }); }
  const most = Math.max(0, E.equity(s)) * C.mna.most, least = mean(s.history.slice(-12), h => h.pl.revenue) * 12 * C.mna.least, good = list.filter(x => x.rate >= C.mna.bar && x.price <= most && x.worth - x.price >= least && (!x.stop || x.stop === 'money')).sort((a, b) => (b.worth - b.price) - (a.worth - a.price)), best = good.find(x => !x.stop) || good[0] || null;
  const sell = own ? { price: -Sa.price(s, v, 0), worth: r(usual * own / 100 / need + (own > 50 ? (g.mine + g.theirs * own / 100) * 12 * T * eye : 0) * C.mna.years) } : null, go = best ? best.id : sell && s.month - s.shares[v.id].since >= 12 && sell.worth < sell.price * C.mna.sell ? 'sell' : own ? 'keep' : 'leave';
  const risks = []; if (last > usual * 1.3) risks.push('The last year was better than usual, and the price follows the last year.'); if (v.red > 2) risks.push('It has lost money for months.'); if (Rs.level(s, v.id) < 2) risks.push('We know little about it. More research makes my figures better.'); { const f = De.flaw(s, v); if (f) risks.push(`I found ${f.text}. It costs ${kr(f.cost)}, and I have taken it off the price for the whole company.`); } if (v.quality !== s.plan.quality) risks.push('Its shoes are another kind than ours, so less can be shared.'); if (v.brand < 30) risks.push('Few customers would miss its name.');
  const left = best ? Adv.afford(s) + s.plan.loan - (Adv.booked(s) - Math.max(0, Sa.planned(s))) - best.price : null;
  return { v, own, usual, gains: g, once: one, list, best, go, sell, risks, left, high: best ? best.worth : Math.max(0, ...list.map(x => x.worth)) };
}
export const all = s => (s.mna ? s.rivals.list.filter(v => !v.closed).map(v => view(s, v)).filter(Boolean).sort((a, b) => (b.best ? b.best.worth - b.best.price : -1) - (a.best ? a.best.worth - a.best.price : -1)) : []);
const DO = { hold: x => `buy ${x.best.to}%`, assoc: x => `buy ${x.best.to}%`, control: x => `take control with ${x.best.to}%`, join: () => 'buy all of it and join it with ours' };
export const word = x => ({ hold: 'Buy a part', assoc: 'Buy a part', control: 'Take control', join: 'Join with yours', sell: 'Sell', keep: 'Keep', leave: 'Leave it' })[x.go];
/** Their opinion in a few sentences. */
export function say(s, x) {
  const n = M.about(x.v).name, about = y => kr(r(y / 100000) * 100000);
  if (x.best) return `I would ${DO[x.go](x)}. It costs ${about(x.best.price)}, and I think it is worth ${x.best.span || about(x.best.worth)} to us${x.best.span ? ' over a few years, depending on how many customers stay' : ''}.${x.best.syn * C.mna.years > x.best.worth * 0.3 ? ' Much of that comes from what we can do together.' : ''}${x.left < 0 ? E.has(s, 'cfo') ? ' The CFO says no for now, because the bills need the money.' : ' But it would leave too little for the bills.' : ''}`;
  if (x.go === 'sell') return `I would sell our ${x.own}% of ${n}. We get ${about(x.sell.price)}, and I think they are worth ${about(x.sell.worth)} to us.`;
  if (x.go === 'keep') return `I would keep what we have, and not buy more at this price.`;
  const big = x.list.find(y => y.rate >= C.mna.bar && y.price > Math.max(0, E.equity(s)) * C.mna.most), even = x.list.some(y => y.rate >= 1);
  return `I would leave it. ${big ? 'The price is right, but the deal is too large for a company of our size.' : even ? 'It is hardly worth more than it costs, and much can go wrong.' : x.usual <= 0 ? 'It doesn\u2019t earn anything in a usual year.' : 'It costs more than it would give us.'}`;
}
/** What they write this month, or null: the first look, a company worth buying or selling, and how working together went. */
export function letter(s) {
  const m = s.mna; if (!m || s.over) return null; const said = (m.said ||= {}), links = id => [['Look at it', 'deal', id]];
  for (const y of joined(s)) { const t = y.x.team, n = s.month - t.m, name = M.about(y.v).name; if (![6, 12].includes(n) || said[`t${y.id}${n}`]) continue; said[`t${y.id}${n}`] = s.month; const g = gains(s, y.v), was = t.said; return { title: `${n === 6 ? 'Half a year' : 'A year'} together with ${name}`, text: [was ? `I counted on ${kr(r(was / 1000) * 1000)} a month. It gives ${kr(r(g.sum * y.k / 1000) * 1000)} now.` : `It gives about ${kr(r(g.sum * y.k / 1000) * 1000)} a month now.`, was && g.sum < was * 0.8 ? 'That is less than I said. The gain follows how many pairs we order, and there are fewer now.' : g.list.length ? `Most of it is this: ${g.list.sort((a, b) => b[1] - a[1])[0][0].toLowerCase()}.` : 'There is hardly anything left to share.'], links: links(y.id) }; }
  if (s.month - m.start < 1) return null; const l = all(s);
  const x = l.find(y => y.best && y.left >= 0 && s.month - (said[y.v.id] ?? -99) >= C.mna.rest && s.month - (said.any ?? -99) >= 3) || l.find(y => y.go === 'sell' && s.month - (said[y.v.id] ?? -99) >= C.mna.rest);
  if (x) { said[x.v.id] = said.any = s.month; const n = M.about(x.v).name; return { title: x.go === 'sell' ? `I would sell our part of ${n}` : `${n} is worth ${{ join: 'buying', control: 'controlling' }[x.go] || 'a part'}`, text: [say(s, x), ...x.risks.slice(0, 2)], links: links(x.v.id) }; }
  if (!said.first) { said.first = s.month; return { title: 'I have looked at the other companies', text: [l.length ? `None of the ${l.length} is worth its price to us right now.` : 'There is nobody to buy now.', 'I write when that changes. You can see how I compare them at any time.'], links: [['See the comparison', 'companies', '']] }; }
  return null;
}
