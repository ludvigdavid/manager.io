// Marketing: what the money for each channel gives. The orders from clicks are a part of the demand in engine.js, so the figures add up with what is sold online.
import { COMPANY as C } from './company.js';

const r = Math.round, find = id => C.channels.find(c => c.id === id);
/** cost is an ordinary month. Every extra krona reaches fewer new people than the one before. 1 is what an ordinary month gives. */
export const reach = (c, spend) => c.cost ? (1 - Math.exp(-spend / (2 * c.cost))) / (1 - Math.exp(-0.5)) : spend ? 1 : 0;
/** The channels that run, with what they cost this month. Your own posts cost nothing. */
export const running = (ads = {}) => C.channels.filter(c => ads[c.id] > 0).map(c => ({ ...c, spend: c.cost ? ads[c.id] : 0, reach: reach(c, ads[c.id]) }));
export const total = ads => running(ads).reduce((a, c) => a + c.spend, 0);
/** What the channels add this month: 'aware' people who know the brand, 'brand' reputation. */
export const lift = (ads, key) => running(ads).reduce((a, c) => a + c[key] * c.reach, 0);
/** How often the ads are seen and clicked. Not every channel can be clicked. */
export const traffic = ads => running(ads).filter(c => c.cost).map(c => { const views = c.cpm ? r(c.cost / c.cpm * 1000 * c.reach) : 0; return { id: c.id, spend: c.spend, views, clicks: r(views * (c.ctr || 0)), buy: c.buy || 0 }; });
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
