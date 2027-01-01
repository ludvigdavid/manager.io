// FP&A's monthly email (the analyst until 0.75): what stood out in the closed months and why, across the whole company. Only what the books and the company's own figures show.
// Explains and never decides. The months ahead are in fpa.js. insights() is pure, note() remembers what has been told so that nothing is repeated.
import * as Gr from './growth.js';
import * as B from './budget.js';
import * as Cr from './credit.js';
import * as Fp from './fpa.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Y from './economy.js';
import * as Mk from './markets.js';
import * as Ads from './ads.js';
import * as Eco from './economics.js';
import * as Sh from './stores.js';

const A = C.analyst, lab = m => E.monthName(m).slice(0, 3), r = Math.round, kr = n => E.fmt(r(n)) + '\u00a0kr', pairs = n => `${E.fmt(r(n))} ${r(n) === 1 ? 'pair' : 'pairs'}`, pct = v => r(v) + '%', name = m => E.monthName(m), about = n => kr(Math.abs(n) >= 20000 ? r(n / 1000) * 1000 : r(n / 100) * 100);
const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), mean = (l, f) => l.length ? sum(l, f) / l.length : 0, inText = t => t.charAt(0).toLowerCase() + t.slice(1), way = v => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + kr(Math.abs(v)), list = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0];
const LINK = { growth: ['Revenue month by month', 'toreports', 'growth'], result: ['Income statement', 'toreports', 'pl'], cash: ['Cash flow statement', 'toreports', 'cf'], demand: ['Demand over time', 'detail', 'volume'], price: ['Pricing tools', 'tool', 'price'], costs: ['Costs and break-even', 'tool', 'costs'], ads: ['Results from the ads', 'detail', 'ads'], customers: ['Your customers', 'detail', 'customers'], stock: ['In stock', 'detail', 'stock'], stores: ['Stores', 'stores', ''], dupont: ['DuPont formula', 'dupont', '0'], team: ['Sales team', 'edit', 'reps'] };

/** An average month of some closed months, at home: what a pair brings in, what it costs, and the costs that stay the same. */
function month(l) {
  const of = k => mean(l, h => Mk.home(h.pl)[k] || 0), sold = mean(l, h => h.sold), rev = of('revenue'), direct = -of('material') - of('shipping'), pre = mean(l, h => h.pl.pretax - (h.pl.odd || 0));
  return { sold, rev, direct, pre, ads: -of('marketing'), work: -of('idle') - of('making'), once: -mean(l, h => (h.pl.other || 0) + (h.pl.disposal || 0) + (h.pl.impairment || 0) + (h.pl.shares || 0) + (h.pl.design || 0) - (h.pl.odd || 0)), staff: -of('salesStaff') - of('service') - of('admin') - of('bonus'), each: sold ? rev / sold : 0, cost: sold ? direct / sold : 0, left: sold ? (rev - direct) / sold : 0, abroad: mean(l, h => sum(h.abroad || [], x => x.left)) };
}
const season = h => Y.seasonOf(h.m, h.want ? Math.min(1, h.wholesale / Math.max(1, h.sold)) : 0), calm = l => mean(l, h => h.want / season(h)); // orders as in a month with an ordinary season
/** One month that stands out from the ones before it, and what weighed most. Null for an ordinary month. */
export function stands(s, i) {
  const l = s.history, h = l[i], p = l[i - 1], six = l.slice(Math.max(0, i - 6), i); if (six.length < 3) return null; const d = h.pl.pretax - p.pl.pretax; if (Math.abs(d) < mean(six, x => Math.abs(x.pl.pretax)) * 0.6 || Math.abs(d) < 10000) return null;
  const x = LOOK.profit({ s, h, p }), t = x?.chart.rows.filter(y => y[1] * d > 0)[0]; return t ? { d, name: t[0], v: t[1] } : null;
}
const spent = h => sum(h.ads || [], x => x.spend);

/** Each looks at one thing. worth: what it means in kronor a month, which decides whether it stands out. rest: months before the same thing may be told again.
    sig: for how something is, rather than what has happened: told again only when this figure has moved by a quarter, or after a year. */
const LOOK = {
  // What moved the profit since the month before, in parts that add up
  profit({ s, h, p }) {
    if (!p || !p.sold && !h.sold) return; const a = month([p]), b = month([h]), d = b.pre - a.pre, unit = a.sold ? a.left : b.left, n = b.sold - a.sold, both = a.sold && b.sold ? b.sold : 0;
    const parts = [[n > 0 ? 'More pairs sold' : 'Fewer pairs sold', n * unit], [b.each > a.each ? 'More paid for each pair' : 'Less paid for each pair', (b.each - a.each) * both], [b.cost < a.cost ? 'Cheaper shoes and delivery' : 'Dearer shoes and delivery', (a.cost - b.cost) * both], [b.ads > a.ads ? 'More spent on ads' : 'Less spent on ads', a.ads - b.ads], [b.staff > a.staff ? 'Higher costs for sales staff and office' : 'Lower costs for sales staff and office', a.staff - b.staff], ['Wages in production', a.work - b.work], ['Invoices shops never paid', (h.pl.losses || 0) - (p.pl.losses || 0)], ['One-off costs and new models', a.once - b.once], ['Other countries', b.abroad - a.abroad]];
    parts.push(['Everything else', d - sum(parts, x => x[1])]); const big = parts.filter(x => Math.abs(x[1]) > Math.max(500, Math.abs(d) * 0.03)).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])), most = big.find(x => x[1] * d > 0 && x[0] !== 'Everything else'), back = big.find(x => x[1] * d < 0 && Math.abs(x[1]) > Math.abs(d) * 0.25); if (!most || !big.length) return;
    const usual = Y.seasonOf(h.m) / Y.seasonOf(p.m) - 1, tide = /pairs sold/.test(most[0]) && Math.abs(usual) > 0.05 && usual * n > 0;
    return { worth: Math.abs(d), title: `Profit ${d > 0 ? 'rose' : 'fell'} by ${about(Math.abs(d))}`, text: `It went from ${kr(a.pre)} in ${name(p.m)} to ${kr(b.pre)} before tax. Most of it: ${inText(most[0])}, ${way(r(most[1] / 100) * 100)}.${back ? ` ${back[0]} pulled the other way with ${way(r(back[1] / 100) * 100)}.` : ''}${tide ? ` ${name(h.m)} is usually ${usual > 0 ? 'stronger' : 'weaker'} than ${name(p.m)} in the trade, by about ${pct(Math.abs(usual) * 100)}, so a part of this is the season.` : ''}${most[0] === 'Wages in production' ? ' Wages follow the pairs into stock, and become a cost when the pairs are sold or when there is nothing to make.' : ''}`, rows: [['Profit in ' + name(p.m), kr(a.pre)], ...big.map(x => [x[0], way(x[1])]), ...(x => Math.abs(x) >= 1 ? [['Small things', way(x)]] : [])(d - sum(big, y => y[1])), ['Profit in ' + name(h.m), kr(b.pre)]], link: LINK.result, rest: 2, chart: { k: 'steps', from: [name(p.m), r(a.pre)], rows: [...big.slice(0, 5).map(x => [x[0], r(x[1])]), ...(x => Math.abs(x) >= 1 ? [['The rest', r(x)]] : [])(d - sum(big.slice(0, 5), y => y[1]))], to: [name(h.m), r(b.pre)] } };
  },
  // The same month a year ago, where the season is the same
  // Sales over three months against the same months last year, when that has turned
  course({ s }) {
    const x = Gr.turn(s); if (!x) return null; const w = Gr.words(x);
    return { worth: Math.abs(x.rev - x.old) / 3, rest: 9, title: w.title.replace('Our', 'The company\u2019s'), text: w.text.replace('we sold', 'the company sold').replace('what we get', 'what the company gets').replace('We also turned', 'The company also turned'), rows: [['Three months', `${kr(x.old)} \u2192 ${kr(x.rev)}`], ['Pairs', `${x.sold < 0 ? '\u2212' : '+'}${pct(Math.abs(x.sold))}`], ['Sales for each pair', `${x.each < 0 ? '\u2212' : '+'}${pct(Math.abs(x.each))}`]], link: LINK.growth, chart: { k: 'kr', t: 'Sales over three months', data: [5, 4, 3, 2, 1, 0].map(q => s.history.slice(s.history.length - 3 - q * 3, s.history.length - q * 3)).filter(l => l.length === 3).map((l, i, o) => ({ x: lab(l[2].m), y: sum(l, h => h.pl.revenue), ...(i === o.length - 1 || i === o.length - 5 ? { on: 1 } : {}) })) } };
  },
  // Three times a year and when it closes: the result against the budget, in the parts that made the difference
  budget({ s, h }) {
    if (h.m % 3 !== 2) return; const x = Fp.gap(s, h.m - h.m % 12, h.m); if (!x || !x.show.length || Math.abs(x.d) < Math.max(2000, Math.abs(x.budget) * 0.05)) return; const t = x.show.find(y => y.v * x.d > 0) || x.show[0], n = h.m - x.from + 1, F = { pairs: v => E.fmt(r(v)) + ' pairs', kr };
    return { key: 'budget-' + h.m, worth: Math.abs(x.d) / n, title: `${about(Math.abs(x.d))} ${x.d < 0 ? 'below' : 'above'} the budget so far`, text: `The budget said ${kr(x.budget)} before tax for ${n > 1 ? `${n} months` : 'the month'}, and the result is ${kr(x.result)}. What weighed most is ${inText(t.t)}: ${F[t.unit](t.now)}, and the budget counted on ${F[t.unit](t.was)}.`, rows: x.parts.map(y => [y.t, way(y.v)]), link: ['Result against budget', 'togap', ''], rest: 99, chart: { k: 'steps', from: ['Budget', r(x.budget)], rows: [...x.show.map(y => [y.t, r(y.v)]), ...(Math.abs(x.rest) >= 1 ? [['The rest', r(x.rest)]] : [])], to: ['Result', r(x.result)] } };
  },
  year({ s, h }) {
    const o = s.history[s.history.length - 13]; if (!o || !o.sold) return; const a = month([o]), b = month([h]), up = b.rev / a.rev - 1, fixed = x => x.rev - x.direct - x.pre, d = b.pre - a.pre, grew = fixed(b) - fixed(a);
    return { worth: Math.abs(d) * 0.7, title: `${pct(Math.abs(up * 100))} ${up >= 0 ? 'more' : 'less'} sales than last ${name(h.m)}`, text: `The season is the same, so this says more than last month does. Sales went from ${kr(a.rev)} to ${kr(b.rev)}, and profit before tax from ${kr(a.pre)} to ${kr(b.pre)}. ${up > 0 && d < 0 ? `The company is larger but earns less: the fixed costs are ${kr(grew)} higher a month, and each pair leaves ${kr(b.left)} against ${kr(a.left)}.` : `A pair leaves ${kr(b.left)} after shoes and delivery, against ${kr(a.left)} then.`}`, rows: [['Sales then and now', `${kr(a.rev)} \u2192 ${kr(b.rev)}`], ['Pairs sold', `${E.fmt(a.sold)} \u2192 ${E.fmt(b.sold)}`], ['Left on a pair', `${kr(a.left)} \u2192 ${kr(b.left)}`], ['Fixed costs', `${kr(fixed(a))} \u2192 ${kr(fixed(b))}`], ['Profit before tax', `${kr(a.pre)} \u2192 ${kr(b.pre)}`]], link: LINK.result, rest: 5 };
  },
  // Orders up or down when the season is taken away, and what changed at the same time
  orders({ h, p, now }) {
    if (!p || p.want < 25 || !h.want) return; const a = p.want / season(p), b = h.want / season(h), up = b / a - 1, raw = h.want / p.want - 1; if (Math.abs(up) < 0.12) return; const same = [], add = (ok, t) => ok && same.push(t), ad = spent(h) - spent(p);
    add(h.shelf * up < p.shelf * up && Math.abs(h.shelf / p.shelf - 1) > 0.02, `the price went from ${kr(p.shelf)} to ${kr(h.shelf)}`); add(ad * up > 0 && Math.abs(ad) > spent(p) * 0.15 + 1000, `you spent ${kr(Math.abs(ad))} ${ad > 0 ? 'more' : 'less'} on ads`); add((h.fresh - p.fresh) * up > 0.02, up > 0 ? 'a new model came out' : 'the model got older'); add((h.aware - p.aware) * up > 0 && Math.abs(h.aware - p.aware) >= 3, `${h.aware} of 100 know the brand, against ${p.aware}`); add(((h.deals || 0) - (p.deals || 0)) * up > p.want * 0.05, up > 0 ? 'more went to stores you have agreements with' : 'less went to stores you have agreements with'); add((h.again - p.again) * up > p.want * 0.05, `${up > 0 ? 'more' : 'fewer'} customers came back`); add(p.missed > p.want * 0.1 && up < 0, `many left without shoes in ${name(p.m)}`); add(((h.climate || 1) - (p.climate || 1)) * up > 0.02, up > 0 ? 'households spend more' : 'households hold on to their money');
    return { worth: Math.abs(b - a) * Math.max(0, now.left) * season(h), title: `Orders ${up > 0 ? 'rose' : 'fell'} more than the season explains`, text: `${pairs(h.want)} were ordered, ${pct(Math.abs(raw * 100))} ${raw >= 0 ? 'more' : 'fewer'} than in ${name(p.m)}. With the season taken away it is ${pct(Math.abs(up * 100))} ${up > 0 ? 'more' : 'fewer'}. ${same.length ? `At the same time ${list(same.slice(0, 3))}.` : 'The price, the ads and the model were the same, so the reason lies with the customers, the competitors or chance.'}`, rows: [['Ordered in ' + name(p.m), pairs(p.want)], ['Ordered in ' + name(h.m), pairs(h.want)], ['With the season taken away', `${up > 0 ? '+' : '\u2212'}${pct(Math.abs(up * 100))}`]], link: LINK.demand, rest: 3 };
  },
  // Three months or more after a new price: what it did to the orders and to what is left
  price({ s, h }) {
    const l = s.history, n = l.length; let k = n - 1; while (k > 0 && l[k - 1].price === h.price) k--; const after = l.slice(k), before = l.slice(Math.max(0, k - 3), k); if (k < 1 || after.length < 3 || after.length > 5 || before.length < 2 || new Set([...after, ...before].map(x => x.quality)).size > 1 || before.some(x => x.price !== before[0].price || x.want < 10)) return;
    const a = calm(before), b = calm(after), x = month(before), y = month(after), was = a * x.left, now = b * y.left, d = now - was, up = h.price / before[0].price - 1, move = b / a - 1; if (Math.abs(up) < 0.02) return; const e = move / up;
    return { key: 'price-' + l[k].m, worth: Math.max(Math.abs(d), was * 0.06), title: `What the ${up > 0 ? 'higher' : 'lower'} price did`, text: `The price went from ${kr(before[0].price)} to ${kr(h.price)} in ${name(l[k].m)}. Since then orders have been ${pct(Math.abs(move * 100))} ${move < 0 ? 'lower' : 'higher'}, with the season taken away, and each pair leaves ${kr(Math.abs(y.left - x.left))} ${y.left > x.left ? 'more' : 'less'}. Together that is about ${about(Math.abs(d))} ${d > 0 ? 'more' : 'less'} a month before the fixed costs. ${move * up < 0 ? Math.abs(e) > 1 ? 'Customers reacted strongly: the orders moved more than the price.' : 'Customers reacted mildly: the orders moved less than the price.' : 'The orders moved the same way as the price, so something else weighed more.'}`, rows: [['Orders a month, same season', `${E.fmt(r(a))} \u2192 ${E.fmt(r(b))}`], ['Left on a pair', `${kr(x.left)} \u2192 ${kr(y.left)}`], ['Left before fixed costs', `${kr(was)} \u2192 ${kr(now)}`]], link: LINK.price, rest: 99, chart: { k: 'pairs', t: 'Orders a month, with the season taken away', data: [...before.map(x => ({ x: lab(x.m), y: r(x.want / season(x)) })), ...after.map(x => ({ x: lab(x.m), y: r(x.want / season(x)), on: 1 }))] } };
  },
  // Where a pair leaves most once each way of selling has paid for itself
  ways({ l3 }) {
    const on = sum(l3, h => h.online), shop = sum(l3, h => h.wholesale); if (l3.length < 3 || on < 60 || shop < 60) return; const of = k => sum(l3, h => Mk.home(h.pl)[k] || 0), goods = -of('material') / (on + shop), a = (of('online') + of('shipping') + of('marketing')) / on - goods, b = (of('wholesale') + of('salesStaff')) / shop - goods, gap = Math.abs(a - b), low = Math.min(a, b);
    return { sig: gap, worth: Math.max(gap * Math.min(on, shop) / 3 * 0.35, low < 0 ? -low * (a < b ? on : shop) / 3 : 0), title: a > b ? 'A pair sold online leaves more than one sold to shops' : 'A pair sold to shops leaves more than one sold online', text: `Online, ${kr(a)} is left of each pair after the shoes, delivery and ads. In the shops it is ${kr(b)}, after the shoes and the sales team. ${low < 0 ? `So ${a < b ? 'the online sales don\u2019t' : 'the shops don\u2019t'} carry their own costs right now.` : 'Both pay for themselves.'}${a < b ? ' A part of the ads also makes the shops\u2019 customers ask for you, so the gap is smaller than it looks.' : ''}`, rows: [['Pairs online, three months', E.fmt(on)], ['Left on a pair online', kr(a)], ['Pairs to shops, three months', E.fmt(shop)], ['Left on a pair to shops', kr(b)]], link: LINK.result, rest: 6 };
  },
  // What the latest change in ad spend gave: the last kronor against all of them
  ads({ s, l3, now }) {
    const b4 = s.history.slice(-6, -3); if (b4.length < 3) return; const x = Ads.sum(b4), y = Ads.sum(l3), more = (y.clickSpend - x.clickSpend) / 3, a = mean(b4, h => (h.adsWant || 0) / season(h)), b = mean(l3, h => (h.adsWant || 0) / season(h)); if (!x.clickSpend || Math.abs(more) < x.clickSpend / 3 * 0.2 || y.orders < 15) return; const got = b - a, all = y.clickSpend / y.orders, last = got * more > 0 ? more / got : null, gain = got * now.left - more;
    return { worth: Math.abs(gain), title: more > 0 ? 'What the extra ad money gave' : 'What the smaller ad budget did', text: `You spend ${kr(Math.abs(more))} ${more > 0 ? 'more' : 'less'} a month on ads that can be clicked than three months ago, and get ${pairs(Math.abs(got))} ${got >= 0 ? 'more' : 'fewer'} from them, with the season taken away. ${last === null ? more > 0 ? 'So the extra money hasn\u2019t brought in more orders.' : 'So the money you saved wasn\u2019t what brought the orders.' : `${more > 0 ? 'Each extra order cost' : 'Each order you gave up would have cost'} ${kr(last)}, while all of them cost ${kr(all)} on average. A pair leaves ${kr(now.left)} before the ads.`}`, rows: [['Spent a month', `${kr(x.clickSpend / 3)} \u2192 ${kr(y.clickSpend / 3)}`], ['Orders from ads, same season', `${E.fmt(r(a))} \u2192 ${E.fmt(r(b))}`], ['Cost of an order on average', kr(all)], ...(last === null ? [] : [['Cost of the last orders', kr(last)]]), ['Left on a pair before ads', kr(now.left)]], link: LINK.ads, rest: 4, ...(last > 0 && last < all * 6 ? { chart: { k: 'kr', t: 'What an order cost in ads', data: [{ x: 'All orders', y: r(all) }, { x: more > 0 ? 'The extra ones' : 'The last ones', y: r(last), on: 1 }], ...(now.left > 0 ? { line: ['Left on a pair', r(now.left)] } : {}) } } : {}) };
  },
  // The best and the worst channel
  channels({ l3, now }) {
    const l = C.channels.filter(c => c.ctr).map(c => ({ c, t: Ads.sum(l3, c.id) })).filter(x => x.t.spend > 3000 && x.t.orders > 4); if (l3.length < 3 || l.length < 2) return; const each = x => x.t.spend / x.t.orders, o = l.sort((a, b) => each(a) - each(b)), a = o[0], b = o[o.length - 1]; if (each(b) < each(a) * 1.35) return;
    return { sig: each(b) / each(a), worth: (each(b) - each(a)) * b.t.orders / 3 * 0.6, title: `An order costs ${(each(b) / each(a)).toFixed(1)} times more from ${inText(b.c.name)}`, text: `Over three months an order from ${inText(a.c.name)} cost ${kr(each(a))}, and one from ${inText(b.c.name)} ${kr(each(b))}. A pair leaves ${kr(now.left)} before the ads${each(b) > now.left ? each(a) > now.left ? ', so neither pays with the first order' : `, so only ${inText(a.c.name)} pay${/s$/.test(a.c.name) ? '' : 's'} with the first order` : ', so both pay with the first order'}.`, rows: o.map(x => [x.c.name, `${kr(each(x))} an order`]), link: LINK.ads, rest: 6 };
  },
  // Returning customers, and what one is worth over time
  customers({ l3, now }) {
    const l = l3.filter(h => h.base !== undefined), on = sum(l, h => h.online), again = sum(l, h => h.again), lost = sum(l, h => h.lost), won = on - again, ads = sum(l, h => -(Mk.home(h.pl).marketing || 0)); if (l.length < 3 || won < 40 || again < 15 || lost < 5 || !(now.left > 0)) return; const buys = 1 + Math.min(6, again / lost), win = ads / won, part = again / on * 100;
    return { sig: buys * now.left / win, worth: Math.abs(buys * now.left - win) * won / 3 * 0.2, title: buys * now.left > win ? win > now.left ? 'New customers only pay when they come back' : 'Every new customer pays for the ads' : 'A new customer costs more than they leave', text: `${pct(part)} of the pairs sold online went to people who had bought before, and they come without ads. At this pace a customer buys about ${E.dec(buys)} pairs before they stop, which leaves ${kr(buys * now.left)}. Winning one cost ${kr(win)} in ads.${win > now.left && buys * now.left > win ? ` The first pair alone leaves ${kr(now.left)}, so the rest is earned on those who return.` : ''}`, rows: [['Pairs to returning customers', pct(part)], ['Pairs for each customer', E.dec(buys)], ['Left on a customer', kr(buys * now.left)], ['Ads for each new customer', kr(win)]], link: LINK.customers, rest: 6 };
  },
  // How far the company is from a loss
  even({ l3 }) {
    const x = month(l3), fixed = x.rev - x.direct - x.pre + x.abroad; if (l3.length < 3 || x.sold < 30 || x.left <= 0) return; const need = fixed / x.left, room = 1 - need / x.sold;
    return { sig: x.sold / need, worth: Math.abs(x.pre) * 0.3 + (Math.abs(room) < 0.12 ? x.rev * 0.04 : 0), title: room > 0 ? `You sell ${pct((x.sold / need - 1) * 100)} more than it takes to break even` : `It took ${pairs(need)} a month to break even`, text: `The fixed costs were ${kr(fixed)} a month over the last three months, and each pair left ${kr(x.left)}. That takes ${pairs(need)} a month, and you sold ${E.fmt(r(x.sold))}. ${room > 0 ? `Everything above that is profit, so the last ${pairs(x.sold - need)} earned all of it.` : `The ${pairs(need - x.sold)} that are missing are the whole loss.`}`, rows: [['Fixed costs a month', kr(fixed)], ['Left on a pair', kr(x.left)], ['Break-even', pairs(need)], ['Sold a month', pairs(x.sold)]], link: LINK.costs, rest: 6 };
  },
  // Fixed costs against sales, half a year apart or a year when there is one
  fixed({ s, l3 }) {
    const n = s.history.length, back = n >= 15 ? 12 : 0; if (!back) return; const old = s.history.slice(n - 3 - back, n - back), a = month(old), b = month(l3), f = x => x.rev - x.direct - x.pre, up = f(b) / f(a) - 1, more = b.rev / a.rev - 1, extra = f(b) - f(a) * (1 + more); if (!a.sold || Math.abs(up - more) < 0.1) return;
    const G = [['Staff in production', ['making', 'idle']], ['Sales team', ['salesStaff']], ['Customer service', ['service']], ['Management and office', ['admin', 'bonus']], ['Marketing', ['marketing']], ['Premises', ['rent', 'lineRent']], ['Interest', ['interest']], ['Wear on equipment', ['depreciation']], ['Design of new models', ['design']]].map(([t, k]) => [t, mean(l3, h => -sum(k, q => h.pl[q] || 0)) - mean(old, h => -sum(k, q => h.pl[q] || 0))]).sort((x, y) => (y[1] - x[1]) * Math.sign(f(b) - f(a)));
    return { worth: Math.abs(extra), title: up > more ? 'The fixed costs have grown faster than sales' : 'The fixed costs are spread over more sales', text: `Compared with the same three months last year, the fixed costs are ${pct(Math.abs(up * 100))} ${up >= 0 ? 'higher' : 'lower'} and sales ${pct(Math.abs(more * 100))} ${more >= 0 ? 'higher' : 'lower'}. For each pair sold they went from ${kr(f(a) / a.sold)} to ${kr(b.sold ? f(b) / b.sold : 0)}. ${Math.abs(G[0][1]) > 1000 ? `${G[0][0]} changed the most, by ${way(G[0][1])} a month.` : ''}`, rows: [['Fixed costs a month', `${kr(f(a))} \u2192 ${kr(f(b))}`], ...G.filter(x => Math.abs(x[1]) > 1000).slice(0, 3).map(x => [x[0], way(x[1])]), ['Sales a month', `${kr(a.rev)} \u2192 ${kr(b.rev)}`]], link: LINK.costs, rest: 8 };
  },
  // Profit and money in the account are two things
  cash({ l3 }) {
    if (l3.length < 3) return; const net = sum(l3, h => h.pl.net), cash = l3[2].b.cash - l3[0].open.cash, gap = cash - net; if (Math.abs(gap) < Math.abs(net) * 0.4) return; const why = E.bridge(E.sum(l3)).slice(1).filter(x => x[1] * gap > 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), t = why[0]; if (!t) return;
    return { worth: Math.abs(gap) / 3 * 0.35, title: gap < 0 ? 'The profit hasn\u2019t reached the account' : 'More money came in than you earned', text: `Over three months the net profit was ${kr(net)}, while the account ${cash >= 0 ? 'grew' : 'shrank'} by ${kr(Math.abs(cash))}. The largest reason for the gap is ${inText(t[0])}, ${way(t[1])}. Profit counts a sale when the shoes leave, cash when somebody pays.`, rows: [['Net profit', kr(net)], ...why.slice(0, 3).map(x => [x[0], way(x[1])]), ['Change in the account', way(cash)]], link: LINK.cash, rest: 5 };
  },
  // How long the money is tied up
  cycle({ l3 }) {
    if (l3.length < 3) return; const cost = -sum(l3, h => (h.pl.material || 0) + (h.pl.making || 0)) / 90, rev = sum(l3, h => h.pl.revenue) / 90, b = k => mean(l3, h => h.b[k] || 0); if (cost <= 0 || rev <= 0) return; const st = b('inventory') / cost, re = b('receivables') / rev, pa = b('payables') / cost, d = st + re - pa, tied = b('inventory') + b('receivables') - b('payables');
    return { sig: d, worth: Math.abs(tied) * 0.02 + (d > 60 ? rev * 1.2 : 0), title: d > 0 ? `A krona spent on shoes is back after ${r(d)} days` : 'Customers pay before you pay for the shoes', text: `The shoes stand in stock for about ${r(st)} days, and customers take ${r(re)} days to pay. You pay your own bills after ${r(pa)}. ${d > 0 ? `So ${kr(tied)} of the company\u2019s money is tied up all the time, and more when you sell more.` : 'So growing brings money in before it goes out.'}`, rows: [['Days in stock', r(st)], ['Days until customers pay', r(re)], ['Days until you pay', r(pa)], ['Tied up', kr(tied)]], link: LINK.stock, rest: 10 };
  },
  // Orders that couldn't be delivered
  missed({ h, now }) {
    const a = Mk.all(h), v = a.missed * Math.max(0, now.left); if (a.missed < a.want * 0.06 || a.missed < 12) return; const back = Math.max(0, h.again ? h.again / Math.max(1, h.online) : 0);
    return { worth: v, title: `${pairs(a.missed)} were ordered but not delivered`, text: `That is ${pct(a.missed / a.want * 100)} of the orders in ${name(h.m)}. ${now.left > 0 ? `Each pair leaves ${kr(now.left)}, so about ${about(v)} of profit went to somebody else.` : 'With today\u2019s costs a pair leaves nothing, so the profit didn\u2019t suffer.'} ${h.units ? `${pairs(h.units)} were in stock when the month ended.` : 'The shelves were empty when the month ended.'}${back > 0.1 ? ' Some of them were customers who had bought before.' : ''}`, rows: [['Ordered', pairs(a.want)], ['Delivered', pairs(a.sold)], ['Left on a pair', kr(now.left)], ['Profit missed', about(v)]], link: LINK.stock, rest: 3 };
  },
  // Return on equity, taken apart
  dupont({ s }) {
    const d = Eco.dupont(s); if (!d?.then || Math.abs(d.change) < 3 || Math.abs(d.now.roe) > 120 || Math.abs(d.then.roe) > 120) return; const T = { margin: ['the margin', v => pct1(v)], turnover: ['how fast the assets are turned over', v => v.toFixed(1) + ' times'], lever: ['how much is paid for with others\u2019 money', v => v.toFixed(1) + ' times'] }, m = d.most, pct1 = v => E.dec(v) + '%';
    return { worth: Math.abs(d.change) / 100 * Math.max(0, E.equity(s)) / 12, title: `Return on equity went from ${pct1(d.then.roe)} to ${pct1(d.now.roe)}`, text: `That is over ${d.back === 12 ? 'a year' : 'three months'}. Taken apart, most of it comes from ${T[m][0]}, which went from ${T[m][1](d.then[m])} to ${T[m][1](d.now[m])}.${m === 'lever' && d.change > 0 ? ' A return that comes from debt also falls faster in a bad year.' : ''}`, rows: [['Margin', `${pct1(d.then.margin)} \u2192 ${pct1(d.now.margin)}`], ['Asset turnover', `${d.then.turnover.toFixed(1)} \u2192 ${d.now.turnover.toFixed(1)}`], ['Equity multiplier', `${d.then.lever.toFixed(1)} \u2192 ${d.now.lever.toFixed(1)}`]], link: LINK.dupont, rest: 8 };
  },
  // One customer that means a lot
  store({ l3 }) {
    const by = {}; for (const h of l3) for (const x of h.stores || []) by[x.id] = (by[x.id] || 0) + x.rev; const [id, v] = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || [], rev = sum(l3, h => h.pl.revenue); if (!v || v < rev * 0.25) return; const n = Sh.info(id).name;
    return { sig: v / rev, worth: v / 3 * 0.15, title: `${n} stands for ${pct(v / rev * 100)} of your sales`, text: `They bought for ${kr(v)} in the last three months. One customer of that size gives steady orders, and a large hole on the day they leave.`, rows: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => [Sh.info(x[0]).name, kr(x[1])]), link: LINK.stores, rest: 9 };
  },
  // What each country leaves against home
  abroad({ s, now }) {
    const l = Mk.open(s).map(m => { const x = Mk.past(s, m.id).slice(-3), sold = sum(x, y => y.sold); return { id: m.id, n: Mk.info(m.id).name, sold, left: sum(x, y => y.left), all: x.length }; }).filter(x => x.all === 3 && x.sold > 20); if (!l.length) return; const b = l.sort((a, c) => a.left - c.left)[0], best = l[l.length - 1], x = Math.abs(b.left) > Math.abs(best.left) ? b : best;
    return { sig: x.left, worth: Math.abs(x.left) / 3, title: `${x.n} ${x.left > 0 ? 'adds to the profit' : 'costs more than it brings in'}`, text: `${pairs(x.sold)} sold there in three months left ${kr(x.left)} after everything that belongs to the country, or ${kr(x.left / x.sold)} a pair. At home a pair leaves ${kr(now.left)} before the ads and the fixed costs.`, rows: l.map(y => [y.n, `${kr(y.left)} in three months`]), link: [x.n, 'country', x.id], rest: 6 };
  },
  // Paid time that wasn't used
  staff({ l3, now }) {
    const idle = mean(l3, h => -(h.pl.idle || 0)), pay = mean(l3, h => -(h.pl.idle || 0) - (h.pl.making || 0)); if (l3.length < 3 || pay <= 0 || idle < pay * 0.15) return;
    return { sig: idle / pay, worth: idle, title: `${pct(idle / pay * 100)} of the production wages went to unused time`, text: `The production staff cost ${kr(pay)} a month, and ${kr(idle)} of it was for time when there was nothing to make. Spread over the pairs you sold, that is ${kr(now.sold ? idle / now.sold : 0)} each.`, rows: [['Wages in production', kr(pay)], ['Unused time', kr(idle)], ['For each pair sold', kr(now.sold ? idle / now.sold : 0)]], link: ['Production staff', 'edit', 'workers'], rest: 5 };
  },
  // What satisfied customers say, when it has moved
  mood({ s, h, now }) {
    const o = s.history[s.history.length - 4]; if (!o?.parts || !h.parts) return; const d = h.sat - o.sat; if (Math.abs(d) < 6) return; const was = Object.fromEntries(o.parts), l = h.parts.map(x => [x[0], x[1] - (was[x[0]] || 0), x[1]]).sort((a, b) => (b[1] - a[1]) * Math.sign(d)), t = l[0]; if (t[1] * d <= 0) return;
    return { worth: now.rev * 0.004 * Math.abs(d), title: `Customers are ${d > 0 ? 'more' : 'less'} satisfied than three months ago`, text: `Satisfaction went from ${r(o.sat)} to ${r(h.sat)} of 100. What moved it most is ${inText(t[0])}. It shows later in how many come back, and in the reputation.`, rows: h.parts.map(x => [x[0], (x[1] > 0 ? '+' : x[1] < 0 ? '\u2212' : '') + Math.abs(r(x[1]))]), link: LINK.customers, rest: 5 };
  },
  // What the loans take
  loan({ l3, now }) {
    const i = mean(l3, h => -h.pl.interest), e = mean(l3, h => h.pl.ebit); if (l3.length < 3 || i < 1500 || e > 0 && i < e * 0.2) return;
    return { sig: i, worth: i, title: e > 0 ? `${pct(i / e * 100)} of what the business earned went to interest` : 'The loans cost money the business didn\u2019t earn', text: `The loans cost ${kr(i)} a month. Before interest the business ${e > 0 ? `earned ${kr(e)}` : `lost ${kr(-e)}`}.${now.left > 0 ? ` It takes ${pairs(i / now.left)} a month to pay for them.` : ''}`, rows: [['Operating profit a month', kr(e)], ['Interest a month', kr(i)]], link: ['Bank loan', 'edit', 'loan'], rest: 8 };
  },
  // The best month so far
  record({ s, h }) {
    const l = s.history.slice(0, -1), top = Math.max(...l.map(x => x.pl.pretax)); if (l.length < 6 || h.pl.pretax <= 0 || h.pl.pretax <= top) return; const o = l.find(x => x.pl.pretax === top);
    return { worth: (h.pl.pretax - Math.max(0, top)) * 0.4, title: `${name(h.m)} was the best month so far`, text: `Profit before tax was ${kr(h.pl.pretax)}. The best until now was ${name(o.m)} ${E.calendar(o.m)}, with ${kr(top)}.`, rows: [['Pairs sold', `${E.fmt(Mk.all(o).sold)} \u2192 ${E.fmt(Mk.all(h).sold)}`], ['Sales', `${kr(o.pl.revenue)} \u2192 ${kr(h.pl.revenue)}`], ['Profit before tax', `${kr(top)} \u2192 ${kr(h.pl.pretax)}`]], link: LINK.result, rest: 4 };
  },
};
/** Months the analyst has worked. The first ones go to getting to know the books. */
export const months = s => s.analyst ? s.month - s.analyst.start : 0;
/** What stands out in the latest closed month, the most important first. */
export function insights(s, told = {}) {
  const h = s.history[s.history.length - 1]; if (!h || !s.analyst) return [];
  const l3 = s.history.slice(-3), x = { s, h, p: s.history[s.history.length - 2], l3, now: month(l3) }, said = s.analyst.said || {}, bar = Math.max(A.bar[0], mean(l3, y => y.pl.revenue) * A.bar[1]);
  const all = Object.entries(LOOK).map(([k, f]) => { const y = f(x); return y && { id: k, ...y }; }).filter(y => y && Number.isFinite(y.worth) && y.worth >= bar);
  told.n = all.length;
  // The same thing isn't told again until some time has gone, unless it has become much larger
  const fresh = all.filter(y => { const o = said[y.key || y.id]; if (!o) return true; const n = s.month - o.m, moved = y.sig === undefined || Math.abs(y.sig - o.s) > Math.abs(o.s) * 0.25; return n >= 12 && y.rest < 20 || n >= y.rest && moved || n > 1 && y.rest < 20 && moved && y.worth > o.v * 2; }).sort((a, b) => b.worth - a.worth);
  return fresh.slice(0, A.most[Math.min(months(s), A.most.length) - 1] || A.most[0]);
}
/** This month's email, or a short one when nothing stood out. */
export function letter(s) {
  const h = s.history[s.history.length - 1]; if (!h || !s.analyst || months(s) < 1) return null; const told = {}, l = insights(s, told), n = name(h.m), p = s.history[s.history.length - 2];
  s.analyst.said = { ...(s.analyst.said || {}), ...Object.fromEntries(l.map(x => [x.key || x.id, { m: s.month, v: r(x.worth), ...(x.sig === undefined ? {} : { s: r(x.sig * 1000) / 1000 }) }])) };
  const pic = l.findIndex(x => x.chart); // one small chart a month, for the most important point that has one
  if (!l.length) return { quiet: 1, title: told.n ? `Nothing new in ${n}` : `${n} was an ordinary month`, text: `${told.n ? 'What stood out is what I have already written about.' : 'Nothing stood out from the months before.'} You sold ${pairs(Mk.all(h).sold)}${p ? `, against ${E.fmt(Mk.all(p).sold)} in ${name(p.m)}` : ''}, and profit before tax was ${kr(h.pl.pretax)}.`, list: [] };
  return { title: l[0].title, text: months(s) < 3 ? 'I am still getting to know the books, so this is short.' : `${['One thing', 'Two things', 'Three things', 'Four things'][l.length - 1]} stood out in ${n}.`, list: l.map((x, i) => ({ t: x.title, b: x.text, rows: x.rows, l: x.link, ...(i === pic ? { c: x.chart } : {}) })) };
}

/* ---------- One line of the income statement: what it was made of, for whoever asks ---------- */
const PAIRS = { online: ['online', 'online'], wholesale: ['wholesale', 'to shops'], material: ['sold', ''], making: ['sold', ''], shipping: ['online', 'online'] };
const FACTS = {
  salesStaff: ['People in the sales team', h => h.reps], idle: ['Time used in production', h => pct((h.use || 0) * 100)], lineRent: ['Production lines', h => h.lines], depreciation: ['Production lines', h => h.lines], interest: ['Bank loan', h => kr(h.b.loan)], marketing: ['Orders from clicks', h => E.fmt(sum(h.ads || [], x => x.orders || 0))], tax: ['Profit before tax', h => kr(h.pl.pretax)],
};
/* The balance sheet is a picture of one day and the cash flow is what moved, so these lines are told by what changed them. */
const PARTS = { fixedAssets: ['goodwill', 'equipment', 'shares'], currentAssets: ['inventory', 'receivables', 'cash'], assets: ['goodwill', 'equipment', 'shares', 'inventory', 'receivables', 'cash'], longDebts: ['loan'], shortDebts: ['payables', 'taxDebt', 'bonusDebt', 'overdraft'], debts: ['equity', 'loan', 'payables', 'taxDebt', 'bonusDebt', 'overdraft'], before: ['pretax', 'wear', 'sold', 'impaired', 'sharesBack', 'cf_tax'], operating: ['before', 'dInventory', 'dReceivables', 'dPayables', 'dBonus'], investing: ['cf_equipment', 'cf_deals', 'cf_shares'], financing: ['cf_loan', 'cf_dividend', 'cf_minority'], change: ['operating', 'investing', 'financing'] };
const PAID = ['cf_fromCustomers', 'cf_toSuppliers', 'cf_staff', 'cf_marketing', 'cf_running', 'cf_interest', 'cf_tax', 'cf_equipment', 'cf_deals', 'cf_shares', 'cf_loan', 'cf_dividend', 'cf_minority'];
const SAME = { dInventory: 'inventory', dReceivables: 'receivables', dPayables: 'payables', dBonus: 'bonusDebt', close: 'cash' }, GO = { inventory: 'make', receivables: 'terms', loan: 'loan', longDebts: 'loan', equity: 'dividend', earlier: 'dividend' };
const MOVES = {
  inventory: (h, d) => [['Pairs that came in', E.fmt(h.made)], ['Pairs sold', E.fmt(h.sold)], ['Left in stock', E.fmt(h.units)]],
  receivables: (h, d) => [['Sold to shops', way(h.pl.wholesale)], [h.pl.losses || h.pl.abroad ? 'Paid, and other changes' : 'Paid by shops', way(d - h.pl.wholesale)]],
  payables: (h, d) => [['Pairs that came in', E.fmt(h.made)], ['Paid to suppliers', way(h.cf.toSuppliers)]],
  equipment: h => [['Bought and sold', way(-h.cf.equipment)], ['Wear', way(h.pl.depreciation)]],
  loan: h => [['Taken or repaid', way(h.cf.loan)], ['Interest in the month', kr(-h.pl.interest)]],
  equity: h => [['Net profit', way(h.pl.net)], ['Dividend to you', way(h.cf.dividend)]],
  taxDebt: h => [['Tax on the month\u2019s profit', way(-h.pl.tax)], ['Paid', way(h.cf.tax)]],
  bonusDebt: (h, d) => [['Earned in the month', way(-(h.pl.bonus || 0))], ['Paid', way(d + (h.pl.bonus || 0))]],
};
/** A line in the balance sheet or the cash flow. name: what a line is called. */
export function explainHeld(s, i, k, name, value) {
  const l = s.history, h = l[i], q = l[i - 1], m = E.monthName(h.m), v = value(h, k), base = SAME[k] || k, flow = k.startsWith('cf_') || k in SAME && k !== 'close' || ['before', 'operating', 'investing', 'financing', 'change'].includes(k), text = [], some = x => x.filter(y => y[1] && !/^[+\u2212]?0\skr$/.test(y[1]));
  const big = (keys, f) => keys.map(x => [x, f(x)]).filter(x => Math.abs(x[1]) >= 1).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); let rows = [];
  if (k === 'pretax') return explain(s, i, k, name(k), value, 'cfo'); if (k === 'open') return { text: `It is what was left in the account when ${m} began.`, rows: [], link: null };
  if (base === 'cash' || base === 'overdraft') {
    const d = h.b.cash - h.open.cash, x = big(PAID, y => value(h, y)), a = x.find(y => y[1] > 0), b = x.find(y => y[1] < 0); text.push(`The account went ${d < 0 ? 'down' : 'up'} by ${about(Math.abs(d))} in ${m}.`);
    if (a && b) text.push(`Most came from ${inText(name(a[0]))}, and most went to ${inText(name(b[0]))}.`.replace('from paid by customers', 'customers').replace('to paid to suppliers', 'suppliers').replace('Most came customers', 'Most came from customers').replace('went suppliers', 'went to suppliers'));
    if (Math.abs(d - h.pl.net) > Math.max(1000, Math.abs(h.pl.net) * 0.1)) text.push(`Net profit was ${kr(h.pl.net)}, and the difference is money that moved at another time than the sale or the cost.`); rows = x.slice(0, 5).map(y => [name(y[0]), way(y[1])]); return { text: text.join(' '), rows, link: null };
  }
  if (flow) {
    const before = l.slice(Math.max(0, i - 6), i), usual = before.length > 2 ? mean(before, x => value(x, k)) : null;
    text.push(!v ? `Nothing moved here in ${m}.` : `It ${v < 0 ? 'took' : 'gave'} ${about(Math.abs(v))} in ${m}.`); if (v && usual !== null) { const u = Math.abs(usual), d = Math.abs(v) - u; if (usual * v > 0) text.push(Math.abs(d) < u * 0.1 ? 'That is about the same as usual.' : `An ordinary month it is about ${about(u)}.`); else if (u > 1000) text.push(`The six months before, it ${usual < 0 ? 'took' : 'gave'} about ${about(u)} a month.`); }
  } else {
    const was = q ? value(q, k) : k in h.open ? h.open[k] : null, d = was === null ? 0 : v - was, fresh = ['yearNet', 'earlier'].includes(k) && h.m % 12 === 0; if (fresh) text.push('A new year has begun, so last year\u2019s profit has moved to retained earnings.'); else if (was === null) text.push(`It is ${kr(v)} at the end of ${m}.`); else text.push(Math.abs(d) < 1 ? `It hasn\u2019t changed since the end of ${E.monthName(h.m - 1 < 0 ? 11 : h.m - 1)}.` : `It is ${about(Math.abs(d))} ${d < 0 ? 'less' : 'more'} than a month before.`);
  }
  const d = (base in h.b && base in h.open) ? h.b[base] - h.open[base] : 0, mv = MOVES[base === 'yearNet' || base === 'earlier' ? 'equity' : base];
  if (PARTS[k]) { const list = big(PARTS[k], x => flow ? value(h, x) : q ? value(h, x) - value(q, x) : 0), one = list[0]; if (one && list.length > 1) text.push(flow ? `The largest part is ${inText(name(one[0]))}.` : `What changed most is ${inText(name(one[0]))}.`); rows = list.slice(0, 5).map(x => [name(x[0]), way(x[1])]); }
  else if (mv) rows = some(mv(h, d));
  if (base === 'receivables' && h.pl.wholesale) text.push(`Shops owe us what they buy in about ${E.dec(h.b.receivables / h.pl.wholesale)} months.`);
  if (base === 'inventory' && h.sold) text.push(`What is left would last ${h.units / h.sold < 0.1 ? 'only a few days' : `${E.dec(h.units / h.sold)} months`} at the same pace.`);
  return { text: text.join(' '), rows, link: GO[base] || null };
}
/** i: the month. k: the line. value: how the line is read. who: cfo or fpa. Only closed months and what has been written down about them. */
export function explain(s, i, k, name, value, who) {
  const l = s.history, h = l[i], v = value(h, k), before = l.slice(Math.max(0, i - 6), i), rows = [], n = Math.abs(v), m = E.monthName(h.m), usual = before.length > 2 ? mean(before, x => value(x, k)) : null, text = [];
  const parts = (h.what?.[k] || []).slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), big = parts[0], cost = v < 0;
  if (!v) text.push(`There was nothing on this line in ${m}.`);
  else if (big && Math.abs(big[1]) > n * 0.6) text.push(`Almost all of it is one thing: ${inText(big[0])}.`.replace('Almost all of it is one thing', parts.length > 1 ? 'Most of it is one thing' : 'It is one thing'));
  else if (parts.length) text.push(`It is ${parts.length} different things in ${m}.`);
  if (usual !== null && v && usual * v < 0) text.push(`An ordinary month it is about ${kr(r(usual / 1000) * 1000)}.`);
  else if (usual !== null && v) { const u = Math.abs(usual), d = u ? n / u - 1 : 1; text.push(!u ? 'The six months before had nothing like it.' : Math.abs(d) < 0.1 ? `It is about the same as usual, ${about(u)} a month.` : n > u * 3 ? `An ordinary month it is about ${about(u)}, so ${m} stands out.` : `It is ${pct(Math.abs(d) * 100)} ${d > 0 ? 'more' : 'less'} than usual, which is ${about(u)} a month.`); }
  for (const x of parts) rows.push([x[0], way(x[1])]);
  if (parts.length) { const rest = v - sum(parts, x => x[1]); if (Math.abs(rest) >= 1) rows.push([{ marketing: 'Ads and other marketing', officeAbroad: 'Offices and country managers', design: 'R&D' }[k] || 'Not written down what it was', way(rest)]); }
  else if (k === 'other' && v) { for (const x of h.notes || []) { const y = x.match(/^(?:You paid|Paid) ([\d\s\u00a0]+)\skr .*$/); if (y && !/bonuses|dividend|loan/.test(x)) rows.push([x.replace(/^(?:You paid|Paid) [\d\s\u00a0]+\skr (?:to |for )?/, t => /for $/.test(t) ? 'For ' : 'To '), way(-y[1].replace(/\D/g, ''))]); } if (!rows.length) text.push('The books from that time don\u2019t say more. From now on each cost is written down.'); }
  const p = PAIRS[k], q = l[i - 1];
  if (p && h[p[0]]) { const a = h[p[0]], e = n / a, b = q?.[p[0]] ? Math.abs(value(q, k)) / q[p[0]] : 0; rows.push([`Pairs sold${p[1] ? ' ' + p[1] : ''}`, q ? `${E.fmt(q[p[0]])} \u2192 ${E.fmt(a)}` : E.fmt(a)], ['For each pair', b ? `${kr(b)} \u2192 ${kr(e)}` : kr(e)]); if (q && b) { const byN = Math.abs((a - q[p[0]]) * b), byE = Math.abs((e - b) * a); if (Math.max(byN, byE) > n * 0.05) text.push(byN >= byE ? `Against ${E.monthName(q.m)} it is mostly the number of pairs that changed.` : `Against ${E.monthName(q.m)} it is mostly the sum for each pair that changed.`); } }
  const f = FACTS[k]; if (f) rows.push([f[0], q && String(f[1](q)) !== String(f[1](h)) ? `${f[1](q)} \u2192 ${f[1](h)}` : f[1](h)]);
  if (['contribution', 'ebitda', 'ebit', 'pretax', 'net', 'gross'].includes(k) && q) { const x = LOOK.profit({ s, h, p: q }); if (x) { text.push(x.text.replace(/^It went/, 'Profit before tax went').replace(' before tax. Most', '. Most')); rows.push(...x.rows.slice(1, -1)); } }
  { const id = Object.keys(B.LINES).find(y => B.LINES[y].of.includes(k)), x = id && B.follow(s, h.m, h.m); if (x) { const b = x.budget[id] || 0, a = x.actual[id] || 0; rows.push([`Budget${B.LINES[id].of.length > 1 ? ` for ${inText(B.LINES[id].name)}` : ''}`, kr(Math.abs(b))], ['Result', kr(Math.abs(a))]); const d = Math.abs(a) - Math.abs(b); if (v && a * b >= 0 && Math.abs(d) > Math.max(1000, Math.abs(b) * 0.1)) text.push(`${B.LINES[id].of.length > 1 ? `${B.LINES[id].name} together came to` : 'That is'} ${about(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than the budget.`); } }
  let link = null; if (who === 'cfo' && k === 'losses' && v) { link = ['Credit insurance', 'edit', 'insure']; text.push(Cr.insured(s) ? 'The insurance is in place, so the next one costs us a tenth of what it otherwise would.' : `An insurance would have paid ${pct(C.credit.cover * 100)} of it. It has to be there before a shop closes.`); }
  if (!text.length) text.push(`It was ${kr(v)} in ${m}. There are too few months to say what is usual.`);
  return { text: text.join(' '), rows, link };
}
