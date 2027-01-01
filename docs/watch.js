// What the competitors' moves do to your profit. The marketing manager follows it, and the same sums can be done by hand from figures everybody has. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Life from './model.js';
import * as Rs from './research.js';
import * as M from './rivals.js';
import * as S from './strategy.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', about = n => (n >= 100000 ? r(n / 10000) * 10000 : r(n / 1000) * 1000), few = n => (n >= 100 ? r(n / 10) * 10 : r(n));
/** What a pair sold at home leaves after goods, making it and delivery, over the last months. */
export function left(s, l = s.history.slice(-3)) {
  const sold = l.reduce((a, h) => a + h.sold, 0); if (!sold) return null;
  return l.reduce((a, h) => a + h.pl.online + h.pl.wholesale + h.pl.material + h.pl.making + h.pl.shipping, 0) / sold;
}
/** Orders and money each competitor took over a number of closed months, a month on average, compared with an ordinary market. Orders you couldn't have delivered cost nothing. */
export function toll(s, l = s.history.slice(-3)) {
  const unit = left(s, l), list = l.filter(h => h.market?.parts); if (unit === null || !list.length) return null;
  const rows = s.rivals.list.map(v => {
    let orders = 0, lost = 0, copy = 0;
    for (const h of list) { const p = h.market.parts.find(x => x.id === v.id); if (!p) continue; const n = h.want * -p.effect / 100 / Math.max(0.4, h.market.factor), short = h.missed / Math.max(1, h.want); orders += n; lost += n * (n > 0 ? Math.max(0, 1 - short * 4) : 1); copy += h.want * (p.copy || 0) / 100 / Math.max(0.4, h.market.factor); }
    return { id: v.id, name: M.about(v).name, orders: orders / list.length, copy: copy / list.length, money: lost / list.length * unit };
  }).sort((a, b) => b.money - a.money);
  const sum = k => rows.reduce((a, x) => a + x[k], 0), rev = list.reduce((a, h) => a + h.pl.online + h.pl.wholesale, 0) / list.length;
  return { rows, unit, months: list.length, orders: sum('orders'), money: sum('money'), rev, profit: list.reduce((a, h) => a + h.pl.pretax, 0) / list.length };
}
/** The latest thing a competitor did that you can feel, within half a year. */
export const cause = (s, v) => Rs.moves(s, v).find(x => s.month - x.m <= 6 && ['copy', 'tag', 'percent', 'horn', 'pen', 'truck'].includes(x.icon) && !/^(Raised|Ended|Cut back|Stopped)/.test(x.text));
/** How many more pairs a lower price has to sell before it earns as much as today. The usual sum for a price war: what you give up divided by what is left. */
export const needed = (price, unit, cut) => (unit - price * cut > 0 ? price * cut / (unit - price * cut) : null);

/** The answers there are, and what the marketing manager thinks they give in an ordinary month: more orders at today's contribution, less what the answer costs. */
export function answers(s) {
  const unit = left(s), last = s.history[s.history.length - 1]; if (unit === null || !last) return [];
  const count = x => { const d = E.demand(x); return d.online + d.wholesale; }, now = count(s), out = [], add = (id, orders, cost, text) => out.push({ id, orders, cost, gain: orders * unit - cost, text });
  if (!s.model && !s.plan.model && Life.ripe(s)) { const cost = E.modelCost(s); add('model', (count({ ...s, fresh: s.fresh + Math.max(0, Life.gain(s)) }) - now) * 0.6, cost / 12, `A new model makes the copies look old. It costs ${kr(cost)} and is ready in ${C.model.months} months`); }
  if (s.place !== 'home' && s.strategy.service === 'self' && M.matched(s)) { const x = S.options(s, 'service').find(y => y.id === 'desk'); add('service', now * 0.06, x.cost, `Others answer their customers\u2019 questions and we don\u2019t. A service desk costs ${kr(x.cost)} a month`); }
  return out.sort((a, b) => b.gain - a.gain);
}
/** The marketing manager's view: who hurts, why, and what to do. Nothing when there is little to say. */
export function view(s) {
  if (!E.has(s, 'marketing') || s.history.length < 3) return null; const t = toll(s); if (!t) return null;
  // The manager only counts on those there are estimates of. How much all of them take together shows in the orders
  t.rows = t.rows.map(y => { const v = s.rivals.list.find(z => z.id === y.id); if (!v.closed && Rs.level(s, y.id) < 2) return { id: y.id, name: y.name, dark: true, orders: 0, copy: 0, money: 0 }; const k = v.closed ? 1 : Rs.off(s, v, 'toll'); return { ...y, orders: y.orders * k, copy: y.copy * k, money: y.money * k }; }).sort((a, b) => b.money - a.money);
  const dark = t.rows.filter(y => y.dark).length, x = t.rows.find(y => !y.dark), v = x && s.rivals.list.find(y => y.id === x.id), why = v && cause(s, v), before = s.history.length >= 6 ? toll(s, s.history.slice(-6, -3)) : null, copies = s.rivals.list.filter(y => y.copy && !y.closed);
  const best = answers(s).find(a => a.gain > t.rev * 0.01), rise = before ? t.money - before.money : 0;
  const big = t.money > Math.max(8000, t.rev * 0.03), full = last3(s, 'missed') > last3(s, 'want') * 0.12;
  const advice = full ? 'We can\u2019t deliver all orders anyway, so more capacity comes before an answer to them.' : !big ? 'I wouldn\u2019t change anything because of them.' : s.model || s.plan.model ? 'Our new model is on its way, and then their shoes look old. I would wait for it.'
    : best ? `${best.text}. I think it gives about ${kr(about(best.gain))} more a month than it costs.` : `A price war would cost us more. ${needText(s, t.unit)}`;
  return { ...t, dark, top: x, v, why, rise, big, copies, best: full || s.model || s.plan.model || !big ? null : best, advice };
}
const last3 = (s, k) => s.history.slice(-3).reduce((a, h) => a + h[k], 0);
const needText = (s, unit) => { const n = needed(s.plan.price, unit, 0.1); return n === null ? 'With 10% off we would lose money on every pair.' : `With 10% off we would have to sell ${r(n * 100)}% more pairs to earn the same.`; };
/** What the manager says on Home and in the meeting, or null. */
export function voice(s) {
  const x = view(s); if (!x?.big) return null;
  if (!x.top || x.top.money < x.money * 0.25) return x.dark && !Rs.budget(s) ? { id: 'dark', level: Math.min(1, 0.3 + x.money / Math.max(1, x.rev) * 2), answer: null, link: ['edit', 'rivalwatch'], title: 'We don\u2019t know who takes our customers',
    text: `About ${E.fmt(few(x.orders))} orders a month go to competitors, around ${kr(about(x.money))} we would have had left after costs. I can\u2019t see to whom. ${kr(C.research.watch[1])} a month for following them would show what they sell and who takes most from us.` } : null;
  const copy = x.v.copy && x.top.copy > 0, many = x.copies.length, lost = `About ${E.fmt(few(x.top.orders))} orders a month go to them, which is around ${kr(about(x.top.money))} we would have had left after costs.`;
  return { id: copy ? `copy-${x.v.id}-${x.v.copy.quality}` : `rival-${x.v.id}`, level: Math.min(1.2, 0.35 + x.money / Math.max(1, x.rev) * 2), answer: x.best?.id || null,
    title: copy ? `${x.top.name} sells a copy of our shoe` : `${x.top.name} takes more of our customers`,
    text: `${copy ? `It costs ${kr(x.v.copy.price)}, and ours ${kr(s.plan.price)}. ` : x.why ? `${x.why.text} in ${E.monthName(x.why.m)}. ` : ''}${lost}${many > 1 ? ` ${many} companies copy us now, and all competitors together cost us about ${kr(about(x.money))} a month.` : ''} ${x.advice}` };
}
