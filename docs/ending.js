// What went wrong, told after a company has been stopped. It looks back at the closed months only: when it was at its best, where the money went after that,
// which decisions weighed most, what could be seen on the way and what would have changed it. The same in every mode, since there is nothing left to decide. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', k0 = n => kr(r(n / 1000) * 1000), sum = (l, f) => l.reduce((a, x) => a + f(x), 0), avg = (l, f) => (l.length ? sum(l, f) / l.length : 0), when = m => `${E.monthName(m)} ${E.calendar(m)}`;
const own = h => h.b.capital + h.b.retained, kind = id => C.qualities.find(q => q.id === id), placeOf = id => C.places.find(p => p.id === id), rev = h => h.pl.revenue, left = h => h.pl.revenue + h.pl.material + h.pl.making + h.pl.shipping + (h.pl.goodsAbroad || 0) + (h.pl.export || 0);
const fixed = h => -(h.pl.idle + h.pl.lineRent + h.pl.salesStaff + h.pl.service + h.pl.rent + h.pl.admin + (h.pl.bonus || 0) + (h.pl.officeAbroad || 0));
const adsOf = h => -h.pl.marketing, space = h => -(h.pl.rent + h.pl.lineRent + h.pl.idle), a_ = n => (/^own/i.test(n) ? n : `a ${n}`).toLowerCase();

/** Where the money went from the best month to the end, as a statement that adds up. */
function road(l, from) {
  const after = l.slice(from + 1), a = l[from].b, b = l[l.length - 1].b, cf = k => sum(after, h => h.cf[k] || 0), wear = -sum(after, h => h.pl.depreciation + (h.pl.impairment || 0) + (h.pl.disposal || 0) + (h.pl.shares || 0)), result = sum(after, h => h.pl.net) + wear;
  const rows = [[result < 0 ? 'Losses, before wear on equipment' : 'Profits, before wear on equipment', result], ['Shoes in stock', a.inventory - b.inventory], ['Production lines and equipment', cf('equipment')], ['Companies and shares bought', cf('deals') + cf('shares')], ['Loans, taken less repaid', cf('loan')], ['Dividends to you', cf('dividend')]].filter(x => Math.abs(x[1]) >= 500);
  const rest = b.cash - a.cash - sum(rows, x => x[1]); if (Math.abs(rest) >= 500) rows.push(['Unpaid invoices, bills and tax', rest]);
  return { from: l[from], months: after.length, start: a.cash, end: b.cash, rows };
}

/** The decisions that weighed most. Each has the month it began, what it cost until the end, and what to do instead. */
function weights(s, l) {
  const out = [], n = l.length, add = (id, h, cost, title, text, instead) => cost > 0 && out.push({ id, m: h.m, cost, title, text, instead });
  // Moving to something larger
  for (let i = 1; i < n; i++) { const a = l[i - 1], b = l[i]; if (a.place === b.place || !b.place) continue; const was = avg(l.slice(Math.max(0, i - 3), i), space), next = l.slice(i), now = avg(next.slice(0, 6), space), up = now - was, more = avg(next, left) - avg(l.slice(Math.max(0, i - 3), i), left);
    if (up > 5000 && more < up) add('move', b, (up - Math.max(0, more)) * next.length, `The move to ${a_(placeOf(b.place)?.name || 'larger place')}`, `${was < 1000 ? `Premises and idle staff came to about ${k0(now)} a month` : `Premises and idle staff went from about ${k0(was)} to ${k0(now)} a month`}. What the pairs left after goods and delivery ${more > 1000 ? `only rose by ${k0(more)}` : 'didn\u2019t rise'}, so it never paid for itself.`, 'Fixed costs come at once and customers come slowly. It is safer to move when orders have been turned away for some months, with cash for half a year of the new costs.'); }
  // A price that doesn't leave enough
  const poor = l.filter(h => h.sold > 5 && left(h) / h.sold < Math.max(20, rev(h) / h.sold * 0.12)); if (poor.length >= Math.max(2, n * 0.25)) { const p = sum(poor, left) / sum(poor, h => h.sold), was = sum(poor, rev) / sum(poor, h => h.sold);
    add('price', poor[0], sum(poor, h => rev(h) * 0.3 - left(h)), 'The price left too little', `During ${poor.length} months a pair brought in ${kr(r(was))} and left ${kr(r(p))} after goods and delivery. ${p <= 0 ? 'Every sale made the loss larger.' : 'That has to pay for rent, ads and wages, and it couldn\u2019t.'}`, 'Work out what a pair costs first, then add the fixed costs for each pair and the profit you require. If customers don\u2019t pay that, the shoe or the costs have to change.'); }
  // Asking more than people think the shoe is worth
  const dear = l.filter(h => h.fair < -6); if (dear.length >= 3 && !poor.length) add('dear', dear[0], sum(dear, h => Math.max(0, fixed(h) + adsOf(h) - left(h))), 'The price was higher than customers accepted', `For ${dear.length} months people thought ${kr(dear.at(-1).price)} was too much for the shoe and the name. ${sum(dear, h => h.left?.lost || 0) > 10 ? `About ${E.fmt(sum(dear, h => h.left?.lost || 0))} regular customers left because of it.` : 'Fewer bought, and the fixed costs were shared by fewer pairs.'}`, 'A higher price needs a better shoe or a stronger name first, and it is taken in small steps.');
  // Ads
  const loud = l.filter(h => adsOf(h) > 15000 && adsOf(h) > Math.max(0, left(h)) * 0.6); if (loud.length >= 2) add('ads', loud[0], sum(loud, h => adsOf(h) - Math.max(0, left(h)) * 0.35), 'Ads cost more than they gave', `In ${loud.length} months the ads were ${k0(avg(loud, adsOf))} on average, when the pairs left ${k0(avg(loud, left))} after goods and delivery.`, 'Compare what a new customer costs with what that customer leaves. When the first is higher, more ads make the loss larger.');
  const quiet = l.filter(h => adsOf(h) < 3000 && h.aware < 45); if (quiet.length >= Math.max(3, n * 0.5)) add('quiet', quiet[0], sum(quiet, h => Math.max(0, fixed(h) - left(h))), 'Few people knew about the shoe', `There were hardly any ads during ${quiet.length} months, and at the end ${r(l.at(-1).aware)} of 100 knew the brand.`, 'A new name has to be seen before anyone can buy it. Start with a small ad budget and watch what each new customer costs.');
  // Too much on the shelf
  let top = -1; l.forEach((h, i) => { const usual = avg(l.slice(Math.max(0, i - 2), i + 1), x => x.sold); if (h.units > 80 && h.units > usual * 3 && (top < 0 || h.b.inventory > l[top].b.inventory)) top = i; });
  if (top >= 0 && l[top].b.inventory > 40000) { const h = l[top], usual = Math.max(1, avg(l.slice(Math.max(0, top - 2), top + 1), x => x.sold)); add('stock', h, h.b.inventory * 0.8, 'Too much money in stock', `${E.fmt(h.units)} pairs were on the shelves, about ${r(h.units / usual)} months of sales. ${k0(h.b.inventory)} had been spent on shoes that nobody had bought yet.`, 'Order for the sales you have seen, with a small margin. An empty shelf costs a sale, but a full one can cost the company.'); }
  // Production that stood still
  const idle = l.filter(h => -h.pl.idle > 5000); if (idle.length >= 3) { const cost = -sum(idle, h => h.pl.idle + h.pl.lineRent * 0.5); if (cost > 30000) add('idle', idle[0], cost, 'Staff and lines without enough to make', `During ${idle.length} months wages of ${k0(-sum(idle, h => h.pl.idle))} went to hours when nothing was made.`, 'Own production pays when the lines are nearly full. Until then a supplier is cheaper, even if each pair costs more.'); }
  // Everyone on the payroll
  { const i = l.findIndex(h => -h.pl.salesStaff > 20000 && -h.pl.salesStaff > Math.max(0, left(h)) * 0.4); if (i >= 0) { const later = l.slice(i), cost = sum(later, h => Math.max(0, -h.pl.salesStaff - Math.max(0, left(h)) * 0.2)); if (cost > 40000) add('reps', l[i], cost, 'More salespeople than there was to sell', `The sales team cost ${k0(avg(later, h => -h.pl.salesStaff))} a month, and all pairs together left ${k0(avg(later, left))} after goods and delivery.`, 'Hire one at a time, and wait to see how many shops each one brings.'); } }
  { const i = l.findIndex(h => -h.pl.service > 15000 && -h.pl.service > Math.max(0, left(h)) * 0.3); if (i >= 0) { const later = l.slice(i), cost = sum(later, h => Math.max(0, -h.pl.service - Math.max(0, left(h)) * 0.1)); if (cost > 40000) add('service', l[i], cost, 'Service that few customers paid for', `Customer service cost ${k0(avg(later, h => -h.pl.service))} a month, and the pairs left ${k0(avg(later, left))} after goods and delivery.`, 'Service is a fixed cost in a small company. It pays when many customers share it, or when the price covers it.'); } }
  { const i = l.findIndex((h, j) => j > 1 && -h.pl.admin > 60000 && -h.pl.admin > Math.max(0, left(h)) * 0.5); if (i > 0) { const later = l.slice(i), cost = sum(later, h => Math.max(0, -h.pl.admin - Math.max(0, left(h)) * 0.3)); if (cost > 60000) add('office', l[i], cost, 'An office too large for the sales', `Managers and office cost ${k0(avg(later, h => -h.pl.admin))} a month, and the pairs left ${k0(avg(later, left))} after goods and delivery.`, 'Hire a manager when what they improve is larger than the salary. In a small company that is often one person at a time.'); } }
  // Money out
  const paid = l.filter(h => (h.cf.dividend || 0) < -1000); if (paid.length) add('dividend', paid[0], -sum(paid, h => h.cf.dividend), 'Dividends', `${kr(-sum(paid, h => h.cf.dividend))} was paid to you as the owner. That money was missing when the bad months came.`, 'Pay out what is left after half a year of fixed costs has been set aside.');
  const bought = l.filter(h => (h.cf.equipment || 0) < -50000); if (bought.length) { const later = l.slice(l.indexOf(bought.at(-1))), use = avg(later, h => Math.min(1, h.use || 0)); if (use < 0.7) add('lines', bought[0], -sum(bought, h => h.cf.equipment) * (1 - use), 'Production lines that weren\u2019t filled', `${kr(-sum(bought, h => h.cf.equipment))} went into equipment, and about ${r(use * 100)}% of what it could make was used afterwards.`, 'Buy the next line when the others are full and orders are turned away. A line is hard to sell for what it cost.'); }
  const deals = l.filter(h => (h.cf.deals || 0) < -1000); if (deals.length) add('deal', deals[0], -sum(deals, h => h.cf.deals) * 0.7, 'Buying a competitor', `It cost ${kr(-sum(deals, h => h.cf.deals))}. The business it gave didn\u2019t bring that back in time.`, 'A purchase should leave enough for half a year of bills in both companies.');
  const far = l.filter(h => h.abroad?.length), farLeft = sum(far, h => sum(h.abroad, y => y.left || 0)); if (far.length && farLeft < -20000) add('abroad', far[0], -farLeft, 'Sales abroad', `The other countries cost ${kr(-r(farLeft))} more than they gave, before shared costs.`, 'The first year abroad nearly always loses money. It takes a home market that can pay for it.');
  // An old shoe, empty shelves, unhappy customers
  const old = l.filter(h => h.fresh < 0.78); if (old.length >= 4) add('model', old[0], sum(old, h => Math.max(0, left(h)) * (0.95 / Math.max(0.5, h.fresh) - 1)), 'The model grew old', `Interest had fallen to ${r(old.at(-1).fresh * 100)} at the end, where 100 is ordinary, and it was below 78 for ${old.length} months.`, 'A new model takes some months and costs money, so it has to be started while the old one still sells.');
  const out0 = l.filter(h => h.missed > h.want * 0.15 && h.missed > 15); if (out0.length >= 3) add('missed', out0[0], sum(out0, h => Math.max(0, h.missed * left(h) / Math.max(1, h.sold))) * 0.5, 'Orders that couldn\u2019t be delivered', `${E.fmt(sum(out0, h => h.missed))} pairs were ordered but not in stock, over ${out0.length} months. Those customers went elsewhere.${avg(out0, h => h.fair) > 3 ? ' The price was also low for the shoe, so more people wanted it than you could serve.' : ''}`, avg(out0, h => h.fair) > 3 ? 'When more people want the shoe than you can serve, a higher price keeps the money and only loses orders that couldn\u2019t be delivered anyway.' : 'Follow the orders and not only the sales, and order more before the busy months.');
  if (!out.some(x => ['price', 'dear', 'ads', 'move', 'idle', 'office', 'reps', 'service', 'abroad'].includes(x.id))) { const bad = l.filter(h => left(h) < fixed(h) + adsOf(h)); if (bad.length) add('few', bad[0], sum(bad, h => fixed(h) + adsOf(h) - left(h)), 'Too few pairs for the fixed costs', `In ${bad.length} of the last ${n} months the pairs left ${k0(avg(bad, left))}, and fixed costs and ads took ${k0(avg(bad, h => fixed(h) + adsOf(h)))}.`, 'Either more customers at a price that leaves something, or lower fixed costs. Waiting only uses up the cash.'); }
  return out.sort((a, b) => b.cost - a.cost).slice(0, 4);
}

/** What could be seen on the way, in the order it came. */
function signs(s, l) {
  const out = [], add = (h, title, text) => h && out.push({ m: h.m, title, text }), first = f => l.find((h, i) => f(h, i));
  add(first((h, i) => i > 1 && [0, 1, 2].every(k => l[i - k].pl.net < 0)), 'Three months of losses in a row', 'One bad month happens. Three are a pattern.');
  add(first(h => own(h) < h.b.capital * 0.5), 'Half of the share capital was gone', 'In a Swedish company the board has to draw up a special balance sheet at this point.');
  add(first(h => h.b.cash >= 0 && h.b.cash < fixed(h) + adsOf(h)), 'Less than a month of costs in the account', 'After this every surprise had to be paid with borrowed money.');
  add(first(h => h.b.cash < 0), 'The account went below zero', 'The overdraft is the bank\u2019s money, and it has a limit.');
  add(first(h => own(h) < 0), 'The company owed more than it owned', 'Equity was negative, so all of its own money was lost.');
  if (s.grace) add(l.find(h => h.m === s.grace - 1), 'The bank gave you one month', 'The limit had been passed for the first time.');
  add(first(h => h.sat < 45 && h.m > 3), 'More than half of the customers were unhappy', 'They don\u2019t come back, and new ones cost more.');
  const none = out.find(x => /owed more/.test(x.title)); return out.filter(x => !(none && /^Half/.test(x.title) && x.m >= none.m)).sort((a, b) => a.m - b.m);
}

/** The whole story. curve is cash and equity month by month. */
export function story(s) {
  const l = s.history; if (!l.length) return null; const h = l[l.length - 1], owes = s.cause === 'equity'; let from = 0; const pts = [{ m: -1, b: l[0].open, pl: {}, cf: {} }, ...l]; pts.forEach((x, i) => { if (i < pts.length - 1 && x.b.cash >= pts[from].b.cash) from = i; });
  const profit = avg(l.slice(-6), x => x.pl.net) > 0, limit = E.overdraft(s);
  return { owes, m: h.m, cash: h.b.cash, equity: own(h), limit, title: owes ? 'It owed more than it owned for too long' : profit ? 'It earned money but couldn\u2019t pay its bills' : 'The money ran out',
    text: owes ? `Equity had been negative for ${C.bank.under} months in a row, so the bank stopped the company. The account was ${kr(h.b.cash)}, but the debts were larger than everything the company had.`
      : `The account was ${kr(-h.b.cash)} below zero, and the bank\u2019s limit was ${kr(limit)}. ${profit ? 'The last half year was profitable on paper. The money was tied up elsewhere when the bills came.' : `The last ${Math.min(6, l.length)} months lost ${k0(-avg(l.slice(-6), x => x.pl.net))} each on average.`}`,
    road: road(pts, from), weights: weights(s, l.slice(-36)), signs: signs(s, l), curve: pts.map(x => ({ m: x.m, cash: x.b.cash, equity: own(x) })) };
}
export { when };
