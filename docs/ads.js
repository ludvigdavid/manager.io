// Marketing: what the money for each channel gives. The orders from clicks are a part of the demand in engine.js, so the figures add up with what is sold online.
import { COMPANY as C } from './company.js';
import { adSeason } from './economy.js';

const r = Math.round;
export const find = id => C.channels.find(c => c.id === id);
/** cost is an ordinary month. Every extra krona reaches fewer new people than the one before. 1 is what an ordinary month gives. */
export const reach = (c, spend) => c.cost ? (1 - Math.exp(-spend / (2 * c.cost))) / (1 - Math.exp(-0.5)) : spend ? 1 : 0;
/** The channels that run, with what they cost this month. Your own posts cost nothing. */
export const running = (ads = {}, power = 1) => C.channels.filter(c => ads[c.id] > 0).map(c => ({ ...c, spend: c.cost ? ads[c.id] : 0, reach: reach(c, ads[c.id] * power) }));
export const total = ads => running(ads).reduce((a, c) => a + c.spend, 0);
/** What the channels add this month: 'aware' people who know the brand, 'brand' reputation. */
export const lift = (ads, key, power) => running(ads, power).reduce((a, c) => a + c[key] * c.reach, 0);
/** How often the ads are seen and clicked. Not every channel can be clicked. */
export const traffic = (ads, power, price = 1) => running(ads, power).filter(c => c.cost).map(c => { const views = c.cpm ? r(c.cost / c.cpm * 1000 * c.reach / price) : 0; return { id: c.id, spend: c.spend, views, clicks: r(views * (c.ctr || 0)), buy: c.buy || 0 }; });
/** From before the player set the amounts: a list of channels at a fixed cost. */
export const fromList = (list = []) => Object.fromEntries([...list.filter(id => id !== 'tiny').map(id => [id, find(id).cost || 1]), ...(list.includes('tiny') ? [['social', 6000 + (list.includes('social') ? find('social').cost : 0)]] : [])]);

/** Shares out the new customers' orders: first the ads in turn, and the rest found you without a click. Rounding never loses an order. */
export function share(paid, fresh, got) {
  let run = 0, done = 0;
  return paid.map(({ id, spend, views, clicks, orders }) => { run += orders; const upTo = fresh ? Math.min(got, r(got * run / fresh)) : 0, n = upTo - done; done = upTo; return { id, spend, views, clicks, orders: n }; });
}
/** One or more months of one or all channels. The figures per click and per krona only count ads that can be clicked. */
export function sum(months, id) {
  const all = months.flatMap(h => (h.ads || []).filter(x => !id || x.id === id).map(x => ({ ...x, sales: x.orders * h.shelf })));
  const add = (k, list = all) => list.reduce((a, x) => a + x[k], 0), hit = all.filter(x => find(x.id).ctr), t = { spend: add('spend'), views: add('views'), clicks: add('clicks'), orders: add('orders'), sales: add('sales'), clickSpend: add('spend', hit) };
  return { ...t, cpc: t.clicks ? t.clickSpend / t.clicks : null, rate: t.clicks ? t.orders / t.clicks * 100 : null, roas: t.clickSpend ? t.sales / t.clickSpend : null };
}

/** How the marketing manager divides a budget: more to what sold most for each krona in the last three closed months, less to the rest.
    Channels that can't be clicked get a fixed part, larger when few know the brand, and on events that build reputation when many do. It is judged on the past, so it can be wrong when the market turns. */
export function divide(s, total) {
  const h = s.history.filter(x => x.ads).slice(-3), was = h[h.length - 1]?.ads || [], out = { own: 1 }, list = C.channels.filter(c => c.cost);
  if (total < 40000) return { ...out, social: total };
  const quiet = s.awareness < 35 ? 0.35 : 0.2, wide = total * quiet >= 40000 && s.awareness < 45, share = { outdoor: wide ? quiet : 0, community: wide ? 0 : quiet };
  const click = list.filter(c => c.ctr), sold = click.map(c => { const t = sum(h, c.id); return t.spend ? t.sales / t.spend : null; }), known = sold.filter(v => v !== null), usual = known.length ? known.reduce((a, v) => a + v, 0) / known.length : 1;
  const spent = click.reduce((a, c) => a + (was.find(x => x.id === c.id)?.spend || 0), 0);
  const weight = click.map((c, i) => Math.max(0.15, spent ? (was.find(x => x.id === c.id)?.spend || 0) / spent : 1 / click.length) * Math.min(2, Math.max(0.4, usual ? (sold[i] ?? usual) / usual : 1))), all = weight.reduce((a, w) => a + w, 0);
  click.forEach((c, i) => { share[c.id] = (1 - quiet) * weight[i] / all; });
  let left = total;
  for (const c of list.slice().sort((a, b) => share[b.id] - share[a.id])) { out[c.id] = Math.min(c.most, left, Math.round(total * share[c.id] / c.step) * c.step); left -= out[c.id]; }
  for (const c of list) { const more = Math.min(left, c.most - out[c.id]); out[c.id] += more; left -= more; } // what rounding and full channels left over
  return out;
}
/** Sets the total. With the manager in charge they divide it, otherwise the player's own split is kept. */
export function budget(s, to) {
  const p = s.plan, was = total(p.ads);
  if (p.adsBy || !was) { p.adTotal = to; p.ads = divide(s, to); return; }
  for (const c of C.channels) if (c.cost && p.ads[c.id]) p.ads[c.id] = Math.min(c.most, Math.round(p.ads[c.id] * to / was / c.step) * c.step);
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
