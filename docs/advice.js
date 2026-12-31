// What a manager says about an offer. Each one only speaks about what they know, and only from the terms and closed months: nothing looks ahead. Pure functions.
import * as P from './people.js';
import * as Pay from './pay.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as Ads from './ads.js';
import * as Eco from './economics.js';
import { fixedCosts } from './insights.js';
import * as Y from './economy.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pairs = n => `${E.fmt(n)} pairs`, mean = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length;
export const ABOUT = { bulk: 'production', surplus: 'production', prepay: 'production', machine: 'production', fair: 'sales', factoring: 'cfo' };
/** Money that has to be there for a month: bills for fixed costs, without the wear. */
const bills = s => fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0);
/** The account at the end of the month if the sales are as usual, the bills are paid and so is this. */
const after = (s, u, pay = 0) => r(s.b.cash + u.income - E.due(s) - bills(s) - pay);
/** Ordinary orders and what a pair contributes, from the last three closed months. */
function usual(s) {
  const l = s.history.slice(-3); if (!l.length) return null;
  // Each month is compared with its usual season. want is an average month, and now is this one
  const shops = h => h.sold ? h.wholesale / h.sold : 0, want = mean(l, h => (Mk.all(h).want - (h.bulk || 0)) / Y.seasonOf(h.m, shops(h))), at = Y.seasonOf(s.month, shops(l[l.length - 1]));
  const c = Eco.costs(s); return { income: mean(l, h => h.cf.fromCustomers / Y.season(h.m)) * Y.season(s.month), want, now: want * at, missed: mean(l, h => Mk.all(h).missed), left: c.unit ?? s.plan.price - E.materialCost(s) };
}

/** The one answer to "can we pay for it": what is left at the end of the month with the usual sales, after the bills, the price and three months of the new costs. Used by everyone who asks. */
export const afford = (s, once = 0, month = 0) => { const u = usual(s); return u ? after(s, u, once + 3 * month) : r(s.b.cash - E.due(s) - bills(s) - once - 3 * month); };
/** How orders have moved over half a year, season left out: the part of it a manager counts on for the coming year. */
function trend(s) {
  const l = s.history.slice(-3), b = s.history.slice(-9, -6); if (b.length < 3) return 0;
  const f = x => mean(x, h => (h.want - (h.bulk || 0)) / Y.seasonOf(h.m, h.sold ? h.wholesale / h.sold : 0)); return f(b) > 20 ? Math.max(0, Math.min(0.3, f(l) / f(b) - 1)) * (0.6 + 0.3 * P.style(s, 'production')) : 0;
}
/** Would it pay to make the shoes ourselves? As many lines as the orders need, against staying with the supplier in the premises we have. */
function own(s, u, want) {
  const here = Math.min(want, E.storage(s)), now = here * u.left - E.placeOf(s).rent - E.officeCost(s), saved = E.materialCost(s) - E.materialCost({ ...s, place: 'factory' }), one = E.output(s); let best = null;
  for (let l = 1; l <= 3; l++) {
    const q = Math.min(want, l * C.line.capacity), n = Math.max(1, Math.ceil(q * 1.05 / one)), t = { ...s, place: 'factory', lines: l, workers: n }, month = r(n * Pay.worker(s) + l * (C.line.rent + C.line.cost / C.line.life) + E.placeOf(t).rent + E.officeCost(t) - E.placeOf(s).rent - E.officeCost(s)), gain = r(q * (u.left + saved) - month - here * u.left);
    if (!best || gain > best.gain * 1.1 && gain > 0) best = { lines: l, staff: n, month, gain, once: l * C.line.cost, saved, add: q - here, gives: gain + month, name: `our own production with ${l > 1 ? `${l} lines` : 'one line'} and ${n > 1 ? `${n} people` : 'one person'}`, key: 'place', to: 'factory' };
  }
  return best;
}

/** Ordinary orders in an average month, and what a pair contributes. */
export const normal = s => usual(s);

// The sales team fills its room anyway, about 28% of what is left each month. A fair is worth the months in between
const SOON = 3.5;
const JUDGE = {
  bulk(s, o, u) {
    const cost = E.materialCost(s), most = s.units + E.capacity(s), give = Math.min(o.units, most), lost = Math.max(0, Math.min(u.now, most) - (most - give)), extra = o.extra || 0, wait = o.wait || 2;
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
    return { yes: gain > 0 && !much && cash > 0, gain,
      why: gain <= 0 ? `You have room for ${pairs(can)} and would pay for ${E.fmt(min)}. That costs more than the discount gives.` : much ? `The discount is worth ${kr(save)}, but you have to take ${pairs(min)}. With your usual orders the stock would last ${u.want ? `${months.toFixed(1)} months` : 'far too long'}.`
        : cash <= 0 ? `The discount is worth ${kr(save)}, but paying on delivery takes the cash you need for the bills.` : `At your usual orders it saves about ${kr(gain)} over ${o.months} months, and there is cash enough to pay on delivery.`, todo: '',
      figures: [['Discount per pair', kr(cost * o.cut)], ['Usual orders a month', pairs(r(u.want))], [`Saving over ${o.months} months`, kr(save)], ...(min ? [['You have to take', pairs(min)], ['Room for', pairs(can)], ['Paid for without room', kr(over)]] : []), ['Gain or loss', kr(gain), true], ['Cash after the bills, with usual sales', kr(cash)]] };
  },
  machine(s, o, u) {
    const room = s.lines * C.line.capacity, extra = Math.min(C.line.capacity, Math.max(0, u.want - room)), staff = Math.max(0, Math.ceil((room + extra) / E.output(s)) - s.workers), wear = o.cost / C.line.life, run = C.line.rent + (extra ? staff * Pay.worker(s) : 0) + wear, gain = extra * Math.max(0, u.left) - run, cash = after(s, u, o.cost), back = gain + wear > 0 ? o.cost / (gain + wear) : null;
    return { yes: gain > 0 && back <= 24 && cash > 0, gain,
      why: !extra ? `Your lines have room for ${pairs(room)} a month, and ${E.fmt(u.want)} are ordered. Another line would only add costs.` : gain <= 0 ? `It would let you sell ${pairs(r(extra))} more a month, but they contribute less than the ${kr(run)} the line and its staff cost.`
        : back > 24 ? `It would earn its cost back, but only after ${Math.ceil(back)} months.` : cash <= 0 ? `The line would pay off in ${Math.ceil(back)} months, but the account can\u2019t take the price now.` : `You miss orders because the lines are full. With the extra pairs the price is earned back in about ${Math.ceil(back)} months.`,
      todo: gain > 0 && back <= 24 && cash > 0 && staff ? `It needs ${staff} more ${staff > 1 ? 'people' : 'person'} in production.` : '',
      figures: [['Usual orders a month', pairs(r(u.want))], ['The lines have room for', pairs(room)], ['More pairs you could sell', pairs(r(extra))], ['Contribution per pair', kr(u.left)], ['Rent, staff and wear a month', kr(run)], ['Gain or loss a month', kr(gain), true], ['Cash after the bills, with usual sales', kr(cash)]] };
  },
  fair(s, o, u) {
    const l = s.history.slice(-3), room = Math.max(0, E.retailerRoom(s.reps, true) - s.retailers), won = Math.min(o.retailers, room), sold = mean(l, h => h.wholesale), price = r(s.plan.price * C.wholesaleShare), each = s.retailers >= 1 ? sold / s.retailers * (price - E.materialCost(s)) : 0, month = won * each, gain = month * SOON - o.cost, short = u.missed > u.want * 0.1, cash = after(s, u, o.cost);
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
/** The advice on the offer that is open now, or null when the manager who knows about it isn't employed. */
export function advise(s) {
  const o = s.offer, who = o && ABOUT[o.id]; if (!who || !E.has(s, who)) return null;
  const u = usual(s); if (!u) return null;
  return { who, name: E.role(s, who).name, ...JUDGE[o.id]({ ...s, accepted: false }, o, u) };
}

/** When as many pairs as possible are bought or made: is it time for the next step, or is it only the season? From the last three closed months where the limit was the same as now.
    kind: grow, costly (it doesn't pay yet), season, near (nobody turned away yet) or top (there is no larger step). */
export const MOST_LINES = 10;
const LOST = 0.2; // some of those who are turned away never come back, so a missed order costs more than one pair
const paid = (cash, loan) => cash > 0 ? `The money is there. With usual sales about ${kr(cash)} is left in the account after the bills, this and three months of the new costs.` : loan >= -cash ? `There isn\u2019t enough in the account for this and three months of the new costs. It takes a loan of about ${kr(Math.ceil(-cash / 10000) * 10000)}, and the bank would lend it.` : `We can\u2019t pay for it now. About ${kr(-cash)} is missing, and the bank won\u2019t lend that much.`;
export function growth(s) {
  const h = s.history[s.history.length - 1], p = s.plan; if (!h || !E.has(s, 'production') || p.place !== s.place || p.lines || p.workers > s.workers) return null;
  const v = usual(s), ahead = v.want * (1 + trend(s)), make = E.buys(s) && s.place !== 'home' && s.history.length >= 6 && v.want > 200 ? own(s, v, ahead) : null, pays = make && make.gain > 0 ? Math.ceil(make.once / (make.gain + make.lines * C.line.cost / C.line.life)) : null;
  if (pays && pays <= 14 + 8 * P.style(s, 'production')) {
    const left = afford(s, make.once, make.month), loan = E.loanLimit(s) - s.b.loan;
    if (left + loan > 0) return { kind: 'grow', own: true, next: make, gain: make.gain, links: ['place', 'price'], level: 0.6, title: 'It would pay to make the shoes ourselves', cfo: !E.has(s, 'cfo') ? null : paid(left, loan),
      why: `About ${pairs(r(v.want))} are ordered in an ordinary month${ahead > v.want * 1.03 ? ', and it is growing' : ''}. A pair costs ${kr(E.materialCost(s))} from the supplier, and the material for one is ${kr(E.materialCost(s) - make.saved)}. ${make.name[0].toUpperCase() + make.name.slice(1)} costs ${kr(make.month)} more a month and ${kr(make.once)} to begin with. It would still leave about ${kr(make.gain)} more a month, so it is earned back in about ${pays} months.`,
      figures: [['Orders in an ordinary month', pairs(r(v.want))], ['Cheaper per pair', kr(make.saved)], ['More pairs you could sell', pairs(r(Math.max(0, make.add)))], ['That contributes', kr(make.gives)], ['More in fixed costs a month', kr(make.month)], ['To pay at once', kr(make.once)], ['Gain or loss a month', kr(make.gain), true]] };
  }
  if ((h.place || 'factory') !== s.place || h.lines !== s.lines || h.workers !== s.workers || h.made < (h.can ?? 0) * 0.97) return null;
  const u = usual(s), l = s.history.slice(-3), buys = E.buys(s), most = buys ? E.storage(s) : E.makes(s), cap = s.lines * C.line.capacity, full = l.filter(x => x.missed > x.want * 0.03).length; if (!most || u.want < most * (0.88 - 0.05 * P.style(s, 'production')) && !full) return null;
  const missed = r(u.missed), short = Math.max(0, u.want - most), soon = Math.max(short, u.want * (1 + trend(s)) - most), turned = `${pairs(missed)} a month were ordered and not delivered`, limit = buys ? `There is storage for ${pairs(most)}` : `We can make ${pairs(most)} a month`;
  // The next step: people for the lines there are, one more line with people, or a larger warehouse
  const one = E.output(s), wage = n => n * Pay.worker(s), people = goal => Math.max(1, Math.ceil(Math.min(u.want, goal) / one) - s.workers), heads = n => Math.max(0, s.workers + s.reps + n - C.overhead.freeHeads) * C.overhead.perHead - Math.max(0, s.workers + s.reps - C.overhead.freeHeads) * C.overhead.perHead;
  const big = E.places(s).find(x => x.id === 'depot'), here = E.placeOf(s);
  const next = buys ? s.place === 'store' ? { key: 'place', to: 'depot', name: 'a larger warehouse', add: big.room - most, once: C.move.depot, month: big.rent + big.admin - here.rent - here.admin } : null
    : s.workers * one < cap ? (n => ({ key: 'workers', to: s.workers + n, name: n > 1 ? `${n} more people in production` : 'one more person in production', add: Math.min(cap, (s.workers + n) * one) - most, once: 0, month: wage(n) + heads(n) }))(people(cap))
    : s.lines < MOST_LINES ? (n => ({ key: 'lines', to: s.lines + 1, staff: s.workers + n, name: `another line and ${n > 1 ? `${n} people` : 'one person'} to run it`, add: Math.min(cap + C.line.capacity, (s.workers + n) * one) - most, once: C.line.cost, month: C.line.rent + C.line.cost / C.line.life + wage(n) + heads(n) }))(people(cap + C.line.capacity)) : null;
  if (!next) return full ? { kind: 'top', level: 0.4, title: 'We can\u2019t get any larger', why: `${turned}. ${limit}, and there is no larger step ${buys ? 'as long as somebody else makes the shoes. Own production holds fewer pairs' : `than ${MOST_LINES} lines`}. When demand is higher than supply, the price can go up.`, figures: [['Orders missed a month', pairs(missed)], ['Contribution per pair', kr(u.left)]], cfo: null, links: ['price', 'channels'], next: null } : null;
  const extra = Math.min(next.add, short > 0 ? soon : 0), gives = extra * Math.max(0, u.left) * (1 + LOST), gain = r(gives - next.month), back = gain > 0 && next.once ? Math.ceil(next.once / (gain + (next.key === 'lines' ? C.line.cost / C.line.life : 0))) : null;
  const cash = afford(s, next.once, next.month), loan = E.loanLimit(s) - s.b.loan, kind = short <= 0 ? full ? 'season' : 'near' : !full ? 'near' : gain > 0 && !(back > 32 + 14 * P.style(s, 'production')) ? 'grow' : 'costly', Next = next.name[0].toUpperCase() + next.name.slice(1);
  const costs = `${Next} costs ${kr(next.month)} more a month${next.once ? ` and ${kr(next.once)} to begin with` : ''}`;
  return { kind, next, gain, links: [next.key, ...(next.key === 'lines' ? ['workers'] : []), 'price'], level: { grow: 0.5 + Math.min(0.5, missed / Math.max(1, u.want)), costly: 0.35, season: 0.3, near: 0.3 }[kind],
    title: { grow: `We need ${next.name}`, costly: 'We are at the limit, but more room doesn\u2019t pay yet', season: 'We are at the limit, but only for the season', near: 'We are close to the limit' }[kind],
    why: { grow: `${turned}. ${limit}. ${costs}, and the extra pairs would leave about ${kr(gives)} a month${back ? `, so it is earned back in about ${back} ${back > 1 ? 'months' : 'month'}` : ''}.`,
      costly: `${turned}. ${limit}. ${costs}, and the extra pairs would only leave about ${kr(gives)} a month. A higher price is another way to meet demand.`,
      season: `${turned}, but in an ordinary month about ${pairs(r(u.want))} are ordered. ${limit}, so I would build stock before the busy months rather than pay for more room all year.`,
      near: `About ${pairs(r(u.want))} are ordered in an ordinary month. ${limit}. ${missed ? 'Few have been turned away' : 'Nobody has been turned away'} yet, but there is little room to grow. ${costs}.` }[kind],
    figures: [['Orders in an ordinary month', pairs(r(u.want))], ['Room for', pairs(most)], ['Orders missed a month', pairs(missed)], ['Contribution per pair', kr(u.left)], ['More pairs you could sell', pairs(r(extra))], ['They would contribute', kr(gives)], ['More in fixed costs a month', kr(next.month)], ...(next.once ? [['To pay at once', kr(next.once)]] : []), ['Gain or loss a month', kr(gain), true]],
    cfo: !E.has(s, 'cfo') || kind === 'season' ? null : paid(cash, loan) };
}

/** The CFO on the production lines: is one of them idle, is it written off, and would it be cheaper to buy the shoes? From closed months and today's prices. */
export function lines(s) {
  const h = s.history[s.history.length - 1]; if (!h || E.buys(s) || !E.has(s, 'cfo') || s.plan.place !== s.place) return null;
  const u = usual(s), shops = h.sold ? h.wholesale / h.sold : 0, less = (s.lines - 1) * C.line.capacity, one = E.sale(s, 1), a = s.lineAssets[one.list[0]], busy = Array.from({ length: 12 }, (_, m) => u.want * Y.seasonOf(m, shops)), over = busy.filter(x => x > less).length;
  const month = C.line.rent + Math.min(a.left, a.monthly), idle = s.lines > 1 && u.want * 1.05 <= less, asked = h.lines === s.lines && !s.plan.lines;
  // Making against buying, at the usual number of pairs
  const q = r(Math.min(u.want, E.makes(s))), wear = s.lineAssets.reduce((x, y) => x + Math.min(y.left, y.monthly), 0), place = E.places(s).find(x => x.id !== 'home' && x.id !== 'factory' && x.room >= u.want) || E.places(s).find(x => x.id === 'depot'), t = { ...s, place: place.id };
  const make = q * E.materialCost(s) + s.workers * Pay.worker(s) + s.lines * C.line.rent + wear + E.placeOf(s).rent + E.officeCost(s), buy = q * E.materialCost(t) + place.rent + E.officeCost({ ...t, workers: 0 });
  return { idle: idle && asked, over, one, month, less, make, buy, q, place, want: u.want, old: s.lineAssets.filter(x => !x.left).length,
    text: s.plan.lines < 0 ? `You are selling ${-s.plan.lines > 1 ? `${-s.plan.lines} lines` : 'a line'}. The money comes in when the month closes.`
      : idle ? `About ${pairs(r(u.want))} are ordered in an ordinary month, and ${s.lines - 1} ${s.lines > 2 ? 'lines make' : 'line makes'} ${E.fmt(less)}. The oldest line costs ${kr(month)} a month in rent and depreciation, and a buyer pays ${kr(one.price)}. ${over ? `In ${over} busy ${over > 1 ? 'months' : 'month'} we would have to build stock early.` : 'We would manage the busy months too.'}`
      : s.lines > 1 ? `About ${pairs(r(u.want))} are ordered in an ordinary month. ${s.lines - 1} ${s.lines > 2 ? 'lines' : 'line'} would only make ${E.fmt(less)}, so I would keep them all.`
      : `We need the only line we have as long as we make the shoes ourselves. ${make > buy * 1.03 ? `But at ${pairs(q)} a month it costs ${kr(make - buy)} more than buying them from a supplier.` : `At ${pairs(q)} a month it is ${make < buy * 0.97 ? `${kr(buy - make)} cheaper than` : 'about as expensive as'} buying them from a supplier.`}` };
}

/** What the marketing manager says about the total ad budget: raise, keep, lower or stop. From what the ads gave in the last three closed months, after shoes, delivery and the ads themselves.
    The change is a step from last month, so next month shows if it was right. */
export function adBudget(s) {
  const bold = P.style(s, 'marketing'), nerve = bold * (bold > 0 ? 0.9 : 0.1); // a bold manager takes larger steps up and waits longer before going down
  const h = s.history.slice(-3).filter(x => x.ads), l = h[h.length - 1]; if (!l || !E.has(s, 'marketing')) return null;
  const t = Ads.sum(h), was = Ads.sum([l]).spend, round = v => Math.max(0, r(v / 5000) * 5000);
  if (!t.clickSpend || !was) return { act: 'none', was, to: was, title: 'Nothing to go by yet', why: 'You haven\u2019t paid for ads that can be clicked in the last three months. A small budget for a few months would show what they give.', figures: [] };
  const sold = h.reduce((a, x) => a + x.sold, 0), online = h.reduce((a, x) => a + x.online, 0), again = h.reduce((a, x) => a + (x.again || 0), 0), cost = (sold ? -h.reduce((a, x) => a + x.pl.material, 0) / sold : 0) + (online ? -h.reduce((a, x) => a + x.pl.shipping, 0) / online : 0);
  const first = t.sales - t.orders * cost, back = Math.min(1, again / Math.max(1, online - again)), lost = h.reduce((a, x) => a + x.adsWant, 0) - t.orders;
  // Most new customers never click. They buy because they know the brand, and that fades by about 15% a month when nobody is reminded
  const free = Math.max(0, online - again - t.orders), price = online ? h.reduce((a, x) => a + x.pl.online, 0) / online : 0, aware = Math.max(6, mean(h, x => x.aware)), known = Math.max(0, free * (price - cost)) * 0.9 * (1 - 5 / aware);
  // The same ads sell more in a good month, so the months are compared with their usual season and moved to this one
  const tide = Y.season(s.month) / mean(h, x => Y.season(x.m)) * mean(h, x => Y.adSeason(x.m)) / Y.adSeason(s.month) * Y.lean(s), each = (first + known) * (1 + back) / t.spend * tide;
  // The next krona gives less than the average one, more so the larger the budget is for its channel, and the more people who know the brand already
  const paid = h.flatMap(x => x.ads).filter(x => x.spend).map(x => { const c = C.channels.find(y => y.id === x.id), u = x.spend / (2 * c.cost); return { ...x, c, less: u / (Math.exp(u) - 1), lift: c.aware * Ads.reach(c, x.spend) }; });
  const by = (list, w) => { const all = list.reduce((a, x) => a + w(x), 0); return all ? list.reduce((a, x) => a + w(x) * x.less, 0) / all : 0; }, lift = paid.reduce((a, x) => a + x.lift, 0) / h.length;
  const last = (first * by(paid.filter(x => x.c.ctr), x => x.spend) + known * by(paid, x => x.lift) * 0.15 / (0.15 + 0.0085 * lift)) * (1 + back) / t.spend * tide;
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
