// What a manager says about an offer. Each one only speaks about what they know, and only from the terms and closed months: nothing looks ahead. Pure functions.
import * as Lab from './lab.js';
import * as Cam from './campaigns.js';
import { single, steady } from './stores.js';
import * as Rs from './research.js';
import { guess } from './coach.js';
import * as P from './people.js';
import * as Pay from './pay.js';
import * as St from './staff.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as De from './deals.js';
import * as Sa from './shares.js';
import * as After from './after.js';
import * as Ads from './ads.js';
import * as Eco from './economics.js';
import { fixedCosts } from './insights.js';
import * as S from './strategy.js';
import * as Y from './economy.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pairs = n => `${E.fmt(n)} pairs`, mean = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length;
export const ABOUT = { bulk: 'production', surplus: 'production', prepay: 'production', machine: 'production', fair: 'sales', factoring: 'cfo' };
/** Money that has to be there for a month: bills for fixed costs, without the wear. */
const bills = s => fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0);
/** Shoes from a supplier who is paid when they are ordered. */
const goods = (s, n) => E.buys(s) && !E.supplier(s).credit ? r(n * E.materialCost(s)) : E.filler(s) && !E.filler(s).credit ? r(E.split(s, Math.min(n, E.capacity(s)))[1] * E.fillPrice(s)) : 0;
/** The account at the end of the month if the sales are as usual, the bills are paid and so is this. */
const after = (s, u, pay = 0) => r(s.b.cash + u.income - E.due(s) - goods(s, u.now) - bills(s) - pay);
/** Ordinary orders and what a pair contributes, from the last three closed months. */
function usual(s) {
  const l = s.history.slice(-3); if (!l.length) return null;
  // Each month is compared with its usual season. want is an average month, and now is this one
  const shops = h => h.sold ? h.wholesale / h.sold : 0, want = mean(l, h => (Mk.all(h).want - single(h)) / Y.seasonOf(h.m, shops(h))) + steady(s), at = Y.seasonOf(s.month, shops(l[l.length - 1]));
  const c = Eco.costs(s); return { income: mean(l, h => h.cf.fromCustomers / Y.season(h.m)) * Y.season(s.month), want, now: want * at, missed: mean(l, h => Mk.all(h).missed), left: c.unit ?? s.plan.price - E.materialCost(s) };
}

/** Ordinary orders as the manager sees them. In the real world they misjudge a little. */
const believes = (s, id) => { const u = usual(s), g = guess(s, id); return u && g !== 1 ? { ...u, want: u.want * g, now: u.now * g } : u; };
/** The one answer to "can we pay for it": what is left at the end of the month with the usual sales, after the bills, the price and three months of the new costs. Used by everyone who asks. */
export const afford = (s, once = 0, month = 0) => { const u = usual(s); return u ? after(s, u, once + 3 * month) : r(s.b.cash - E.due(s) - goods(s, s.plan.make) - bills(s) - once - 3 * month); };
/** How orders have moved over half a year, season left out: the part of it a manager counts on for the coming year. */
function trend(s) {
  const l = s.history.slice(-3), b = s.history.slice(-9, -6); if (b.length < 3) return 0;
  const f = x => mean(x, h => (h.want - single(h)) / Y.seasonOf(h.m, h.sold ? h.wholesale / h.sold : 0)); return f(b) > 20 ? Math.max(0, Math.min(0.3, f(l) / f(b) - 1)) * (0.6 + 0.3 * P.style(s, 'production')) : 0;
}
/** Would it pay to make the shoes ourselves? As many lines as the orders need and the money allows, against staying with the supplier in the premises we have. */
function own(s, u, want, cap) {
  const here = Math.min(want, E.flow(s)), now = here * u.left - E.placeOf(s).rent - E.officeCost(s), saved = E.materialCost(s) - E.materialCost({ ...s, place: 'factory' }), one = E.output(s), list = [];
  for (let l = 1; l <= Math.min(C.hall.lines, Math.max(3, Math.ceil(want / C.line.capacity))); l++) {
    const q = Math.min(want, l * C.line.capacity, l * C.line.seats * one), n = Math.min(l * C.line.seats, Math.max(1, Math.ceil(q * 1.05 / one))), t = { ...s, place: 'factory', lines: l, workers: n }, month = r(n * Pay.worker(s) + l * (E.lineRent(s) + E.lineWear(s)) + E.placeOf(t).rent + E.officeCost(t) - E.placeOf(s).rent - E.officeCost(s)), gain = r(q * (u.left + saved) - month - here * u.left);
    list.push({ lines: l, staff: n, month, gain, once: l * E.lineCost(s), saved, add: q - here, gives: gain + month, name: `our own production with ${l > 1 ? `${l} lines` : 'one line'} and ${n > 1 ? `${n} people` : 'one person'}`, key: 'place', to: 'factory' });
  }
  const pick = l => l.reduce((best, x) => !best || x.gain > best.gain * 1.1 && x.gain > 0 ? x : best, null), can = list.filter(x => x.gain > 0 && x.once + 3 * x.month <= cap);
  return can.length ? pick(can) : pick(list);
}

/** Ordinary orders in an average month, and what a pair contributes. */
export const normal = s => usual(s);

// The sales team fills its room anyway, about 28% of what is left each month. A fair is worth the months in between
const SOON = 3.5;
const JUDGE = {
  bulk(s, o, u) {
    const cost = E.materialCost(s), most = E.within(s), give = Math.min(o.units, most), lost = Math.max(0, Math.min(u.now, most) - (most - give)), extra = o.extra || 0, wait = o.wait || 2;
    const own = give * (o.price - cost) - extra, gone = lost * Math.max(0, u.left), gain = own - gone, cash = after(s, u, give * cost + extra), tight = gain > 0 && cash < 0, need = Math.ceil(Math.min(most, give + u.now) - s.units);
    return { yes: gain > 0 && !tight, gain,
      why: o.price <= cost ? `They pay ${kr(o.price)} for a pair that costs ${kr(cost)}. Every pair is sold at a loss.`
        : own <= 0 ? `The pairs contribute ${kr(give * (o.price - cost))}, but the extra cost is ${kr(extra)}.`
        : gain <= 0 ? `The order contributes ${kr(own)}, but ${pairs(r(lost))} for ordinary customers would be missing. They would have contributed ${kr(gone)}.`
        : tight ? `It would contribute ${kr(gain)}, but they pay after ${wait * 30} days. You don\u2019t have the cash to wait that long.`
        : `It contributes ${kr(gain)} more than you would earn without it${lost >= 1 ? ', also after the ordinary sales you lose' : ''}.${give < o.units ? ` You can only deliver ${E.fmt(give)} of the ${E.fmt(o.units)}, which hurts your reputation.` : ''}`,
      todo: gain > 0 && !tight && need > s.plan.make ? `${E.buys(s) ? 'Order' : 'Make'} about ${pairs(need)} this month, so there is enough for everyone.` : '',
      figures: [['They pay per pair', kr(o.price)], [E.buys(s) ? 'A pair costs' : 'Material in a pair', kr(cost)], ['You can deliver', `${E.fmt(give)} of ${E.fmt(o.units)}`], ...(extra ? [['Extra cost', kr(extra)]] : []), ['Contribution from the order', kr(own)], ['Ordinary sales lost', pairs(r(lost))], ['Lost contribution', kr(gone)], ['Gain or loss', kr(gain), true], ['Cash after the bills, with usual sales', kr(cash)]] };
  },
  surplus(s, o, u) {
    const cost = E.materialCost(s), save = o.units * (cost - o.price), months = u.want ? (s.units + o.units) / u.want : 99, cash = after(s, u, o.units * o.price);
    return { yes: save > 0 && months <= 3 && cash > 0, gain: save,
      why: save <= 0 ? `It is no bargain. They ask ${kr(o.price)} for a pair, and your ordinary price is ${kr(cost)}.` : months > 3 ? `You would save ${kr(save)}, but with your usual orders the stock would last ${u.want ? `${months.toFixed(1)} months` : 'far too long'}. The money and the space are worth more than that.`
        : cash <= 0 ? `The price is good, but you pay on delivery and the account can\u2019t take it.` : `You save ${kr(save)}, and with your usual orders the pairs are sold in ${months.toFixed(1)} months.`,
      todo: save > 0 && months <= 3 && cash > 0 ? 'Order fewer of the ordinary pairs this month, since these fill a part of the storage.' : '',
      figures: [['They ask per pair', kr(o.price)], ['Your ordinary price', kr(cost)], ['Saving or extra cost', kr(save), true], ['In stock with these', pairs(s.units + o.units)], ['Usual orders a month', pairs(r(u.want))], ['The stock would last', u.want ? `${months.toFixed(1)} months` : '\u2013'], ['Cash after the bills, with usual sales', kr(cash)]] };
  },
  prepay(s, o, u) {
    const cost = E.materialCost(s), min = o.min || 0, can = E.capacity(s), over = Math.max(0, min - can) * cost * (1 - o.cut), buy = Math.max(min, u.want), save = r((buy + u.want * (o.months - 1)) * cost * o.cut), gain = save - over;
    const months = u.want ? (s.units + min) / u.want : 99, cash = after(s, u, buy * cost * (1 - o.cut)), much = min > 0 && months > 2.5;
    return { yes: gain > 0 && !much && !over && cash > 0, gain,
      why: over > 0 ? `There is room for ${pairs(can)}, and you would pay for ${E.fmt(min)}. That is money for nothing.` : gain <= 0 ? 'The discount gives nothing at your usual orders.' : much ? `The discount is worth ${kr(save)}, but you have to take ${pairs(min)}. With your usual orders the stock would last ${u.want ? `${months.toFixed(1)} months` : 'far too long'}.`
        : cash <= 0 ? `The discount is worth ${kr(save)}, but paying on delivery takes the cash you need for the bills.` : `At your usual orders it saves about ${kr(gain)} over ${o.months} months, and there is cash enough to pay on delivery.`, todo: '',
      figures: [['Discount per pair', kr(cost * o.cut)], ['Usual orders a month', pairs(r(u.want))], [`Saving over ${o.months} months`, kr(save)], ...(min ? [['You have to take', pairs(min)], ['Room for', pairs(can)], ['Paid for without room', kr(over)]] : []), ['Gain or loss', kr(gain), true], ['Cash after the bills, with usual sales', kr(cash)]] };
  },
  machine(s, o, u) {
    const room = s.lines * C.line.capacity, extra = Math.min(C.line.capacity, Math.max(0, u.want - room)), staff = Math.max(0, Math.ceil((room + extra) / E.output(s)) - s.workers), wear = o.cost / C.line.life, run = E.lineRent(s) + (extra ? staff * Pay.worker(s) : 0) + wear, gain = extra * Math.max(0, u.left) - run, cash = after(s, u, o.cost), back = gain + wear > 0 ? o.cost / (gain + wear) : null;
    return { yes: gain > 0 && back <= 24 && cash > 0, gain,
      why: !extra ? `Your lines have room for ${pairs(room)} a month, and ${E.fmt(u.want)} are ordered. Another line would only add costs.` : gain <= 0 ? `It would let you sell ${pairs(r(extra))} more a month, but they contribute less than the ${kr(run)} the line and its staff cost.`
        : back > 24 ? `It would earn its cost back, but only after ${Math.ceil(back)} months.` : cash <= 0 ? `The line would pay off in ${Math.ceil(back)} months, but the account can\u2019t take the price now.` : `You miss orders because the lines are full. With the extra pairs the price is earned back in about ${Math.ceil(back)} months.`,
      todo: gain > 0 && back <= 24 && cash > 0 && staff ? `It needs ${staff} more ${staff > 1 ? 'people' : 'person'} in production.` : '',
      figures: [['Usual orders a month', pairs(r(u.want))], ['The lines have room for', pairs(room)], ['More pairs you could sell', pairs(r(extra))], ['Contribution per pair', kr(u.left)], ['Rent, staff and wear a month', kr(run)], ['Gain or loss a month', kr(gain), true], ['Cash after the bills, with usual sales', kr(cash)]] };
  },
  fair(s, o, u) {
    const l = s.history.slice(-3), room = Math.max(0, E.shopRoom(s) - s.retailers), won = Math.min(o.retailers, room), sold = mean(l, h => h.wholesale), price = r(s.plan.price * C.wholesaleShare), each = s.retailers >= 1 ? sold / s.retailers * (price - E.materialCost(s)) : 0, month = won * each, gain = month * SOON - o.cost, short = u.missed > u.want * 0.1, cash = after(s, u, o.cost);
    return { yes: gain > 0 && !short && cash > 0, gain,
      why: won < 1 ? 'The sales team can\u2019t look after more shops. New ones would soon leave again.' : each <= 0 ? 'The shops you have don\u2019t contribute anything now, so more of them won\u2019t pay for the stand.' : short ? `You already miss ${pairs(r(u.missed))} a month. More shops would only mean more orders you can\u2019t deliver.`
        : gain <= 0 ? `The team would win these shops by itself within a few months. Having them earlier contributes about ${kr(month * SOON)}, less than the stand costs.` : cash <= 0 ? 'The shops would pay for the stand, but the account can\u2019t take it now.' : `You get the shops a few months earlier than the team would win them. With what a shop usually buys, that contributes about ${kr(month * SOON)}, more than the stand costs.`, todo: '',
      figures: [['New shops, usually', E.fmt(o.retailers)], ['The team has room for', E.fmt(room)], ['A shop contributes a month', kr(each)], ['The stand costs', kr(o.cost)], ['Earlier sales contribute', kr(month * SOON)], ['Gain or loss', kr(gain), true], ['Orders missed a month', pairs(r(u.missed))]] };
  },
  factoring(s, o, u) {
    const l = s.due.reduce((a, x) => a + x.amount, 0), wait = l ? Math.max(1, s.due.reduce((a, x) => a + x.in * x.amount, 0) / l) : 1, year = o.fee / (o.amount - o.fee) * 12 / wait, cash = after(s, u), loan = E.loanLimit(s) - s.b.loan, over = cash < 0 && -cash > loan + E.overdraft(s) * 0.5;
    return { yes: over, gain: -o.fee, why: cash >= 0 ? `You can pay the bills without it. The fee of ${kr(o.fee)} would be money for nothing.` : over ? 'It is expensive, but without it you may not be able to pay the bills, and neither the bank nor the overdraft is enough.' : `You are short of cash, but ${loan >= -cash ? 'the bank still lends to you' : 'the overdraft covers it'}, and that costs far less.`, todo: !over && cash < 0 && loan >= -cash ? `A loan of about ${kr(Math.ceil(-cash / 10000) * 10000)} is enough.` : '',
      figures: [['The fee', kr(o.fee)], ['As a yearly rate', r(year * 100) + '%', true], ['Your bank loan costs', (E.rate(s) * 100).toFixed(1) + '%'], ['Overdraft', E.OVERDRAFT_RATE * 100 + '%'], ['Cash after the bills, with usual sales', kr(cash)], ['The bank still lends', kr(loan)]] };
  },
};
/** The sums behind an offer, whoever does them, and the cash that would be left. */
export function sums(s, who) { const o = s.offer, u = JUDGE[o?.id] && (believes(s, who) || usual(s)); if (!u) return null; const x = JUDGE[o.id]({ ...s, accepted: false }, o, u); return { ...x, cash: after(s, u, o.cost || (o.id === 'surplus' ? o.price * o.units : o.id === 'prepay' ? Math.max(o.min || 0, u.want) * E.materialCost(s) : 0)) }; }
/** How a person misjudges this month: between -1 and 1, mostly little, and always the same for the same month. */
export const luck = (s, who) => { let n = Math.imul((s.seed ^ s.month * 7919 ^ who.length * 104729) | 0, 0x9E3779B1); const one = () => { n = Math.imul(n ^ (n >>> 15), 0x85EBCA6B); n ^= n >>> 13; return (n >>> 0) / 4294967296; }; return (one() + one() + one()) / 1.5 - 1; };
/** The advice on the offer that is open now, or null when the manager who knows about it isn't employed. */
export function advise(s) {
  const o = s.offer, who = o && ABOUT[o.id]; if (!who || !E.has(s, who)) return null;
  const u = believes(s, who); if (!u) return null;
  return { who, name: E.role(s, who).name, ...JUDGE[o.id]({ ...s, accepted: false }, o, u) };
}

/** Is there room for the orders, and what is the next step? From the last three closed months, moved to an ordinary one, against the room there will be with what is already on order.
    kind: grow, costly (it doesn't pay yet), season, near (nobody turned away yet), top (there is no larger step) or few (there was room, but too few pairs were ordered).
    The step is as large as the shortage calls for and the money allows. limit is what the owner lets them decide about. who says it: the one in production, or else the one who feels it most. */
const LOST = 0.2; // some of those who are turned away never come back, so a missed order costs more than one pair
const SPEAKS = ['production', 'ceo', 'sales', 'marketing', 'cfo'];
const paid = (cash, loan) => cash > 0 ? `The money is there. With usual sales about ${kr(cash)} is left in the account after the bills, this and three months of the new costs.` : loan >= -cash ? `There isn\u2019t enough in the account for this and three months of the new costs. It takes a loan of about ${kr(Math.ceil(-cash / 10000) * 10000)}, and the bank would lend it.` : `We can\u2019t pay for it now. About ${kr(-cash)} is missing, and the bank won\u2019t lend that much.`;
/** What the plan already spends on more room this month. */
/** Would it pay to let the supplier send what the stock can't cover, or to stop sending everything that way? What a pair leaves is counted both ways. */
export function direct(s) {
  const u = usual(s), h = s.history[s.history.length - 1]; if (!u || s.history.length < 3 || !E.buys(s) || s.plan.place !== s.place) return null;
  const how = E.drop(s), each = E.shelfPrice(s) - E.dropPrice(s) - E.dropSend(s), web = h.want ? 1 - h.wholesale / h.want : 1;
  if (how === 'none') { const n = r(u.missed * web * C.drop.stay.rest), gain = r(n * each); return n > Math.max(10, u.want * 0.08) && gain > 5000 ? { to: 'rest', n, each, gain } : null; }
  if (how !== 'all' || s.place === 'home') return null;
  const stock = E.shelfPrice(s) - E.materialCost(s) - 65, all = Math.min(E.flow(s), u.want / C.drop.stay.all), gain = r(all * stock - u.want * each); return gain > u.want * 20 ? { to: 'rest', n: r(all), each, stock, gain, back: true } : null;
}
/** Which supplier would leave the most in an ordinary month, counted on price, room and smallest order? Better workmanship is the owner's choice, since nobody can put a figure on it. */
export function source(s) { const x = sourceFor(s); return x && After.failed(s, 'supplier', x.x.id) ? null : x; }
function sourceFor(s) {
  const u = believes(s, 'production'), last = s.history[s.history.length - 1], mine = E.supplier(s); if (!u || s.history.length < 3 || !E.buys(s) || s.plan.place !== s.place || s.model || s.plan.supplier !== mine.id) return null;
  const q = E.quality({ ...s, plan: { ...s.plan, supplier: C.suppliers[0].id } }), now = E.materialCost(s), bold = P.style(s, 'production');
  const at = x => { const t = { ...s, plan: { ...s.plan, supplier: x.id } }, cost = E.pairPrice(t, q), most = E.flow(t), sells = Math.min(u.want, most * (x.lead ? 0.85 : 1)); return { x, cost, most, sells, fits: !x.min || u.want >= x.min * 1.05 && most >= x.min }; };
  const here = at(mine), left = u.left + now - here.cost, list = C.suppliers.filter(x => x !== mine && !x.target && !mine.target).map(x => {
    const y = at(x), saves = y.sells * (here.cost - y.cost), lost = (here.sells - y.sells) * Math.max(0, left) * (1 + LOST), gain = r(saves - lost);
    // The first pairs from far away come a month late, and are paid for at once
    const gap = x.lead && !mine.lead ? r(Math.max(0, u.now - s.units) * Math.max(0, left)) : 0, pay = !x.credit && mine.credit ? r(u.now * y.cost) : 0;
    return { ...y, saves: r(saves), lost: r(lost), gain, gap, pay };
  }).filter(y => y.fits && y.gain > u.want * here.cost * (0.05 - 0.02 * bold) && y.gap < y.gain * (6 + 3 * bold)), best = list.reduce((a, y) => !a || y.gain > a.gain ? y : a, null);
  if (!best) return null;
  return { ...best, from: mine, was: here, want: r(u.want), can: !best.pay || afford(s, best.pay) > bills(s), last };
}
/** Pairs from a supplier for what the own lines can't make, when more is ordered than they manage and a bought pair still leaves something. */
export function cover(s) {
  const h = s.history[s.history.length - 1]; if (!h || E.buys(s) || s.plan.place !== 'factory' || E.filler(s) || s.model === 1) return null;
  const now = Math.max(0, E.expected(s) - s.units - E.makes(s)), next = Math.max(0, E.expected(s, s.month + 1) - E.makes(s)), got = Mk.all(h), id = C.suppliers[0].id, g = E.gains(s, id), n = Math.min(Math.max(now, next), E.worthwhile(s, id));
  return n > Math.max(10, h.want * 0.05) && (now > 0 || got.missed > got.want * 0.03 || next > now) ? { to: id, n: r(n), g } : null;
}
export const booked = s => E.linesCost(s, s.plan.lines) + (s.plan.place !== s.place ? C.move[s.plan.place] || 0 : 0) + De.planned(s) + Math.max(0, Sa.planned(s)) + Rs.ordered(s) + Cam.planned(s) + Lab.booked(s);
const heads = n => n > 1 ? `${n} people` : 'one person', step3 = x => x.once + 3 * x.month;
/** What premises, lines and people cost a month together. */
const running = t => t.workers * Pay.worker(t) + (E.buys(t) ? 0 : t.lines * (E.lineRent(t) + E.lineWear(t))) + E.placeOf(t).rent + E.officeCost(t);
/** Every larger step from t: people for the lines there are, more lines with people, or a larger warehouse. */
function steps(s, t, goal, most) {
  const now = running(t);
  if (E.buys(t)) { const to = t.place === 'home' ? 'store' : 'depot', x = { ...t, place: to }, add = E.flow(x) - most; return add > 0 ? [{ key: 'place', to, name: to === 'store' ? 'a small warehouse' : 'a larger warehouse', add, once: C.move[to], month: r(running(x) - now) }] : []; }
  const out = [], one = E.output(s);
  for (let l = t.lines; l <= Math.min(E.MOST_LINES, s.lines + 10); l++) {
    const room = Math.min(l * C.line.capacity, l * C.line.seats * one), w = Math.max(t.workers, Math.min(l * C.line.seats, Math.ceil(Math.min(Math.max(goal, most + 1), room) / one))), add = Math.min(room, w * one) - most; if (add <= 0) continue;
    const n = w - t.workers, m = l - t.lines, hall = E.halls(l) - E.halls(t.lines), x = { ...t, lines: l, workers: w };
    out.push({ key: m ? 'lines' : 'workers', to: m ? l : w, ...(m ? { staff: w } : {}), lines: m, people: n, hall, add, once: E.linesCost(t, m), month: r(running(x) - now),
      name: m ? `${m > 1 ? `${m} more production lines` : 'another production line'}${n ? ` and ${heads(n)} to run ${m > 1 ? 'them' : 'it'}` : ''}${hall ? ', in a new factory building' : ''}` : n > 1 ? `${n} more people in production` : 'one more person in production' });
    if (room >= goal * 1.02 && m) break;
  }
  return out;
}
export function growth(s, limit = Infinity) {
  const h = s.history[s.history.length - 1], p = s.plan; if (!h || s.over || E.drop(s) === 'all' || s.place === 'home' && p.place === 'home' && !E.has(s, 'production')) return null;
  const who = SPEAKS.find(id => E.has(s, id)); if (!who) return null;
  const lead = who === 'production', bold = P.style(s, 'production'), u = believes(s, who), l = s.history.slice(-3), got = Mk.all(h);
  // Large orders count when they have come more than once
  const big = s.history.slice(-12).filter(x => x.bulk > 0), extra = big.length > 1 ? big.reduce((a, x) => a + x.bulk, 0) / Math.min(12, s.history.length) : 0, want = u.want + extra, goal = want * (1 + trend(s));
  const t = { ...s, place: p.place, lines: s.lines + p.lines, workers: p.workers }, room = x => E.flow(x), most = room(t), before = room(s), ordered = most > before * 1.01, changed = h.can !== undefined && before > h.can * 1.05 && h.can >= h.made * 0.97 && h.made >= h.can * 0.97;
  const turnedAway = mean(l, x => Mk.all(x).missed), bought = E.buys(s) ? 0 : mean(l, x => x.bought || 0), missed = r(turnedAway), full = l.some(x => Mk.all(x).missed + (E.buys(s) ? 0 : x.bought || 0) > Mk.all(x).want * 0.03), large = missed > u.want * 0.15 && missed > 100, worth = r(Math.max(0, missed * u.left) / 1000) * 1000;
  if (!most || !lead && !(missed + bought > u.want * 0.08 && missed + bought > 10)) return null;
  // Own pairs instead of bought ones save what the supplier takes above the material
  const saves = bought ? Math.max(0, E.fillPrice(s, s.plan.fill || C.suppliers[0].id) - E.materialCost(s)) : 0, share = bought ? bought / (bought + turnedAway) : 0;
  const buys = E.buys(t), turned = [missed || !bought ? `${pairs(missed)} a month were ordered and not delivered${worth ? `, and they would have contributed about ${kr(worth)}` : ''}` : '', bought ? `${pairs(r(bought))} a month are bought from a supplier, for ${kr(saves)} more each than the material` : ''].filter(Boolean).join('. '), base = { who, large, missed };
  const cash0 = afford(s) - booked(s), loan = E.loanLimit(s) - s.b.loan, cap = Math.min(limit, cash0 + loan);
  // There was room, but too few pairs were ordered or made
  const slack = h.can ? h.made < h.can * 0.95 : false;
  if (slack && got.missed > got.want * 0.08 && got.missed > 10 && want <= before * 1.1) {
    if (p.follow) return null; // the reason is kept with the month, and the safety stock is the answer
    const short = Math.min(got.missed, h.can - h.made), lost = r(Math.max(0, short * u.left) / 1000) * 1000;
    return { ...base, kind: 'few', next: null, gain: lost, level: 0.4 + Math.min(0.6, got.missed / got.want), title: `We ${E.buys(s) ? 'ordered' : 'made'} too few pairs`, links: ['make', 'managers'].slice(0, lead ? 1 : 2), cfo: null,
      why: `${pairs(got.missed)} were ordered in ${E.monthName(h.m)} and not delivered. It wasn\u2019t the room that stopped us: we ${E.buys(s) ? 'bought' : 'made'} ${E.fmt(h.made)}, and there was room for ${E.fmt(h.can)}. The ones we could have delivered would have contributed about ${kr(lost)}.${lead && !s.coach?.production ? ' I can set the number from the orders if you let me.' : ''}`,
      figures: [['Orders missed', pairs(got.missed)], [E.buys(s) ? 'Pairs ordered from the supplier' : 'Pairs made', pairs(h.made)], ['Room for', pairs(h.can)], ['Contribution per pair', kr(u.left)], ['Lost contribution', kr(lost), true]] };
  }
  const make = buys && t.place !== 'home' && p.place === s.place && want > 200 && (s.history.length >= 6 || goal > C.places.find(x => x.id === 'depot').room) ? own(s, { ...u, want }, goal, cap) : null, pays = make && make.gain > 0 ? Math.ceil(make.once / (make.gain + make.lines * E.lineWear(s))) : null;
  // Worth the rent and the wages with room to spare, soon paid back, and not on the back of a model that is losing its buyers. Closer calls went wrong about every other time
  if (pays && make.gain > make.month * (0.35 - 0.08 * bold) && make.once <= make.gain * (9 + 3 * bold) && (s.fresh >= 0.88 || s.model)) {
    const left = cash0 - step3(make);
    if (left + loan > 0) return { ...base, kind: 'grow', own: true, next: make, gain: make.gain, links: ['place', 'price'], level: large ? 0.6 + Math.min(0.6, missed / u.want) : 0.6, title: 'It would pay to make the shoes ourselves', cfo: !E.has(s, 'cfo') ? null : paid(left, loan),
      brief: `${missed ? `${turned}. ` : ''}A pair costs ${kr(E.materialCost(s))} from the supplier and ${kr(E.materialCost(s) - make.saved)} in material. ${make.name[0].toUpperCase() + make.name.slice(1)} would leave about ${kr(r(make.gain / 1000) * 1000)} more a month.`,
      why: `${missed ? `${turned}. ` : ''}About ${pairs(r(want))} are ordered in an ordinary month${goal > want * 1.03 ? ', and it is growing' : ''}. A pair costs ${kr(E.materialCost(s))} from the supplier, and the material for one is ${kr(E.materialCost(s) - make.saved)}. ${make.name[0].toUpperCase() + make.name.slice(1)} costs ${kr(make.month)} more a month and ${kr(make.once)} to begin with. It would still leave about ${kr(make.gain)} more a month, so it is earned back in about ${pays} months.`,
      figures: [['Orders in an ordinary month', pairs(r(want))], ['Orders missed a month', pairs(missed)], ['Cheaper per pair', kr(make.saved)], ['More pairs you could sell', pairs(r(Math.max(0, make.add)))], ['That contributes', kr(make.gives)], ['More in fixed costs a month', kr(make.month)], ['To pay at once', kr(make.once)], ['Gain or loss a month', kr(make.gain), true]] };
  }
  const short = Math.max(0, want - most), soon = Math.max(short, goal - most);
  if (short <= 0 && (ordered || changed)) return null; // what is on order or just came covers it
  if (want < most * (0.88 - 0.05 * bold) && !full) return null;
  const limits = `${buys ? `There is storage for ${pairs(most)}` : `We can make ${pairs(most)} a month`}${ordered ? ' with what is on order' : ''}`, idle = slack && h.made < before * 0.9 ? ` We also ${E.buys(s) ? 'ordered' : 'made'} only ${E.fmt(h.made)} in ${E.monthName(h.m)}.` : '';
  const value = x => { const add = Math.min(x.add, short > 0 ? soon : 0), gives = add * ((1 - share) * Math.max(0, u.left) * (1 + LOST) + share * saves), gain = r(gives - x.month), wear = (x.lines || 0) * E.lineWear(s); return { ...x, sells: add, gives, gain, back: gain > 0 && x.once ? Math.ceil(x.once / (gain + wear)) : null }; };
  const all = steps(s, t, goal, most).map(value), top = l => l.reduce((a, x) => !a || x.gain > a.gain ? x : a, null);
  if (!all.length) return full ? { ...base, kind: 'top', level: large ? 0.7 : 0.4, title: 'We can\u2019t get any larger', why: `${turned}. ${limits}, and ${buys ? 'there is no larger warehouse. Our own production would hold more, but with these orders it wouldn\u2019t give enough to be worth the risk' : `there is no room for more than ${E.MOST_LINES} lines`}. When demand is higher than supply, the price can go up.`, figures: [['Orders missed a month', pairs(missed)], ['Contribution per pair', kr(u.left)]], cfo: null, links: ['price', 'channels'], next: null } : null;
  const good = all.filter(x => x.gain > 0), whole = short > 0 ? top(all) : all[0], can = good.filter(x => step3(x) <= cap), next = short <= 0 || !good.length ? all[0] : can.length ? top(can) : good.reduce((a, x) => step3(x) < step3(a) ? x : a);
  const { gain, back, gives } = next, cash = cash0 - step3(next), kind = short <= 0 ? full ? 'season' : 'near' : !full ? 'near' : gain > 0 && !(back > 32 + 14 * bold) ? 'grow' : 'costly', Next = next.name[0].toUpperCase() + next.name.slice(1);
  if (!lead && kind === 'near') return null;
  const costs = `${Next} ${next.lines > 1 || !next.lines && next.people > 1 || next.lines && next.people ? 'cost' : 'costs'} ${kr(next.month)} more a month${next.once ? ` and ${kr(next.once)} to begin with` : ''}`, less = kind === 'grow' && whole.add > next.add * 1.02 ? ` It would take ${whole.name} to have room for all the orders, but that costs ${kr(whole.once)} at once and ${limit < cash0 + loan ? `you allow ${kr(limit)}` : 'we can\u2019t pay for it now'}.` : '';
  const brief = kind === 'grow' ? `${turned}. ${limits}, and ${next.lines || next.key !== 'place' ? 'this' : 'it'} would leave about ${kr(r(gain / 1000) * 1000)} more a month.` : null;
  return { ...base, kind, next, whole, gain, brief, links: [next.key, ...(next.key === 'lines' ? ['workers'] : []), 'price'], level: { grow: 0.5 + Math.min(0.7, missed / Math.max(1, u.want)), costly: large ? 0.6 : 0.35, season: large ? 0.5 : 0.3, near: 0.3 }[kind],
    title: { grow: `We need ${next.name}`, costly: 'We are at the limit, but more room doesn\u2019t pay yet', season: 'We are at the limit, but only for the season', near: 'We are close to the limit' }[kind],
    why: { grow: `${turned}. ${limits}, and about ${E.fmt(r(want))} are ordered in an ordinary month${extra ? ', large orders included' : ''}.${idle} ${costs}, and the extra pairs would leave about ${kr(r(gives / 1000) * 1000)} a month${back ? `, so it is earned back in about ${back} ${back > 1 ? 'months' : 'month'}` : ''}.${less}`,
      costly: `${turned}. ${limits}. ${costs}, and the extra pairs would only leave about ${kr(r(gives / 1000) * 1000)} a month. A higher price is another way to meet demand.`,
      season: `${turned}, but in an ordinary month about ${pairs(r(want))} are ordered. ${limits}, so I would build stock before the busy months rather than pay for more room all year.`,
      near: `About ${pairs(r(want))} are ordered in an ordinary month. ${limits}. ${missed ? 'Few have been turned away' : 'Nobody has been turned away'} yet, but there is little room to grow. ${costs}.` }[kind],
    figures: [['Orders in an ordinary month', pairs(r(want))], ['Room for', pairs(most)], ['Orders missed a month', pairs(missed)], ['Contribution per pair', kr(u.left)], ...(worth ? [['Lost contribution a month', kr(worth)]] : []), ['More pairs you could sell', pairs(r(next.sells))], ['They would contribute', kr(gives)], ['More in fixed costs a month', kr(next.month)], ...(next.once ? [['To pay at once', kr(next.once)]] : []), ['Gain or loss a month', kr(gain), true]],
    cfo: !E.has(s, 'cfo') || kind === 'season' ? null : paid(cash, loan) };
}
/** When the one who has free rein can't do it because of the limit the owner set. */
export function reined(s, g) {
  if (g.kind !== 'grow') return ''; const free = s.people?.rein || {}, max = E.has(s, 'ceo') && free.ceo !== undefined ? free.ceo : free[g.who], need = step3(g.next);
  return max !== undefined && need > max ? ` You allow ${kr(max)}, and this costs ${kr(need)} with the first three months, so I can\u2019t decide it myself.` : '';
}
/** Puts the step in the plan, or takes it back. */
export function take(s, g) {
  const x = g.next; if (!x) return;
  if (g.own) Object.assign(s.plan, { place: 'factory', lines: x.lines, workers: x.staff, fill: s.plan.fill || s.plan.supplier || 'agent' }); else if (x.key === 'place') s.plan.place = x.to; else { if (x.key === 'lines') { s.plan.lines = x.to - s.lines; s.plan.workers = x.staff; } else s.plan.workers = x.to; }
  E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s);
}


/** The CFO on the production lines: is one of them idle, is it written off, and would it be cheaper to buy the shoes? From closed months and today's prices. */
export function lines(s) {
  const h = s.history[s.history.length - 1]; if (!h || E.buys(s) || !E.has(s, 'cfo') || s.plan.place !== s.place) return null;
  const u = usual(s), shops = h.sold ? h.wholesale / h.sold : 0, less = (s.lines - 1) * C.line.capacity, one = E.sale(s, 1), a = s.lineAssets[one.list[0]], busy = Array.from({ length: 12 }, (_, m) => u.want * Y.seasonOf(m, shops)), over = busy.filter(x => x > less).length;
  const month = E.lineRent(s) + Math.min(a.left, a.monthly), fresh = s.history.slice(-6).some(x => x.lines < s.lines || Mk.all(x).missed > Mk.all(x).want * 0.05), idle = s.lines > 1 && u.want * 1.05 <= less && !fresh, asked = h.lines === s.lines && !s.plan.lines;
  // Making against buying, at the usual number of pairs
  const q = r(Math.min(u.want, E.makes(s))), wear = s.lineAssets.reduce((x, y) => x + Math.min(y.left, y.monthly), 0), place = E.places(s).find(x => x.id !== 'home' && x.id !== 'factory' && x.room >= u.want) || E.places(s).find(x => x.id === 'depot'), t = { ...s, place: place.id };
  const make = q * E.materialCost(s) + s.workers * Pay.worker(s) + s.lines * E.lineRent(s) + wear + E.placeOf(s).rent + E.officeCost(s), buy = q * E.materialCost(t) + place.rent + E.officeCost({ ...t, workers: 0 });
  return { idle: idle && asked && over <= 2, over, one, month, less, make, buy, q, place, want: u.want, old: s.lineAssets.filter(x => !x.left).length,
    text: s.plan.lines < 0 ? `You are selling ${-s.plan.lines > 1 ? `${-s.plan.lines} lines` : 'a line'}. The money comes in when the month closes.`
      : idle && over <= 2 ? `About ${pairs(r(u.want))} are ordered in an ordinary month, and ${s.lines - 1} ${s.lines > 2 ? 'lines make' : 'line makes'} ${E.fmt(less)}. The oldest line costs ${kr(month)} a month in rent and depreciation, and a buyer pays ${kr(one.price)}. ${over ? `In ${over} busy ${over > 1 ? 'months' : 'month'} we would have to build stock early.` : 'We would manage the busy months too.'}${(n => n > 0 ? ` ${n > 1 ? `${n} people` : 'One person'} would no longer have a place. ${kr(St.tail({ ...s, plan: { ...s.plan, workers: (s.lines - 1) * C.line.seats } }, 4, ['workers']))} goes to wages during their notice.` : '')(s.workers - (s.lines - 1) * C.line.seats)}`
      : s.lines > 1 ? `About ${pairs(r(u.want))} are ordered in an ordinary month. ${s.lines - 1} ${s.lines > 2 ? 'lines' : 'line'} would only make ${E.fmt(less)}, so I would keep them all.`
      : `We need the only line we have as long as we make the shoes ourselves. ${make > buy * 1.03 ? `But at ${pairs(q)} a month it costs ${kr(make - buy)} more than buying them from a supplier.` : `At ${pairs(q)} a month it is ${make < buy * 0.97 ? `${kr(buy - make)} cheaper than` : 'about as expensive as'} buying them from a supplier.`}` };
}

/** How many people production needs: the most in any month until three months after the last one hired could have left, so nobody is let go for a dip in the season. */
export function crewNeed(s) {
  const n = St.wait(s, 'workers') + 3, top = Math.max(...Array.from({ length: n + 1 }, (_, i) => E.expected(s, s.month + i)));
  return Math.max(1, Math.ceil(Math.min(top * 1.1, (s.lines + s.plan.lines) * C.line.capacity) / E.output(s)));
}
/** How many it pays to employ for the orders that are coming, and how many more on contract. Whoever is employed starts next month and has three months' notice, so the pairs of four months have to pay for four months' wages.
    Somebody on contract leaves when it is over, so next month's pairs have to pay for one dearer month. */
export function crewWorth(s, most) {
  const one = E.output(s), u = believes(s, 'production'), f = E.filler(s), each = f ? Math.max(0, E.fillPrice(s) - E.materialCost(s)) : Math.max(0, u?.left || 0), room = (s.lines + s.plan.lines) * C.line.capacity, need = [1, 2, 3, 4].map(i => Math.min(room, E.expected(s, s.month + i)));
  const wage = Pay.worker(s), pairs = (x, n) => Math.max(0, Math.min(one, x - n * one)), now = St.temps(s, 'workers'); let n = s.plan.workers - now, temp = 0;
  while (n < most && need.reduce((a, x) => a + pairs(x, n), 0) * each > wage * need.length) n++;
  while (n + temp < most && pairs(need[0], n + temp) * each > Pay.temp(wage)) temp++;
  return { all: n + temp, temp };
}
/** When those who get notice leave, and what they cost until then. Asked when the plan already has the new number. */
export function leaving(s) {
  const x = St.outlook(s, 'workers').fresh; if (!x.length) return ''; const many = x.reduce((a, y) => a + y.n, 0);
  return ` ${x.map((y, i) => `${y.n > 1 || i ? E.fmt(y.n) : 'One'} ${i ? '' : y.n > 1 ? 'people ' : 'person '}${y.n > 1 ? 'leave' : 'leaves'} after ${E.monthName(y.out)}`).join(', ')}, and ${many > 1 ? 'their' : 'the'} wages until then are ${kr(St.tail(s, 4, ['workers']))}.`;
}
/** What the marketing manager says about the total ad budget: raise, keep, lower or stop. From what the ads gave in the last three closed months, after shoes, delivery and the ads themselves.
    The change is a step from last month, so next month shows if it was right. */
/** The same, but not more again when more was tried not long ago and didn't pay. */
export function adBudget(s) { const b = budgetFor(s); return b && b.act === 'raise' && After.failed(s, 'ads', b.to, b.was) ? { ...b, act: 'keep', to: b.was, title: 'I would keep the ad budget', why: 'By the clicks there is room for more, but we tried that not long ago and it didn\u2019t pay.' } : b; }
function budgetFor(s) {
  const bold = P.style(s, 'marketing'), nerve = bold * (bold > 0 ? 0.9 : 0.1) - C.bonus.pull.ads * Pay.pull(s, 'marketing'); // a bold manager takes larger steps up and waits longer before going down
  const h = s.history.slice(-3).filter(x => x.ads), l = h[h.length - 1]; if (!l || !E.has(s, 'marketing')) return null;
  const t = Ads.sum(h), was = Ads.sum([l]).spend, round = v => Math.max(0, r(v / 5000) * 5000);
  if (!t.clickSpend || !was) return { act: 'none', was, to: was, title: 'Nothing to go by yet', why: 'You haven\u2019t paid for ads that can be clicked in the last three months. A small budget for a few months would show what they give.', figures: [] };
  const sold = h.reduce((a, x) => a + x.sold, 0), online = h.reduce((a, x) => a + x.online, 0), again = h.reduce((a, x) => a + (x.again || 0), 0), cost = (l.unit?.cost ?? (sold ? -h.reduce((a, x) => a + x.pl.material, 0) / sold : 0)) + (online ? -h.reduce((a, x) => a + x.pl.shipping, 0) / online : 0);
  const extra = h.reduce((a, x) => a + x.ads.reduce((b, y) => b + (y.gain || 0), 0), 0), first = t.sales - t.orders * cost, back = Math.min(1, again / Math.max(1, online - again)), lost = h.reduce((a, x) => a + x.adsWant, 0) - t.orders;
  // Most new customers never click. They buy because they know the brand, and that fades by about 15% a month when nobody is reminded
  const free = Math.max(0, online - again - t.orders), price = online ? h.reduce((a, x) => a + x.pl.online, 0) / online : 0, aware = Math.max(6, mean(h, x => x.aware)), known = Math.max(0, free * (price - cost)) * 0.9 * (1 - 5 / aware);
  // The same ads sell more in a good month, so the months are compared with their usual season and moved to this one
  const tide = Y.season(s.month) / mean(h, x => Y.season(x.m)) * mean(h, x => Y.adSeason(x.m)) / Y.adSeason(s.month) * Y.lean(s), each = ((first + known) * (1 + back) + extra) / t.spend * tide;
  // The next krona gives less than the average one, more so the larger the budget is for its channel, and the more people who know the brand already
  const paid = h.flatMap(x => x.ads).filter(x => x.spend).map(x => { const c = C.channels.find(y => y.id === x.id), f = { cost: Ads.usual(c, s) }, u = x.spend / (2 * f.cost); return { ...x, c, less: u / (Math.exp(u) - 1), lift: c.aware * Ads.reach(f, x.spend) }; });
  const by = (list, w) => { const all = list.reduce((a, x) => a + w(x), 0); return all ? list.reduce((a, x) => a + w(x) * x.less, 0) / all : 0; }, lift = paid.reduce((a, x) => a + x.lift, 0) / h.length + h.reduce((a, x) => a + Cam.lift({ ...s, month: x.m }, 'aware'), 0) / h.length, mine = lift ? paid.reduce((a, x) => a + x.lift, 0) / h.length / lift : 1; // the large campaigns make people know the brand as well
  // With a large part of the market already, most of those who are left to win are buying from you anyway
  const room = 1 - 0.4 * mean(h, x => (x.market?.you || 0) / 100);
  const last = room * (first * by(paid.filter(x => x.c.ctr), x => x.spend) + known * by(paid, x => x.lift) * mine * 0.15 / (0.15 + 0.0085 * lift)) * (1 + back) / t.spend * tide + room * extra * by(paid.filter(x => x.gain), x => x.gain) / t.spend * tide;
  const n = h.length, months = n > 1 ? `the last ${n} months` : E.monthName(l.m), up = Math.max(round(was * (1.25 + 0.15 * bold)), was + 5000), down = round(was * 0.7) < was ? round(was * 0.7) : Math.max(0, was - 5000), k = v => v.toFixed(2);
  const full = l.missed > (l.sold + l.missed) * 0.05, act = l.missed > (l.sold + l.missed) * 0.25 ? 'empty' : last > 1.15 - nerve ? (full ? 'full' : s.b.cash < up * 2 ? 'cash' : 'raise') : each < 0.35 - 0.3 * nerve && n > 1 ? 'stop' : last < 0.85 - nerve ? 'lower' : 'keep', to = { raise: up, lower: down, empty: round(was * 0.85) < was ? round(was * 0.85) : down, stop: 0 }[act] ?? was;
  // The plan may already have moved since last month. A change in the same direction gets its month before the next one
  const plan = Ads.total(s.plan.ads), wait = act === 'raise' && plan > was + 2500 || ['lower', 'empty'].includes(act) && plan < was - 2500 || ['full', 'cash'].includes(act) && plan < was;
  const gave = `Each krona of ads in ${months} gave ${k(each)} kr back after shoes and delivery`;
  if (wait) return { act: 'keep', was, to: plan, last, title: `Keep the budget at ${kr(plan)}`, why: `You have already changed it from ${kr(was)}. I want to see what a month with the new budget gives before the next step.`, figures: [] };
  return { act, was, to, last, title: to > was ? `Raise the budget to ${kr(to)}` : to === 0 && was ? 'Stop the ads for now' : to < was ? `Lower the budget to ${kr(to)}` : `Keep the budget at ${kr(was)}`,
    why: { raise: `${gave}, and the last krona about ${k(last)}. There is more to win, and pairs to sell.`, keep: `${gave}, and the last krona about ${k(last)}. More would hardly pay, and less would lose good orders.`, lower: `${gave}, but the last krona only about ${k(last)}. A smaller budget keeps the best part and drops the dearest.`,
      stop: `${gave}. That is far too little, whatever the split is. Look at the price, the reputation and the satisfaction before you try again.`, empty: `${E.fmt(l.missed)} orders were missed in ${E.monthName(l.m)}${lost > 0 ? `, and ${E.fmt(lost)} people clicked an ad for nothing in ${months}` : ''}. Pay for less attention, or have more pairs.`,
      full: `${gave}, so more ads would pay. But ${E.fmt(l.missed)} orders were missed in ${E.monthName(l.m)}, and more pairs have to come first.`, cash: `${gave}, so more ads would pay. But the account is too low to spend more now.` }[act],
    figures: [['Ad spend', kr(t.spend)], ['Orders from clicks contributed', kr(first)], ['Orders because the brand is known', kr(known)], ['Customers who come back add', kr((first + known) * back)], ['Back for each krona', k(each) + '\u00a0kr', true], ['Back for the last krona', k(last) + '\u00a0kr'], ['Orders missed last month', E.fmt(l.missed)]] };
}
/** How many people in the sales team pay for themselves. More shops sell fewer pairs each, because the same customers walk past several of them, so the last salesperson adds less than the first. Between one fewer than today and as many as all the shops need. */
const STAYS = 0.8; // of what more or fewer shops change, what is left when the others have answered
export function team(s) {
  const now = s.plan.reps, need = E.repsFor(s), h = s.history.at(-1); if (!h || s.retailers < 3 || now < 1) return { n: Math.max(now, need), gain: 0, now };
  // More shops also take customers from our own online shop, need an office and a place on the lines, and what we can't make ourselves is bought dearer. The others answer as well, so not all of it stays
  const own = !E.buys(s), pair = E.materialCost(s) + (own ? E.labour(s) + (E.lineRent(s) + E.lineWear(s)) / C.line.capacity : 0), shop = E.shelfPrice(s) * C.wholesaleShare - pair, web = E.shelfPrice(s) - pair - S.choice(s, 'delivery').cost, lift = Math.max(0.5, Y.seasonOf(s.month, 1)), far = Mk.expected(s, s.month), dear = own && E.filler(s) ? Math.max(0, E.fillPrice(s) - pair) : 0;
  const worth = n => { const d = E.demand({ ...s, retailers: E.shopRoom(s, n) }), q = d.wholesale / lift; return (q * shop + d.online * web - Math.max(0, q + d.online + far - E.makes(s)) * dear) * STAYS - n * Pay.rep(s) - E.officeCost({ ...s, reps: n }); };
  const base = worth(now); let best = { n: now, gain: 0, now }; for (let n = Math.max(1, now - 1); n <= Math.max(now, need, Math.min(now + 1, C.rep.most)); n++) { const gain = worth(n) - base; if (gain > best.gain + Pay.rep(s) * (n < now ? 0.6 : 0.25)) best = { n, gain, now }; }
  return best;
}
