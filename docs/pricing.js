// The price seen through cost theory: fixed, average and marginal cost against marginal revenue. Counted from closed months and the player's own price changes, never from what will happen.
// How it reasons: a price under the average variable cost loses money on every pair. Between that and the average total cost a pair helps to pay the fixed costs, which is right for a while but not for long.
// The best price is where marginal revenue meets marginal cost, and the fixed costs have no say in it. Pure functions.
import { COMPANY as C } from './company.js';
import * as P from './people.js';
import * as Pay from './pay.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as Va from './vary.js';
import * as Eco from './economics.js';
import * as Pc from './prices.js';
import * as M from './rivals.js';
import * as Up from './upcoming.js';
import * as S from './strategy.js';
import * as St from './staff.js';
import * as After from './after.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), kr = n => E.fmt(n) + '\u00a0kr', step = v => r(v / C.price.step) * C.price.step;

/** The last closed months in a row at the latest price and material, at most three. */
function same(s, most = 3) {
  const l = s.history, h = l[l.length - 1], out = []; if (!h) return out;
  for (let i = l.length - 1; i >= 0 && out.length < most && l[i].price === h.price && l[i].quality === h.quality; i--) out.unshift(l[i]);
  return out;
}
/** What the pairs brought in and cost, online and to shops apart, since the price and the delivery differ. Large orders have their own price and are left out of these two. */
export function costs(s) {
  const l = same(s), sold = sum(l, h => h.sold), n = l.length; if (!sold) return null;
  const online = sum(l, h => h.online), shops = sum(l, h => h.wholesale), goods = -sum(l, h => h.pl.material) / sold, sent = online ? -sum(l, h => h.pl.shipping) / online : 0;
  const part = (units, price, avc) => units ? { units: units / n, price, avc, left: price - avc } : null;
  const web = part(online, online ? sum(l, h => h.pl.online) / online : 0, goods + sent), shop = part(shops, shops ? sum(l, h => h.wholesale * r(h.price * C.wholesaleShare)) / shops : 0, goods);
  const both = online + shops, price = both ? ((web ? web.price * online : 0) + (shop ? shop.price * shops : 0)) / both : 0, avc = both ? goods + sent * online / both : 0;
  const fixed = sum(l, h => (p => p.revenue + p.material + p.shipping - (p.ebit - (p.odd || 0)))(Mk.home(h.pl))) / n, q = sold / n, room = Math.max(E.flow(s), 1, E.drop(s) === 'all' || l.some(h => h.direct) ? Math.ceil(Math.max(...l.map(h => h.sold)) * 1.5) : 0); // the supplier has no limit that you can see
  return { months: n, from: l[0].m, to: l[n - 1].m, q, web, shop, price, avc, fixed, afc: fixed / q, atc: avc + fixed / q, room, use: q / room, list: l[0].price,
    missed: sum(l, h => h.missed) / Math.max(1, sum(l, h => h.want)) };
}
/** What the other countries bring in a month after goods, freight and duty, which helps to pay the costs that are shared. */
export const help = s => { const l = s.history.slice(-3), on = Mk.open(s).filter(x => x.id !== s.plan.exit).map(x => x.id); return l.length ? Math.max(0, r(sum(l, h => sum((h.abroad || []).filter(x => on.includes(x.id)), x => x.left + (x.adCost || 0) + (x.office || 0))) / l.length)) : 0; };
/** The same with the fixed costs from now on, so that a line that was sold or people who have left don't count. past keeps what the closed months were. */
export const ahead = (s, c = costs(s)) => { if (!c) return null; const fixed = Math.max(0, Up.settled(s) - help(s)); return { ...c, fixed, afc: fixed / c.q, atc: c.avc + fixed / c.q, past: c }; };
/** Average total cost at another volume, with the same fixed costs. */
export const atc = (c, q) => c.avc + c.fixed / q;

/** The volumes that matter on the cost curve. A point that can't be reached is null: even when the price doesn't cover the variable cost, scale when there is no fixed cost to share. */
export const NEAR = 0.05; // how close to the lowest average cost counts as an efficient size
export function points(c) {
  const each = c.price - c.avc, even = each > 0 ? Math.max(1, Math.ceil(c.fixed / each)) : null, low = atc(c, c.room), scale = c.fixed > 0 ? Math.min(c.room, Math.max(1, Math.ceil(c.fixed / (low * (1 + NEAR) - c.avc)))) : null;
  return { even, fits: even !== null && even <= c.room, scale, low, room: c.room, safety: even !== null && c.q > 0 ? (c.q - even) / c.q * 100 : null, shut: c.avc };
}

/** Price elasticity at the latest price, from the clear price changes of the last two years weighed together. Large changes tell more, and those where the ads changed too tell less. */
export function elasticity(s) {
  const l = Eco.elasticities(s).filter(x => x.m > s.month - 25); if (!l.length) return null;
  const x = l.map(y => { const mid = (y.from + y.to) / 2, d = (y.to - y.from) / mid, ads = Math.abs(y.ads[1] - y.ads[0]) > Math.max(5000, y.ads[0] * 0.2); return { d, slope: y.e / mid, w: d * d * (ads ? 0.4 : 1) * y.months / 3, ads }; });
  const h = s.history[s.history.length - 1], slope = (sum(x, y => y.slope * y.w) + trade(s) / h.price * KNOWN) / (sum(x, y => y.w) + KNOWN), e = slope * h.price;
  return { e, clear: e > 0.3, n: l.length, ads: x[x.length - 1].ads, last: l[l.length - 1] };
}
// What anyone in the trade knows about shoes: people who buy online compare prices, and shops care more about having the shoes their customers ask for. It weighs about as much as one price change of 9%, so one odd month doesn't decide.
const TRADE = { web: 1.8, shops: 0.7 }, KNOWN = 0.008;
/** How much orders usually move with the price in a company that sells the way this one does. */
export const trade = s => { const l = s.history.slice(-6), sold = sum(l, h => h.sold), shops = sum(l, h => h.wholesale); return sold ? TRADE.web + (TRADE.shops - TRADE.web) * shops / sold : TRADE.web; };
const CUT = 0.75, COPIED = 1.2, FAIR = -2, BAND = 0.06, SHOPS = 1.1; // how much of the measured elasticity counts for a cut, how much more when there is a copy, the price feel where customers have had enough, and a difference too small to act on
const near = s => { const l = s.rivals.list.filter(v => !v.closed && v.quality === s.plan.quality); return l.length ? sum(l, v => M.shelf(v)) / l.length : null; };

/** What the sales manager thinks about the price. act: none, few, wait, unclear, try, keep, raise, lower. to is the price they would set. Null until something is sold. */
const copied = s => s.rivals.list.some(v => v.copy && !v.closed && v.copy.quality === s.plan.quality); // there is a shoe like ours to choose instead
export function advice(s) {
  const c = ahead(s), h = s.history[s.history.length - 1]; if (!c) return null;
  const el = elasticity(s), bold = P.style(s, 'sales'), most = 0.08 + 0.04 * bold, avg = near(s), off = avg ? h.price / avg - 1 : 0, changed = s.plan.price !== h.price || s.plan.quality !== h.quality;
  const place = c.price < c.avc ? 'under' : c.price < c.atc ? 'between' : 'over', full = E.expected(s) > (E.flow(s)) * 0.97, short = c.missed > 0.08;
  // Demand that falls by the same share for each krona: what the next pair adds is the price less price / elasticity
  // A cut wins fewer orders in the end than the first months show, since people get used to the low price and the competitors answer. So it takes a clearer case than a rise
  const k = copied(s) ? COPIED : 1, wage0 = c.use > 0.5 && !E.buys(s) ? E.labour(s) + r((E.lineRent(s) + E.lineWear(s)) / C.line.capacity) : 0, cut = el?.clear && c.avc + wage0 + c.price / (el.e * CUT * k) < c.price, e = el?.clear ? el.e * (cut ? CUT : 1) * k : null, mr = e ? c.price * (1 - 1 / e) : null, up = e ? c.avc + c.price / e : null, wage = wage0, down = e ? up + wage : null;
  // When most of the staff's time is used, more pairs for good take more people, and then their wages are a marginal cost as well
  const gap = !e ? 0 : (up > c.price ? up / c.price - 1 : Math.min(0, down / c.price - 1)) - C.bonus.pull.price * Pay.pull(s, 'sales'), // paid on sales, they lean towards more pairs
    mc = c.avc + (!e || up <= c.price ? wage : 0), best = e ? c.price * (1 + gap) : null, tired = h.fair < FAIR;
  const x = { c, el, place, short, full, mr, mc, wage: mc > c.avc ? wage : 0, best, gap, avg, off, by: null };
  const small = Pc.crowd(s).mix.low > 0.4 ? 0.05 : 0.08; // people who look at the price leave after a large rise, so it is done in steps
  const out = (act, by, move = 0) => { const steps = move > small && by !== 'under'; if (steps) move = small; let to = Math.max(C.price.min, Math.min(E.topPrice(s), step(h.price * (1 + move)))); return { ...x, act: move && to === h.price ? 'keep' : act, by, to: move ? to : h.price, steps }; };
  if (changed) return out('wait', 'changed');
  if (place === 'under') return out('raise', 'under', Math.max(most, Math.min(0.25, c.avc * 1.05 / c.price - 1)));
  const rest = same(s, C.price.rest).length, calm = !s.history.some(y => y.price !== h.price) || rest >= C.price.rest; // each change costs some trust, so this manager leaves a new price alone for some months
  if (calm && short && full && !tired && off < 0.1 && !(gap < -2 * BAND)) return out('raise', 'short', Math.min(most, Math.max(0.04, c.missed / 2)));
  if (c.months < 3 || !calm) return { ...out('wait', 'months'), rest };
  if (c.q < 15) return out('few', 'few');
  if (el && el.last.months < 3 && rest < C.price.rest) return out('wait', 'months');
  // Most of the pairs go to shops, which order what their customers ask for. A single price change says little about that, so the price follows what customers feel: as long as they find the shoes cheap for the name there is room, and a cut mostly gives money away
  const trade0 = trade(s) < SHOPS; if (trade0 && h.fair > 0 && !short) return out('raise', 'value', 0.06);
  if (!el && (off > 0.25 || h.fair < 2 * FAIR && off > 0)) { // competitors follow a lower price, so trying downwards seldom pays for itself
    const cut = 0.06 + 0.02 * bold, left = (c.price - c.avc - wage) / c.price; return { ...out('keep', 'usual'), need: left > cut ? cut / (left - cut) : null, cut };
  }
  if (!el) return out('try', 'up', 0.06 + 0.02 * bold);
  if (!el.clear) return out('unclear', 'unclear');
  if (gap > BAND && tired) return out('keep', 'fair');
  if (gap > BAND) return out('raise', el.e < 1 ? 'inelastic' : 'margin', Math.min(most, gap * 0.6));
  if (gap < -BAND && trade0 && !cheaper(s, x)) return out('keep', 'best');
  if (gap < -BAND) return full || short ? out('keep', 'full') : out('lower', 'volume', -Math.min(most, -gap * 0.6));
  return out('keep', 'best');
}

const pc = v => (v * 100).toFixed(0) + '%', e1 = v => v.toFixed(1);
/** Does a lower price pay when nothing has been measured? Shops order the shoes their customers ask for, so there a lower price mostly gives money away. */
export const cheaper = (s, x = advice(s)) => !!x && trade(s) * CUT * (x.c.price - x.c.avc) / x.c.price > 1;

/** The advice in words: a title and the reason with its figures. */
export function words(s, x) {
  const c = x.c, num = x.el?.clear ? `One more pair adds about ${kr(x.mr)} in sales and costs ${kr(x.mc)}.` : '', one = x.el?.n === 1 ? ' It is measured from one price change only, so I may be wrong.' : '';
  const never = s.history.some(h => h.price !== c.list) ? 'It is long since we changed the price' : 'We have never changed the price';
  const T = {
    changed: ['The price has just changed', 'I want to see how customers react before I say anything about the next one.'],
    months: ['Give the price time', `Customers need time to get used to a new price, and the orders say little before that. I would keep this one for about half a year. We have had it for ${x.rest || c.months} ${(x.rest || c.months) === 1 ? 'month' : 'months'}.`],
    few: ['Too few orders to judge the price', `We sell about ${E.fmt(c.q)} pairs a month. A single customer more or less changes the picture, so any elasticity would be a guess.`],
    under: [`Raise the price to about ${kr(x.to)}`, `A pair brings in ${kr(c.price)} and costs ${kr(c.avc)} in goods and delivery. The price is under the average variable cost, so every pair we sell makes the loss larger. If the price can\u2019t go up, it is better not to sell.`],
    short: [`Raise the price to about ${kr(x.to)}`, `We turned away ${pc(c.missed)} of the orders and there is no room for more pairs now. A higher price loses only customers we can\u2019t serve anyway.`],
    up: [`Try ${kr(x.to)} for three months`, `${never}, so I don\u2019t know how sensitive customers are.${x.avg ? ` Similar shoes cost ${kr(x.avg)} on average.` : ''} A small change gives us a price elasticity to go by.`],
    unclear: ['The last price change says too little', 'Orders didn\u2019t follow the price, so something else mattered more. I would leave the price until it is time for a clear change.'],
    inelastic: [`Raise the price to about ${kr(x.to)}`, `Demand is inelastic, about ${e1(x.el?.e || 0)}. We lose a smaller share of the orders than we gain on the price, and we have fewer pairs to pay for.${one}`],
    value: [`Raise the price to about ${kr(x.to)}`, 'Customers find the shoes cheap for a name like ours, and most of our pairs go to shops, which order what their customers ask for. We should lose few orders on a higher price.'],
    margin: [`Raise the price to about ${kr(x.to)}`, `${num} The last pairs cost more than they bring, so we earn more by selling somewhat fewer at a higher price.${one}`],
    volume: [`Lower the price to about ${kr(x.to)}`, `${num} So more pairs at a lower price add to the profit, and we have room for them: we use ${pc(Math.min(1, c.use))} of what we can handle.${one}`],
    full: ['Keep the price until there is room', `${num} A lower price would pay off, but we can\u2019t handle more pairs now.`],
    usual: ['Keep the price', `We are ${pc(x.off)} dearer than similar shoes. ${x.need ? `But with ${pc(x.cut)} off we would have to sell ${pc(x.need)} more pairs to earn the same, and the competitors would soon follow us down.` : 'But at a lower price a pair would leave next to nothing.'}`],
    fair: ['Keep the price', `On paper a higher price would pay off. But customers already find the shoes dear for our reputation, and they remember it next time.`],
    best: ['Keep the price', `${num} They are close to each other, and that is where the profit is largest.`],
  }[x.by];
  const long = x.place === 'between' && !['under', 'changed'].includes(x.by) ? ` At ${kr(c.price)} a pair pays its own cost and a part of the fixed costs, but not all of the ${kr(c.atc)} it costs in total. That can be right for some months, not for years.` : '';
  const slow = x.steps ? ' I would go in steps, since customers remember what they are used to paying.' : '';
  return { title: T[0], why: T[1] + slow + long };
}
/** Is the sales manager ready to act? */
export const wants = (s, x = advice(s)) => x && ['raise', 'lower', 'try'].includes(x.act) && s.plan.price !== x.to && !After.failed(s, 'price', x.to, s.plan.price) ? x : null;

/** What it takes not to lose money this month, as the income statement will count it. Every pair in every country helps, and staff time in pairs that are only put in stock waits there until they are sold.
 * The customers are those of the last half year, so that the figure doesn't jump with the season from month to month.
 * need: pairs, null when a pair leaves nothing. fixed and avc: what there is to pay whatever is sold, and for each pair. */
export function even(s) {
  const c = costs(s), all = E.drop(s) === 'all', at = E.bought(s), goods = all ? E.dropPrice(at) : E.materialCost(at), ship = all ? E.dropSend(s) : S.choice(s, 'delivery').cost, shelf = E.shelfPrice(s), shop = r(s.plan.price * C.wholesaleShare), last = s.history[s.history.length - 1];
  const mix = last && Va.usual(s), on = mix?.on ?? 1, off = mix?.off || 0, groups = [], add = (n, price, avc) => { if (n > 0) groups.push({ n, price, avc }); }, wages = St.wages(s, 'workers'), o = s.accepted && s.offer || {}, least = o.id === 'prepay' ? o.min || 0 : 0, made = E.buys(s) ? 0 : Math.min(Math.max(s.plan.make, least), E.makes(s)), used = E.buys(s) ? 0 : Math.min(wages, made * E.labour(s)), come = Up.pairs(s).now, stock = s.units + come[0];
  // A pair costs what it says in the books: what is in stock already, mixed with what is made now
  const each = r(!all && stock > 0 ? (s.b.inventory + come[1] + used) / stock : goods + (made ? used / made : 0));
  if (on + off) { add(on, shelf, each + ship); add(off, shop, each); } else add(1, shelf, each + ship);
  for (const mk of Mk.open(s)) { if (s.plan.exit === mk.id) continue; const h = last?.abroad?.find(x => x.id === mk.id); if (!h?.sold) continue; const k = Mk.inKr(s, mk) / (h.shelf || Mk.inKr(s, mk)), rev = h.rev / h.sold * k; add(mix.abroad[mk.id] || h.sold, rev, each + h.sent / h.sold + h.back / h.sold + (h.duty + h.agent) / h.sold * k); }
  const n = sum(groups, x => x.n), price = sum(groups, x => x.n * x.price) / n, avc = sum(groups, x => x.n * x.avc) / n, l = s.history.slice(-3), bonus = l.length ? r(-sum(l, h => h.pl.bonus || 0) / l.length) : 0;
  // What an offer that has been accepted costs is known too: a large order at its own price, a stand, a fee, and material there is no room for
  const big = o.id === 'bulk' ? Math.min(o.units, E.within(s)) : 0, bigPrice = big ? o.price || 0 : 0, gives = big * (bigPrice - each);
  // In whole kronor, so that the sum on the page can be followed by hand: everything that is booked, without what the pairs in stock are worth when none is sold
  const held = all ? 0 : stock * each, whole = all ? 0 : s.b.inventory + come[1], gets = r(price - (all ? avc : avc - each)), fixed = Up.bill(s).reduce((a, x) => a + x.v, 0) + bonus + r(whole) - held, left = gets - (all ? 0 : each), more = left > 0 ? Math.max(big ? 0 : 1, Math.ceil((fixed - gives) / left)) : null; return { price, avc, fixed, left, need: more === null ? null : big + more, cover: more === null ? null : r(big * bigPrice + more * price), gets, each: all ? 0 : each, bonus, later: Up.pairs(s).v - (all ? 0 : r(come[1])), stock: all ? null : stock, big, bigPrice, sold: last ? Mk.all(last).sold : undefined, abroad: groups.length > 0 && !!last?.abroad?.length };
}
/** The whole cost of the month about to be closed, and how many pairs it takes for a profit. Fixed is every row of Up.bill(), variable is the pairs ordered or made times what each costs, and gets is what is left of the price when a pair has been sent.
    need: how many to sell for a profit before tax, as the income statement counts it. A pair from the stock was paid for earlier, but is a cost when it is sold, and one that isn't sold is no cost yet.
    steps: how the total becomes what those pairs have to pay for, [name, pairs, kronor]. They add up to costs, and need x gets is at least that. */
export function plan(s) {
  const list = Up.bill(s), fixed = list.reduce((a, x) => a + x.v, 0), made = Up.pairs(s), all = fixed + made.v, y = even(s), { gets, need, big, stock } = y, steps = [], left = stock === null || need === null ? null : stock - need;
  if (need !== null) { if (y.bonus) steps.push(['bonus', 0, y.bonus]); if (y.later) steps.push(['later', made.n - (stock === null ? 0 : made.now[0]), -y.later]); if (stock !== null) { if (s.units) steps.push(['had', s.units, s.b.inventory]); if (left) steps.push([left > 0 ? 'left' : 'lack', Math.abs(left), -left * y.each]); } if (big) steps.push(['big', big, -big * y.bigPrice]); }
  return { list, fixed, made, vary: made.v, all, gets, need, big, each: y.each, steps, costs: all + steps.reduce((a, x) => a + x[2], 0), have: stock, left };
}
