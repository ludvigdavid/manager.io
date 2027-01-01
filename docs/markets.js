// Countries the company sells to besides Sweden. Each one has its own customers, competitors, currency and economy, while the shoes, the premises and the managers are shared.
// A country is played with the same rules as home: view() dresses it up as a company of its own, and the rest of the game reads it like any other. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Pc from './prices.js';
import * as M from './rivals.js';
import * as Y from './economy.js';
import * as K from './customers.js';
import * as Ads from './ads.js';
import * as S from './strategy.js';
import * as Pay from './pay.js';
import * as Ld from './lands.js';
import * as Lab from './lab.js';

const r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
export const info = id => C.markets.find(x => x.id === id);
/** Countries that have been decided on. Those that are still being prepared have months left in wait. */
export const list = s => s.markets || [];
export const get = (s, id) => list(s).find(x => x.id === id);
export const open = s => list(s).filter(x => !x.wait);
const cost = (s, v) => Pay.cost(s, v);
export const entry = (s, id) => cost(s, info(id).entry), office = (s, id) => cost(s, info(id).office), closing = (s, id) => 3 * office(s, id) + Ld.notice(s, id);
/** What a country costs a month whatever it sells: the office and whoever runs it. */
export const running = (s, id) => office(s, id) + Ld.wage(s, id);

function rnd(o) { // own random numbers, so a country never changes the luck at home
  o.seed = (o.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(o.seed ^ (o.seed >>> 15), 1 | o.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** The world outside, which moves whether the company is there or not: the economy and the exchange rate of every country. rate is compared with the usual one. */
export function world(seed, month = 0) {
  return Object.fromEntries(C.markets.map((x, i) => { const w = { seed: (seed ^ (0x3c6ef372 + i * 7919)) | 0, rate: 1, rates: [], eco: null }; w.eco = Y.start(w.seed, month); w.rate = 1 + (rnd(w) - 0.5) * 0.06; w.rates = [w.rate]; return [x.id, w]; }));
}
export function pass(s, month) {
  for (const x of C.markets) { const w = s.world[x.id]; Y.pass(w.eco, month); w.rate = clamp(w.rate + (1 - w.rate) * 0.04 + (rnd(w) + rnd(w) - 1) * x.swing, 0.72, 1.35); w.rate = r(w.rate * 1000) / 1000; w.rates = [...w.rates, w.rate].slice(-24); }
}
/** Kronor for one unit of the currency today. */
export const rate = (s, id) => info(id).rate * s.world[id].rate;
/** The price in kronor, at today's rate or as customers there feel it, at the usual one. */
export const inKr = (s, mk, price = mk.price) => r(price * rate(s, mk.id)), felt = mk => mk.price * info(mk.id).rate;
export const priceRange = (s, id) => { const x = info(id), step = x.step, at = v => r(v * x.dear / x.rate / step) * step; return [at(C.price.min), at(E.topPrice(s)), step]; };

/** The start in a new country: nobody knows the brand, though a good name at home helps a little. */
export function enter(s, id) {
  const x = info(id), [lo, hi, step] = priceRange(s, id);
  return { id, seed: (s.seed ^ (s.month * 2654435 + x.name.length * 977)) | 0, since: s.month, wait: x.wait, price: clamp(r(s.plan.price * x.dear / x.rate / step) * step, lo, hi), held: null, until: 0, ads: 0, agent: false, shops: 0,
    crowd: null, aware: 3 + s.awareness * 0.04 + (Lab.studied(s, id) ? 7 : 0), brand: 26 + s.brand * 0.3 + (Lab.studied(s, id) ? 5 : 0), sat: 60, customers: K.none(), rivals: M.newMarket((s.seed ^ s.month * 31) | 0, x.rivals), total: 0 };
}
/** The country as if it were a company of its own. size: how many buyers there are compared with Sweden, dear: what people are used to paying. A company from abroad sells less than one of their own, and has to pay more to be noticed. */
export function view(s, mk) {
  const x = info(mk.id), w = s.world[mk.id];
  return { ...s, abroad: mk.id, rivals: mk.rivals, crowd: mk.crowd || null, held: null, life: s.life, eco: w.eco, brand: mk.brand, awareness: mk.aware, sat: mk.sat, customers: mk.customers, retailers: mk.shops / x.size, scale: 0.5 * x.size, wide: x.size * x.adCost * 1.6, dear: x.dear, taste: x.taste, seasons: x.season, market: { factor: 1, months: 0 },
    plan: { ...s.plan, price: felt(mk), promo: 'none', ads: split(s, mk) }, history: past(s, mk.id), own: s.history };
}
/** The closed months in one country, in the shape the rest of the game reads. */
export const past = (s, id) => s.history.flatMap(h => { const x = h.abroad?.find(y => y.id === id); return x ? [{ ...x, m: h.m, pl: { revenue: x.rev, pretax: x.left } }] : []; });
// An agency there divides the money: clicks first, and the rest on being seen when there is enough
function split(s, mk) { const n = mk.ads, k = info(mk.id).size; if (!n) return {}; const wide = n > 60000 * k ? 0.3 : 0, few = n > 40000 * k ? 0.25 : 0; return { social: n * (1 - wide - few), creators: n * few, community: n * wide }; }

/** What customers want this month in every open country. */
export function orders(s, noise) {
  return open(s).map(mk => { const v = view(s, mk), d = E.demand(v), led = Ld.lead(s, mk), shake = () => led * (noise ? 0.9 + rnd(mk) * 0.2 : 1); return { mk, v, d, want: { online: r(d.online * shake()), wholesale: mk.agent ? r(d.wholesale * shake()) : 0 }, push: d.market, pull: M.playerPull(v), pulls: E.pulls(v) }; });
}
/** Sells what the country got of the stock. goods is what those pairs cost. L are the ledger's helpers. Returns the month's figures. */
export function sell(s, o, units, goods, L) {
  const { mk, d, want } = o, x = info(mk.id), kr = inKr(s, mk), online = Math.min(want.online, units), whole = Math.min(want.wholesale, units - online), sold = online + whole, wanted = want.online + want.wholesale;
  const web = online * kr, shop = whole * r(kr * C.wholesaleShare), rev = web + shop, wait = S.choice(s, 'terms').months;
  L.result('abroad', rev); L.cash('fromCustomers', web); if (shop) { if (wait) { s.b.receivables += shop; s.due.push({ in: wait, amount: shop }); } else L.cash('fromCustomers', shop); }
  L.result('goodsAbroad', -goods);
  const sent = r(sold * cost(s, x.freight)), duty = r(rev * x.duty), back = r(online * x.returns * cost(s, x.back)), agent = r(shop * x.agent), out = sent + duty + back + agent, ads = r(mk.ads), boss = Ld.wage(s, mk.id), rent = office(s, mk.id) + boss;
  L.spend('export', 'running', out); L.spend('adsAbroad', 'marketing', ads); L.spend('officeAbroad', 'running', rent);
  const wantAgain = Math.min(want.online, r(d.online ? want.online * d.again / d.online : 0)), again = Math.min(wantAgain, online), left = rev - goods - out - ads - rent; mk.total += left;
  return { id: mk.id, sold, online, shops: whole, want: wanted, missed: wanted - sold, rev, goods, sent, duty, back, agent, adCost: ads, office: rent, boss, left, price: mk.price, shelf: kr, rate: s.world[mk.id].rate, aware: r(d.aware), again, ads: Ads.share(d.paid, d.fresh, online - again), adsWant: want.online - wantAgain, wantAgain, fair: E.fairness(o.v, d), sales: { factor: o.push.factor, parts: o.push.parts, none: o.push.none, you: o.push.you } };
}
/** How the country reacts, and what the competitors there do. The same rules as at home. */
export function react(s, o, h, noise) {
  const { mk, v, d } = o, miss = h.missed / Math.max(1, h.want), q = E.quality(s);
  mk.brand = clamp(mk.brand + (q.target + h.fair - mk.brand) * 0.07 + Ads.lift(v.plan.ads, 'brand', E.adPower(v)) * (1 - mk.brand / 110) - (h.missed ? Math.min(3, 5 * miss) : 0) + (mk.sat - 60) * 0.02, 5, 100);
  mk.sat = clamp(mk.sat + (S.satisfactionPull(v, h.fair, miss) - mk.sat) * 0.25, 0, 100);
  mk.customers = K.pass(mk.customers, { fresh: h.online - h.again, again: h.again, refused: h.wantAgain - h.again, sat: mk.sat }).base;
  { const y = { ...v, brand: mk.brand, sat: mk.sat, customers: mk.customers }, m = Pc.mood(y); mk.sat = clamp(mk.sat + m.sat * 0.25, 0, 100); mk.brand = clamp(mk.brand + m.brand, 5, 100); Pc.month(y, h.online - h.again, v.plan.price); mk.crowd = y.crowd; }
  mk.aware = clamp(d.aware * 0.85, 3, 100);
  const room = mk.agent ? info(mk.id).shops * clamp((mk.brand + d.aware - 30) / 90, 0, 1.2) : 0; mk.shops = r(Math.max(0, mk.shops + (room - mk.shops) * (room > mk.shops ? 0.14 : 0.4) - mk.shops * miss * 0.15) * 10) / 10;
  Object.assign(h, { brand: r(mk.brand), sat: r(mk.sat), stores: mk.shops, base: K.size(mk.customers) });
  if (noise) {
    M.play(mk.rivals, v, { month: s.month, mood: 1, pull: o.pull, pulls: o.pulls, price: h.shelf, quality: s.plan.quality, ads: mk.ads / info(mk.id).size });
    const rev = mk.rivals.list.map(y => { const z = y.hist[y.hist.length - 1]; return z?.m === s.month ? z.rev : 0; }); h.market = { ...h.sales, all: sum(rev, y => y) + h.rev, rank: 1 + rev.filter(y => y > h.rev).length };
  }
  delete h.sales; delete h.wantAgain;
}
/** Keeps the choices inside what is possible. */
export function clean(s) {
  for (const mk of list(s)) { const [lo, hi, step] = priceRange(s, mk.id); mk.price = clamp(r(mk.price / step) * step, lo, hi); mk.ads = clamp(r(mk.ads / 1000) * 1000, 0, mostAds(mk.id)); }
  const p = s.plan; if (p.enter && (get(s, p.enter) || !info(p.enter))) p.enter = null; if (p.exit && !get(s, p.exit)) p.exit = null;
}
export const mostAds = id => r(300000 * info(id).size * info(id).adCost / 10000) * 10000;

/* ---------- Looking back ---------- */
/** All pairs in a month, home and abroad. */
export const all = h => { const a = h.abroad || []; return { want: h.want + sum(a, x => x.want), sold: h.sold + sum(a, x => x.sold), missed: h.missed + sum(a, x => x.missed) }; };
const ACC = ['abroad', 'goodsAbroad', 'export', 'adsAbroad', 'officeAbroad'];
/** What the countries added to the result, and the income statement without them. */
export const added = pl => sum(ACC, k => pl[k] || 0);
export function home(pl) { if (!ACC.some(k => pl[k])) return pl; const a = pl.abroad, g = a + pl.goodsAbroad, c = g + pl.export, n = added(pl); return { ...pl, revenue: pl.revenue - a, gross: pl.gross - g, contribution: pl.contribution - c, ebitda: pl.ebitda - n, ebit: pl.ebit - n, pretax: pl.pretax - n }; }
/** Sales and what is left in each country over some months. Sweden is what the shoes sold here leave after goods, delivery, ads, shops and service. The rest is shared. */
export function byMarket(months) {
  const h0 = sum(months, h => { const p = h.pl; return p.online + p.wholesale + p.material + p.making + p.shipping + p.marketing + p.salesStaff + p.service; }), out = [{ id: 'se', name: C.country, rev: sum(months, h => h.pl.online + h.pl.wholesale), sold: sum(months, h => h.sold), left: h0 }];
  for (const x of C.markets) { const l = months.flatMap(h => (h.abroad || []).filter(y => y.id === x.id)); if (l.length) out.push({ id: x.id, name: x.name, rev: sum(l, y => y.rev), sold: sum(l, y => y.sold), left: sum(l, y => y.left), n: l.length }); }
  return out;
}
/** The orders a manager counts on abroad in month m: last month's in each country, moved to its season. A new country gets a careful first order. */
export function expected(s, m) {
  const h = s.history[s.history.length - 1]; let n = 0;
  for (const mk of list(s)) { if (s.plan.exit === mk.id && m > s.month) continue; if (mk.wait > m - s.month) continue; const x = info(mk.id), l = h?.abroad?.find(y => y.id === mk.id), g = s.history[s.history.length - 2]?.abroad?.find(y => y.id === mk.id); const plan = l && !E.turning(s) ? clamp((1 + 0.35 * (mk.ads - l.adCost) / Math.max(l.adCost, 20000 * x.size)) * Math.pow(mk.price / l.price, -2.3), 0.4, 2) : 1; // the ads and the price that are planned there
    n += l ? plan * l.want * x.season[m % 12] / x.season[h.m % 12] * (g?.want ? clamp(l.want / g.want / (x.season[h.m % 12] / x.season[(h.m + 11) % 12]), 1, 1.4) : 1.2) : 40 * x.size + mk.ads / 1500; }
  return n * E.turned(s);
}
/** What is paid every month for the countries, whatever is sold. */
export const fixed = s => sum(list(s), mk => mk.wait ? 0 : running(s, mk.id) + mk.ads);

/* ---------- What the managers say, from closed months only ---------- */
const kr = n => E.fmt(n) + '\u00a0kr', k5 = v => Math.max(0, r(v / 5000) * 5000);
export const money = (id, v) => `${E.fmt(v)}\u00a0${info(id).cur}`;
/** What a small first campaign costs there: enough to be noticed. */
export const firstAds = id => k5(25000 * info(id).size * info(id).adCost);
/** The ad budget in one country: what the last months gave after goods and freight, and how much less the next krona gives. */
export function adView(s, mk) {
  if (mk.wait) return null;
  const x = info(mk.id), l = past(s, mk.id).slice(-3), was = l.length ? l[l.length - 1].adCost : 0; if (!l.length || mk.ads !== was && l.length) return l.length ? null : mk.ads ? null : { act: 'raise', from: 0, to: firstAds(mk.id), title: `Start advertising in ${x.in}`, why: 'Nobody knows us there, and nobody buys from a brand they have never seen.' };
  const paid = sum(l, y => y.adCost), left = sum(l, y => y.rev - y.goods - y.sent - y.duty - y.back - y.agent), again = sum(l, y => y.again) / Math.max(1, sum(l, y => y.online)), miss = sum(l, y => y.missed) / Math.max(1, sum(l, y => y.want));
  if (!paid) return { act: 'raise', from: was, to: firstAds(mk.id), title: `Start advertising in ${x.in}`, why: `${l[l.length - 1].aware} of 100 people know the brand there. Without ads it stays that way.` };
  const u = was / (50000 * x.size * x.adCost), less = u / (Math.exp(u) - 1), each = left * (1 - again * 0.5) / paid, next = each * less * (l[l.length - 1].aware < 40 ? 1.25 : 1), t = `Each krona of ads in ${x.in} left ${each.toFixed(2)} kr after goods, freight and returns, and the last krona about ${next.toFixed(2)}`;
  if (miss > 0.1) return null;
  if (next > 1.15) return { act: 'raise', from: was, to: Math.min(mostAds(mk.id), k5(was * 1.35)), title: `Raise the ads in ${x.in} to ${kr(Math.min(mostAds(mk.id), k5(was * 1.35)))}`, why: `${t}. There is more to win.` };
  if (next < 0.7 && s.month - mk.since > mk.wait + 7 && was) return { act: 'lower', from: was, to: k5(was * 0.7), title: `Lower the ads in ${x.in} to ${kr(k5(was * 0.7))}`, why: `${t}. A smaller budget keeps the best part.` };
  return null;
}
/** The price there, against what the shoes feel worth to customers in that country. */
export function priceView(s, mk) {
  const l = past(s, mk.id).slice(-3), h = l[l.length - 1], x = info(mk.id); if (l.length < 3 ) return null;
  const f = sum(l, y => y.fair) / 3, pair = sum(l, y => y.goods + y.sent + y.duty + y.back + y.agent) / Math.max(1, sum(l, y => y.sold)), miss = sum(l, y => y.missed) / Math.max(1, sum(l, y => y.want)), [lo, hi, step] = priceRange(s, mk.id), at = v => clamp(r(v / step) * step, lo, hi);
  if (pair > inKr(s, mk)) return { act: 'raise', from: mk.price, to: at(pair * 1.35 / rate(s, mk.id)), title: `We lose money on every pair in ${x.in}`, why: `A pair costs ${kr(pair)} with freight, customs and returns, and we get ${kr(inKr(s, mk))}.` };
  if (f <= -5) return { act: 'lower', from: mk.price, to: at(Math.max(mk.price * 0.88, pair * 1.25 / rate(s, mk.id))), title: `The price is high in ${x.in}`, why: `We ask ${money(mk.id, mk.price)}, and people there don\u2019t think that a brand they hardly know is worth that much.` };
  if (f >= 4 || miss > 0.12) return { act: 'raise', from: mk.price, to: at(mk.price * 1.08), title: `We could charge more in ${x.in}`, why: miss > 0.12 ? 'More people want the shoes than we can serve.' : `Customers find ${money(mk.id, mk.price)} cheap for what they get.` };
  return null;
}
/** A country that costs more than it gives, once it has had time to grow. Null when there is nothing to say. */
export function losing(s, mk) {
  const l = past(s, mk.id), a = l.slice(-6), t = f => sum(f, y => y.left); if (l.length < 8) return null;
  const now = t(a), before = t(l.slice(-12, -6)) * (l.length >= 12 ? 1 : 6 / Math.max(1, l.length - 6)); return now < 0 && now < before * 0.6 ? { left: now, before, months: l.length } : null;
}
/** Is it time to look abroad? When the home market is won and there is money for it. Says what is known, and that nobody knows how it goes. */
export function outlook(s, spare) {
  if (list(s).length >= C.markets.length || list(s).some(x => x.wait || past(s, x.id).length < 9)) return null;
  const h = s.history.slice(-6).filter(x => x.market), mean = f => sum(h, f) / h.length; if (h.length < 6) return null;
  const part = mean(x => (x.pl.online + x.pl.wholesale) / Math.max(1, x.market.all) * 100), a = all(h[h.length - 1]); if (part < 30 || a.missed > a.want * 0.1) return null;
  const fit = C.markets.filter(x => !get(s, x.id) && !(s.left || []).some(y => y.id === x.id) && Lab.studied(s, x.id)?.ok !== false).map(x => ({ x, need: entry(s, x.id) + 8 * (office(s, x.id) + Ld.wage(s, x.id, Ld.pick(s, x.id)) + firstAds(x.id)) })).filter(y => y.need <= spare), best = fit.sort((p, q) => (Lab.studied(s, q.x.id)?.ok === true) - (Lab.studied(s, p.x.id)?.ok === true) || q.x.size * q.x.taste[s.plan.quality] / (1 + q.x.duty * 3 + q.x.returns) - p.x.size * p.x.taste[s.plan.quality] / (1 + p.x.duty * 3 + p.x.returns))[0];
  return best ? { id: best.x.id, need: best.need, part, title: `We could try ${best.x.in}`, why: `We already have ${r(part)}% of the sales at home, so it gets harder to grow here. ${best.x.note} It costs ${kr(entry(s, best.x.id))} to start and ${kr(office(s, best.x.id) + Ld.wage(s, best.x.id, Ld.pick(s, best.x.id)))} a month, with a country manager, before anything is sold. I would set aside ${kr(best.need)} for the first months, and nobody can say how it goes.` } : null;
}
