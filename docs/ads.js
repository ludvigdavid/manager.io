// Marketing: what the money for each channel gives. The orders from clicks are a part of the demand in engine.js, so the figures add up with what is sold online.
import { COMPANY as C } from './company.js';
import { adSeason } from './economy.js';
import * as K from './customers.js';

const r = Math.round;
export const find = id => C.channels.find(c => c.id === id);
/** cost is an ordinary month. Every extra krona reaches fewer new people than the one before. 1 is what an ordinary month gives. */
/** An ordinary month for a channel. Some follow how many customers or shops there are. */
export const usual = (c, s) => (c?.per && s ? Math.max(c.cost, r((c.of === 'shops' ? s.retailers || 0 : s.customers ? K.size(s.customers) : 0) * c.per)) : c.cost);
export const top = (c, s) => c.most || Math.max(5000, Math.ceil(usual(c, s) * 4 / c.step / 5) * c.step * 5);
export const reach = (c, spend) => c.cost ? (1 - Math.exp(-spend / (2 * c.cost))) / (1 - Math.exp(-0.5)) : spend ? 1 : 0;
/** The channels that run, with what they cost this month. Your own posts cost nothing. */
export const running = (ads = {}, power = 1, s = null) => C.channels.filter(c => ads[c.id] > 0).map(c => (c.per && s ? { ...c, cost: usual(c, s) } : c)).map(c => ({ ...c, spend: c.cost ? ads[c.id] : 0, reach: reach(c, ads[c.id] * power) }));
export const total = ads => running(ads).reduce((a, c) => a + c.spend, 0);
/** What the channels add this month: 'aware' people who know the brand, 'brand' reputation. */
export const lift = (ads, key, power, s = null) => running(ads, power, s).reduce((a, c) => a + c[key] * c.reach * (c.luck ? s?.press ?? 0.85 : 1), 0);
/** How much more returning customers or shops buy because of a channel. 1 is as usual. */
export const extra = (ads, id, power, s) => { const c = running(ads, power, s).find(x => x.id === id); return c ? 1 + c.lift * c.reach : 1; };
/** How often the ads are seen and clicked. Not every channel can be clicked. */
export const traffic = (ads, power, price = 1, s = null) => running(ads, power, s).filter(c => c.cost).map(c => { const views = c.id === 'refer' ? r((s?.customers ? K.size(s.customers) : 0) * c.reach * Math.pow((s?.sat ?? 60) / 65, 2)) : c.cpm ? r(c.cost / c.cpm * 1000 * c.reach / price * (c.id === 'search' ? Math.min(1.5, 0.5 + (s?.awareness ?? 50) / 100) : 1)) : 0; return { id: c.id, spend: c.spend, views, clicks: r(views * (c.ctr || 0)), buy: c.buy || 0 }; });
/** From before the player set the amounts: a list of channels at a fixed cost. */
export const fromList = (list = []) => Object.fromEntries([...list.filter(id => id !== 'tiny').map(id => [id, find(id).cost || 1]), ...(list.includes('tiny') ? [['social', 6000 + (list.includes('social') ? find('social').cost : 0)]] : [])]);

/** Shares out the new customers' orders: first the ads in turn, and the rest found you without a click. Rounding never loses an order. */
export function share(paid, fresh, got) {
  let run = 0, done = 0;
  return paid.map(({ id, spend, views, clicks, orders }) => { run += orders; const upTo = fresh ? Math.min(got, r(got * run / fresh)) : 0, n = upTo - done; done = upTo; return { id, spend, views, clicks, orders: n }; });
}
/** Email and displays bring orders from those who already buy, so they aren't among the new customers. more: the extra pairs, gain: what those left after goods and delivery. */
export const more = (list, s, power, x) => list.map(y => { const on = { email: [x.again, x.web], display: [x.whole, x.shop] }[y.id]; if (!on) return y; const n = on[0] * (1 - 1 / extra(s.plan.ads, y.id, power, s)); return { ...y, more: r(n), gain: r(n * on[1]) }; });
/** Points of satisfaction lost when those who already buy get more emails than they want. */
export const tired = (ads, s) => { const c = running(ads, 1, s).find(x => x.id === 'email'); return c ? Math.max(0, c.reach - 1.3) * 7 : 0; };
/** One or more months of one or all channels. The figures per click and per krona only count ads that can be clicked. */
export function sum(months, id) {
  const all = months.flatMap(h => (h.ads || []).filter(x => !id || x.id === id).map(x => ({ ...x, sales: x.orders * h.shelf })));
  const add = (k, list = all) => list.reduce((a, x) => a + x[k], 0), hit = all.filter(x => find(x.id).ctr), t = { spend: add('spend'), views: add('views'), clicks: add('clicks'), orders: add('orders'), sales: add('sales'), clickSpend: add('spend', hit) };
  return { ...t, cpc: t.clicks ? t.clickSpend / t.clicks : null, rate: t.clicks ? t.orders / t.clicks * 100 : null, roas: t.clickSpend ? t.sales / t.clickSpend : null };
}

/** What an ordinary month of each channel is worth in kronor, as the marketing manager sees it from the last three closed months: orders from clicks, and how much those who know the brand buy by themselves.
    A channel that hasn't been tried is judged by how it usually compares with the others. */
export const worth = s => tally(s)?.by || null;
/** point: what one more in a hundred who knows the brand is worth, and name: a point of reputation, until it has faded. */
export function tally(s) {
  const h = s.history.filter(x => x.ads).slice(-3); if (!h.length) return null;
  const sum_ = f => h.reduce((a, x) => a + f(x), 0), n = h.length, sold = sum_(x => x.sold), online = sum_(x => x.online), shelf = sum_(x => x.shelf) / n, goods = h.at(-1).unit?.cost ?? (sold ? -sum_(x => x.pl.material) / sold : 0), ship = online ? -sum_(x => x.pl.shipping) / online : 0, left = Math.max(0, shelf - goods - ship), shop = Math.max(0, shelf * C.wholesaleShare - goods);
  const again = sum_(x => x.again || 0), back = Math.min(1, again / Math.max(1, online - again)), click = C.channels.filter(c => c.ctr), fit = c => (c.id === 'refer' ? K.size(s.customers) * c.ctr * Math.pow((s.sat ?? 60) / 65, 2) : usual(c, s) / c.cpm * 1000 * c.ctr * (c.id === 'search' ? Math.min(1.5, 0.5 + s.awareness / 100) : 1)) * c.buy;
  const got = Object.fromEntries(click.map(c => { const l = h.flatMap(x => x.ads.filter(y => y.id === c.id && y.spend).map(y => ({ o: y.orders, k: reach({ cost: usual(c, s) }, y.spend) }))); const k = l.reduce((a, y) => a + y.k, 0); return [c.id, k > 0.2 ? l.reduce((a, y) => a + y.o, 0) / k : null]; }));
  const seen = click.filter(c => got[c.id] !== null), each = seen.length ? seen.reduce((a, c) => a + got[c.id], 0) / seen.reduce((a, c) => a + fit(c), 0) : 0.012; // orders for what the clicks usually give
  const aware = Math.max(6, sum_(x => x.aware) / n), free = Math.max(0, online - again - sum_(x => x.ads.reduce((a, y) => a + y.orders, 0))) / n, shops = sum_(x => x.wholesale || 0) / n;
  const point = ((free * left * (1 + back)) / aware * 0.9 + shops * shop * 0.003) * (1 - aware / 100) * 4, name = (online / n * left + shops * shop) * 0.007 * Math.max(0.1, 1 - s.brand / 110) * 7; // what is won fades by about a sixth a month, and a reputation more slowly
  return { point, name, by: Object.fromEntries(C.channels.filter(c => c.cost).map(c => [c.id, c.aware * point * (c.luck ? 0.85 : 1) + c.brand * name * (c.luck ? 0.85 : 1) + (c.ctr ? (got[c.id] ?? fit(c) * each) * left * (1 + back) : 0) + (c.id === 'email' ? again / n * left * c.lift * 0.7 : c.id === 'display' ? shops * shop * c.lift : 0)])) };
}
/** How the marketing manager divides a budget: a little at a time to the channel where the next krona gives most, so that in the end the last krona gives about as much everywhere. It is judged on the past, so it can be wrong when the market turns. */
export function divide(s, total) {
  const out = { own: 1 }, w = worth(s), list = C.channels.filter(c => c.cost); if (!w || total < 1000) return { ...out, social: Math.min(total, find('social').most) };
  const next = (c, n) => (c.id in w ? w[c.id] * (reach({ cost: usual(c, s) }, n) - reach({ cost: usual(c, s) }, out[c.id] || 0)) / Math.max(1, n - (out[c.id] || 0)) : 0), slice = Math.max(500, Math.ceil(total / 40 / 500) * 500); let left = total;
  while (left > 0) { let best = null; for (const c of list) { const had = out[c.id] || 0, n = Math.min(c.id === 'email' ? r(usual(c, s) * 1.3 / c.step) * c.step : top(c, s), Math.min(had + left, had ? had + Math.max(c.step, slice) : Math.max(c.step, slice))); if (n <= had) continue; const v = next(c, n); if (!best || v > best.v) best = { c, n, v }; } if (!best) break; left -= best.n - (out[best.c.id] || 0); out[best.c.id] = best.n; }
  return out;
}
/** Sets the total. With the manager in charge they divide it, otherwise the player's own split is kept. */
export function budget(s, to) {
  const p = s.plan, was = total(p.ads);
  if (p.adsBy || !was) { p.adTotal = to; p.ads = divide(s, to); return; }
  for (const c of C.channels) if (c.cost && p.ads[c.id]) p.ads[c.id] = Math.min(top(c, s), Math.round(p.ads[c.id] * to / was / c.step) * c.step);
}
/** What the marketing manager points out: only things seen in the closed months. */
export function advice(s, kr, month) {
  const h = s.history.filter(x => x.ads).slice(-3), l = h[h.length - 1], out = []; if (!l) return out;
  const pairs = h.reduce((a, x) => a + x.sold, 0), online = h.reduce((a, x) => a + x.online, 0), goods = pairs ? -h.reduce((a, x) => a + x.pl.material + x.pl.making, 0) / pairs : 0, ship = online ? -h.reduce((a, x) => a + x.pl.shipping, 0) / online : 0, span = h.length > 1 ? `the last ${h.length} months` : month(l.m);
  const lost = h.reduce((a, x) => a + x.adsWant - x.ads.reduce((b, y) => b + y.orders, 0), 0);
  if (lost > 4 && lost > online * 0.03) out.push({ id: 'shelf', t: 'The ads led to an empty shelf', sub: `${lost} people clicked an ad and wanted to buy in ${span}, but there were no pairs left. Have more in stock, or spend less until you do.`, link: 'make' });
  const each = C.channels.filter(c => c.ctr).map(c => ({ c, t: sum(h, c.id) })).filter(x => x.t.spend > 0).map(x => ({ ...x, left: x.t.sales - x.t.orders * (goods + ship) - x.t.spend }));
  for (const x of each) if (x.left < 0 && lost <= 4) out.push({ id: 'pay-' + x.c.id, t: `The clicks from ${x.c.name.toLowerCase()} don\u2019t pay for themselves`, sub: `They cost ${kr(x.t.spend)} in ${span}. The orders left ${kr(x.t.sales - x.t.orders * (goods + ship))} after shoes and delivery. They also make the brand known, and that part shows in the recommended budget.`, link: 'channels' });
  const best = each.filter(x => x.left > 0).sort((a, b) => b.t.roas - a.t.roas)[0];
  if (best) out.push({ id: 'best', t: `${best.c.name} pay for themselves`, sub: `They sold for ${best.t.roas.toFixed(1)} kr for each krona in ${span}, and left ${kr(best.left)} after shoes, delivery and the ads.`, link: 'channels' });
  const a = h[0], ca = sum([a]).cpc, cl = sum([l]).cpc; if (h.length > 1 && ca && cl > ca * 1.15 && cl / adSeason(l.m) < ca / adSeason(a.m) * 1.1) out.push({ id: 'dear', t: 'Clicks are dear this time of year', sub: `${kr(cl)} a click in ${month(l.m)}, against ${kr(ca)} in ${month(a.m)}. Everyone advertises before Christmas, so it is the season and not your ads.`, link: 'channels' });
  else if (h.length > 1 && ca && cl > ca * 1.15) out.push({ id: 'cpc', t: 'The clicks cost more than before', sub: `${kr(cl)} a click in ${month(l.m)}, against ${kr(ca)} in ${month(a.m)}. The ads reach the same people again, so more money gives less.`, link: 'channels' });
  const sales = h.filter(x => x.promo === 'sale').length, before = s.history[s.history.length - h.length - 1] || a;
  if (sales && l.brand < before.brand) out.push({ id: 'promo', t: 'The sale wears on the reputation', sub: `It ran in ${sales} of the last ${h.length} months, and the reputation went from ${before.brand} to ${l.brand}. People get used to waiting for the next sale.`, link: 'promo' });
  if (l.aware < 25) out.push({ id: 'known', t: 'Few people know the brand', sub: `${l.aware} of 100. Clicks alone don\u2019t change that quickly. Outdoor and events reach people who aren\u2019t looking for shoes.`, link: 'channels' });
  return out;
}
