// The other companies in the market. Each follows its own strategy with the same demand rules and costs as the player,
// but with old information, wrong forecasts and a habit that hurts it. Pure functions, no page code.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Y from './economy.js';
import * as Mk from './markets.js';
import * as Ch from './choice.js';
import * as Cl from './climate.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const r = Math.round, ten = (x, p = 1) => clamp(r(x / 10) * 10, 500, r(1900 * p));
// Those abroad play like one of the companies at home, with their own name, price and size
const DEFS = [...C.rivals, ...C.newcomers.map(x => ({ ...C.rivals.find(y => y.id === x.like), ...x })), ...C.markets.flatMap(m => [...m.rivals, ...m.newcomers].map(x => ({ ...C.rivals.find(y => y.id === x.like), ...x, land: m.id, size: m.size, dear: m.dear, taste: m.taste })))];
const info = Object.fromEntries(DEFS.map(x => [x.id, x]));
const dear = v => info[v.id].dear || 1;
export const about = v => info[v.id];
export const matter = v => C.qualities.find(q => q.id === v.quality);
export const shelf = v => r(v.price * (v.sale ? 0.75 : 1));
const lvl = v => v.p || 1; // prices and wages in the trade, 1 at the start
export const pairCost = v => r((matter(v).material + E.labour()) * lvl(v));
const size = v => v.b.cash + v.b.inventory + v.b.equipment;
export const solidity = v => size(v) > 0 ? clamp((size(v) - v.b.loan) / size(v) * 100, -99, 100) : -99;
export const MAX_LOAN = 2000000;
const KEEP = 24; // months of history

/** Own random numbers, so the rivals never change the player's own luck in a saved game. */
function rnd(m) {
  m.seed = (m.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(m.seed ^ (m.seed >>> 15), 1 | m.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function fresh(x) {
  const v = { id: x.id, quality: x.quality, price: x.price, brand: x.brand, aware: x.aware, shops: x.shops, sat: x.sat, lines: x.lines, ads: x.ads, fresh: x.fresh, model: 0, hold: 0, sale: 0, units: x.units, wants: [], closed: 0, moves: [], hist: [], red: 0 };
  v.b = { cash: x.cash, inventory: x.units * pairCost(v), equipment: x.lines * C.line.cost * 0.6, loan: x.loan }; v.cap = Math.max(100000, Math.min(500000, worthOf(v))); v.acc = null;
  return v;
}
/* The yearly reports, which are public. The figures of the year are added up month by month, and the report is made when December is closed. annual.js reads them. */
const worthOf = v => v.b.cash + v.b.inventory + v.b.equipment - v.b.loan, SUM = ['rev', 'goods', 'other', 'staff', 'wear', 'interest', 'tax'];
const book = (v, x) => { v.acc ||= { n: 0, ...Object.fromEntries(SUM.map(k => [k, 0])) }; for (const k in x) v.acc[k] += x[k]; };
const file = (v, y, acc = v.acc) => { v.books = [...(v.books || []).filter(k => k.y !== y), { y, ...acc, b: { gear: v.b.equipment, stock: v.b.inventory, owed: 0, cash: v.b.cash, loan: v.b.loan, bills: 0, cap: v.cap } }].slice(-6); };
/** The year before the player starts, played by themselves, so there is a report to read from the first day. What they own is what they start with. */
function yearBefore(m, seed) {
  const old = { seed: (seed ^ 0x1b873593) | 0, list: m.list.map(v => fresh({ ...first(v.id), id: v.id })) }, s = { plan: { price: C.price.start, quality: 'standard' }, history: [], rivals: old };
  for (let i = 0; i < 12; i++) play(old, s, { month: i, mood: 1, pull: 0, price: C.price.start, quality: 'standard', ads: 0, want: 0, margin: 0, served: 0 });
  for (const v of m.list) { const o = old.list.find(x => x.id === v.id), k = o.books?.at(-1); if (k) { const { y, b, ...acc } = k; file(v, 0, acc); } }
  return m;
}
/** Companies saved before there were reports: made from what is remembered about each month. */
export function oldBooks(m) {
  for (const v of m.list) { if (v.books) continue; v.cap ||= Math.max(100000, Math.min(500000, worthOf(v))); v.books = [];
    for (const y of [...new Set(v.hist.map(h => Math.floor(h.m / 12)))]) {
      const l = v.hist.filter(h => Math.floor(h.m / 12) === y); if (l.at(-1).m % 12 !== 11) continue; const of = f => l.reduce((a, h) => a + f(h), 0), rev = of(h => h.rev), pre = of(h => h.pre), goods = Math.min(rev * 0.8, of(h => h.sold) * pairCost(v)), wear = r(v.lines * C.line.cost / C.line.life) * l.length, interest = r(v.b.loan * 0.08 / 12) * l.length, rest = rev - goods - wear - interest - pre, staff = r(Math.max(0, rest) * 0.3);
      file(v, y + 1, { n: l.length, rev, goods: r(goods), other: rev - r(goods) - wear - interest - pre - staff, staff, wear, interest, tax: pre - of(h => h.net) }); v.books.at(-1).b.cash = l.at(-1).cash;
    } }
}
/** The four at home. Those who would otherwise come later are older and larger when they are there from the start, about like the one they resemble. */
const four = () => C.lineup.map(id => ({ id })), first = id => { const x = info[id], y = x.like && !x.land && C.lineup.includes(id) && C.rivals.find(z => z.id === x.like); return y ? { ...x, brand: y.brand, aware: y.aware, shops: y.shops, lines: y.lines, loan: y.loan, cash: y.cash, units: y.units, fresh: y.fresh, sat: y.sat } : x; };
export function newMarket(seed, defs = four()) {
  return yearBefore({ fit: 1, seed: (seed ^ 0x5bd1e995) | 0, list: defs.map(x => fresh(first(x.id))), flaws: flaws(seed) }, seed);
}
/** Some of them hide something that a buyer would have to pay for. Decided from the start, so nobody can try again. */
export function flaws(seed) {
  const out = {}, m = { seed: (seed ^ 0x2f6b1d3) | 0 }; for (const x of [...C.rivals, ...C.newcomers]) { const a = rnd(m), b = rnd(m), c = rnd(m); if (a < 0.4) out[x.id] = { id: ['returns', 'tax', 'lease'][Math.floor(b * 3)], share: 0.03 + c * 0.07 }; }
  return out;
}
/** Somebody new takes the place of one that was bought. The room in the market was already there, so all of their strength counts against the others. */
export function enter(s, id) { const v = fresh(info[id]); v.p = s.pay?.prices || 1; v.price = ten(v.price * v.p, v.p); v.entered = s.month; v.moves = [{ m: s.month - 1, icon: 'store', text: 'Entered the market' }]; s.rivals.list.push(v); }

/* ---------- Who takes customers from whom ---------- */
// How many would buy from a company if the others were as they usually are, with season and market mood left out. NORMAL is an ordinary company.
const NORMAL = 950;
const worthTo = v => matter(v).ref * lvl(v) * dear(v) * (0.86 + v.brand / 360);
/** The same rules as for the player: known brand, reputation, happy customers and price compared with what the shoe is worth. on and sh are divided between the groups of buyers. */
export function own(v, { grown = 1, strict = 1 } = {}) {
  if (v.closed) return { online: 0, shops: 0, on: Ch.nobody(), sh: Ch.nobody() };
  const x = info[v.id], q = matter(v), p = Ch.prefs(x.land), worth = worthTo(v), feel = Ch.name(v.brand, p) * q.reach * v.fresh * (x.taste?.[q.id] || (x.land ? 1 : C.taste[q.id])) * grown * Ch.service(v.sat, p), known = Ch.named(v.brand, p);
  const on = Ch.times(Ch.times(Ch.times(Ch.price(q.id, shelf(v) / worth - 1, p, strict), Ch.cares(v.sat, p)), known), 760 * Math.pow(v.aware / 50, 0.9) * feel * (x.size || 1)), sh = Ch.times(Ch.times(Ch.price(q.id, v.price / worth - 1, p, strict * C.choice.shops), known), v.shops * 26 * feel * (0.7 + v.aware / 170));
  return { online: Ch.total(on), shops: Ch.total(sh), on, sh };
}
const HABIT = 0.3;
/** What it pulls this month. Many buy where they bought last time, so a change is felt little by little. */
function pull(m, v, strict = 1, month = 0) {
  const x = info[v.id], o = own(v, { strict, grown: Ch.interest(m, x.land, v.quality, month) }); if (!v.was || v.closed) return { ...o, sum: Ch.add(o.on, o.sh) };
  const h = HABIT * Ch.prefs(x.land).habit, now = Ch.add(o.on, o.sh), k = Ch.each(g => (now[g] > 0 ? (now[g] * (1 - h) + v.was[g] * h) / now[g] : 1)), on = Ch.times(o.on, k), sh = Ch.times(o.sh, k);
  return { online: Ch.total(on), shops: Ch.total(sh), on, sh, sum: Ch.add(on, sh) };
}
/** What anyone in the trade can find out about the competitors before the start: price, size and how known they are. */
export const known = s => s.rivals.list.map(v => { const o = own(v), n = Math.min(o.online + o.shops, v.lines * C.line.capacity) / (o.online + o.shops); return { id: v.id, name: info[v.id].name, price: v.price, quality: v.quality, aware: r(v.aware), shops: r(v.shops), brand: r(v.brand), online: r(o.online * n / 10) * 10, wholesale: r(o.shops * n / 10) * 10 }; });
const TIER = { basic: 0, standard: 1, premium: 2 };
/** Who looks at whom when they set prices: the same kind of shoe most, very different ones hardly. */
const overlap = (a, b) => [1, 0.55, 0.2][Math.abs(TIER[a] - TIER[b])];
// They grow a little during the first year, the cheap one most, which GROWN allows for.
const GROWN = { low: 1.35, mid: 1.22, high: 1.18 }, began = {};
const START = id => began[id] ||= Ch.times((o => Ch.add(o.on, o.sh))(own(fresh(first(id)))), GROWN);
const firstOnes = at => (at ? C.markets.find(x => x.id === at).rivals : four());
Cl.changed(() => { for (const k in began) delete began[k]; });
/** An ordinary market: those who were there from the start, and an ordinary company in the player's place. */
const usual = at => began['in ' + (at || '')] ||= Ch.add(...firstOnes(at).map(x => START(x.id)), Ch.times(Ch.price('standard', 0, Ch.prefs(at)), C.choice.you * (at ? 0.5 * C.markets.find(x => x.id === at).size : 1)));
const placed = (m, v, month) => (v.entered === undefined ? Ch.times(START(v.id), Ch.interest(m, info[v.id].land, v.quality, month)) : Ch.nobody());

/* ---------- Copying ---------- */
/* A company that earns well and is seen by many gets imitators. Its yearly accounts are public, so the others see both sales and margin. heat (0 to 1) is how tempting it
   looks, and it follows a year or so after. A rival with money then brings out a pair of its own like the player's, a little cheaper, and gets better at it month by month.
   A new model makes the copies look old, a strong reputation protects, and another kind of shoe leaves them behind. Thin margins tempt nobody. */
const KEEN = { midtown: 1, neon: 0.8, holm: 0.45, pocket: 0.6 }, keen = v => KEEN[info[v.id].like || v.id] || 0.6;
// Cheap shoes are hard to live on for somebody who can't make as many, so a copy of a premium shoe takes the most
const POWER = { basic: 0.1, standard: 0.09, premium: 0.155 }, WORST = 0.42;
const kind = q => C.qualities.find(x => x.id === q);
/** The share of the player's orders that one rival's copy takes. */
export const taken = (s, v) => { const c = v.copy; if (!c || v.closed) return 0; return c.k * POWER[c.quality] * (0.6 + v.brand / 140) * (c.quality === s.plan.quality ? 1 : 0.35) * clamp(Math.exp(-2 * (c.price / Math.max(1, s.plan.price) - 0.93)), 0.4, 1.5) * clamp(2.35 - 1.5 * s.fresh, 0.5, 1.15) * clamp(1.45 - s.brand / 150, 0.75, 1.3); };
/** How many offer quick delivery and a service desk like the player's. What was special becomes what customers expect. */
export const matched = s => (s.rivals ? s.rivals.list.filter(v => v.serves && !v.closed).length : 0);
function tempt(m, s, you) {
  const h = m.heat ||= { quality: you.quality, v: 0 }; if (h.quality !== you.quality) { h.quality = you.quality; h.v *= 0.3; }
  // Mostly the margin. The number of buyers only has to be large enough to be worth the trouble
  h.v += (clamp((you.pull - 0.3) / 1.2, 0, 1) * clamp(((you.margin ?? 8) - 6) / 14, 0, 1) - h.v) * 0.07 * C.copying;
}

/* ---------- Price wars ---------- */
/* When the player cuts the price clearly, those who sell to the same people answer within a few months, whatever they had planned, and stop at what a pair costs them. The proud one waits
   the longest. When everybody is cheaper nobody stands out any more, so a price war moves few customers and takes the margin from everyone. */
const ANSWER = { basic: 0.55, standard: 0.5, premium: 0.4 }, CUT = 0.92;
const floorOf = v => (pairCost(v) + 65) * 1.25 / 0.8;
/** Remembers what the player used to charge, and which of the others still have an answer to give. */
function notice(m, s, you) {
  const p = s.plan.price / (s.pay?.prices || 1), w = m.war; if (!w || w.quality !== you.quality) { m.war = { quality: you.quality, was: p, at: null, done: {} }; return; }
  if (p < w.was * CUT && (w.at === null || p < w.low * CUT)) { w.at = you.month; w.low = p; w.done = {}; }
  else if (w.at !== null && p > w.low * 1.05) { w.at = null; w.was = p; w.done = {}; for (const v of m.list) if (v.peace) v.back = you.month + 2; }
  else if (w.at === null) w.was = p;
}
function answer(m, v, month, say) {
  const w = m.war; if (!w || v.closed || v.ruled) return;
  if (w.at !== null && !w.done[v.id] && month > w.at && overlap(v.quality, w.quality) >= 0.5) {
    const x = info[v.id], slow = x.way === 'proud' ? 0.4 : 1; if (rnd(m) > ANSWER[w.quality] * slow) return;
    w.done[v.id] = month; const near = overlap(v.quality, w.quality), to = ten(Math.max(v.price * (1 - (1 - w.low / w.was) * (near === 1 ? 0.85 : 0.45)), Math.min(v.price, floorOf(v))), lvl(v));
    if (v.price - to >= 20) { v.peace ||= v.price / lvl(v); say('tag', `Lowered the price from ${E.fmt(v.price)} to ${kr(to)} to answer yours`); v.price = to; v.hold = month + C.price.rivals; }
  } else if (v.back && month >= v.back) { const to = ten(v.peace * lvl(v), lvl(v)); if (to - v.price >= 20) { say('tag', `Raised the price from ${E.fmt(v.price)} to ${kr(to)} when yours went up`); v.price = to; v.hold = month + C.price.rivals; } v.peace = v.back = null; }
  if (v.peace && v.price >= v.peace * lvl(v) * 0.98) v.peace = null;
}
function imitate(m, v, s, you, month, say) {
  const h = m.heat, k = keen(v), q = kind(you.quality), c = v.copy, floor = (q.buy + 65) * lvl(v) * dear(v) * 1.12;
  if (v.ruled) { if (c) { say('x', 'Stopped selling its copy of your shoe'); v.copy = null; } return; } // the owner decides
  if (c) {
    const alive = h.v > 0.12 && c.quality === you.quality; c.k = clamp(c.k + (alive ? 0.07 : -0.12), 0, 1); c.left = alive ? 0 : c.left + 1;
    if (c.k <= 0) { say('x', 'Stopped selling its copy of your shoe'); v.copy = null; v.rest = month + 8; return; }
    if (alive && month >= c.hold) { const p = r(Math.max(floor, you.price * (0.95 - 0.05 * k)) / 10) * 10; if (Math.abs(p - c.price) >= 20) { say('tag', `${p < c.price ? 'Lowered' : 'Raised'} the price of its copy of your shoe from ${E.fmt(c.price)} to ${kr(p)}`); c.price = p; } c.hold = month + C.price.rivals; }
  } else if (h.v > 0.62 - 0.4 * k && v.b.cash > 600000 && month >= (v.rest || 0) && rnd(m) < 0.16 * k + 0.02) {
    const price = r(Math.max(floor, you.price * (0.95 - 0.05 * k)) / 10) * 10; v.b.cash -= 250000; book(v, { other: 250000 });
    v.copy = { quality: you.quality, price, k: 0.12, m: month, hold: month + C.price.rivals, left: 0 }; say('copy', `Brought out a ${q.name.toLowerCase()} shoe much like yours for ${kr(price)}`);
  }
  if (!v.serves && you.served >= 24 && h.v > 0.75 - 0.35 * k && v.b.cash > 700000 && rnd(m) < 0.09) { v.serves = true; say('truck', 'Offers quick delivery and a service desk, like you'); }
}
/** How the buyers are shared this month. you is the player's own pull, group by group. all: what everybody keeps of its pull in each group. factor: what the competitors do to the player's orders.
    parts: for each of them how much it adds or takes in percent, and to: how many of 100 who could have bought from the player that choose them instead. */
export function shared(s, you) {
  if (!s.rivals) return { all: Ch.each(() => 1), factor: 1, lost: 0, parts: [], none: 0, you: 100 };
  const m = s.rivals, at = s.abroad, strict = Y.strict(s), rows = m.list.map(v => ({ v, a: pull(m, v, strict, s.month).sum, usual: placed(m, v, s.month) })), { all, sum, rest } = Ch.split([you, ...rows.map(x => x.a)], usual(at), (m.size || 1) * (at ? 1 : C.size));
  const w = Ch.total(you) > 0 ? Ch.times(you, 1 / Ch.total(you)) : Ch.price(s.plan.quality, 0), of = f => 100 * Ch.total(Ch.each(k => w[k] * f(k) / sum[k]));
  const copies = m.list.map(v => taken(s, v)), copied = copies.reduce((a, x) => a + x, 0), lost = Math.min(WORST, copied), raw = rows.map(x => of(k => x.usual[k] - x.a[k])), before = Math.max(0.2, 1 + raw.reduce((a, x) => a + x, 0) / 100);
  const parts = rows.map((x, i) => { const copy = copied ? copies[i] / copied * lost * before * 100 : 0; return { id: x.v.id, effect: raw[i] - copy, copy, to: of(k => x.a[k]) + (copied ? copies[i] / copied * lost * of(k => you[k]) : 0) }; });
  return { all, lost, factor: 1 + parts.reduce((a, x) => a + x.effect, 0) / 100, parts, none: of(k => rest[k]), you: of(k => you[k]) * (1 - lost) };
}
/** A company from before 0.64: the market is made so large that its orders start where they were, and finds its own size over some years. */
export function fit(s) {
  if (!s.rivals || s.rivals.fit) return; const one = (x, h) => { const m = x.rivals; m.fit = 1; if (!h?.market?.factor) return; if (!x.abroad) m.from = x.month; const d = shared(x, E.pulls(x)), w = E.pulls(x), now = Ch.total(Ch.times(w, d.all)) / Math.max(1e-9, Ch.total(w)); m.size = r(clamp((h.market.factor / (1 - d.lost)) / now, 0.8, 2.5) * 1000) / 1000; };
  one(s, s.history.at(-1)); for (const mk of s.markets || []) one(Mk.view(s, mk), s.history.at(-1)?.abroad?.find(y => y.id === mk.id));
}
/** The rivals' effect on the player's demand. */
export const pressure = s => shared(s, E.pulls(s));
/** The player's strength as the rivals feel it. */
const playerPull = s => Ch.total(E.pulls(s)) / NORMAL;
/** Why somebody would choose one of the others: how much more, or less, it gives than the player for each thing, seen by those who could have bought from the player. 0.1 is about 10% more buyers. */
export function reasons(s, v) {
  const p = Ch.prefs(s.abroad), you = E.pulls(s), w = Ch.total(you) > 0 ? Ch.times(you, 1 / Ch.total(you)) : Ch.price(s.plan.quality, 0), care = Ch.total(Ch.each(k => w[k] * C.choice.price[k])) * p.price * Y.strict(s), d = E.demand(s), mine = E.quality(s), theirs = matter(v), ln = Math.log, level = (s.pay?.prices || 1) * (s.dear || 1);
  const fair = (q, brand) => q.ref * level * (0.86 + brand / 360), st = E.standing(s), a = fair(mine, st), b = worthTo(v);
  const cost = -care * (shelf(v) - E.shelfPrice(s)) / ((a + b) / 2), group = Ch.total(Ch.each(k => w[k] * ln(C.choice.mix[theirs.id][k] / C.choice.mix[mine.id][k])));
  return [
    ['price', cost], ['shoe', care * (theirs.ref - mine.ref) * level / ((a + b) / 2) + group * 0.5], ['name', ln(Ch.name(v.brand, p) / Ch.name(st, p)) + care * (v.brand - st) / 360],
    ['known', 0.9 * ln(Math.max(3, v.aware) / Math.max(3, d.aware))], ['shops', (Math.min(1.5, v.shops / 20) - Math.min(1.5, s.retailers / 20)) * 0.6], ['service', ln(Ch.service(v.sat, p) / Ch.service(s.sat, p)) + (s.wait || 0) * 0.25], ['new', ln(v.fresh / s.fresh)],
  ].map(([id, n]) => ({ id, n }));
}

/* ---------- One month ---------- */
const kr = n => E.fmt(n) + '\u00a0kr';
/** Plays the month for every rival. you is the player's sales and price as they were this month. */
export function play(m, s, you) {
  const month = you.month, year = s.seasons || C.season, season = year[month % 12] * you.mood * 0.92;
  // The trade's new prices from February. Everyone raises theirs a little in the same month, whatever they do later
  const level = s.pay?.prices || 1; for (const v of m.list) if (level > lvl(v) + 1e-9) { const up = level / lvl(v) - 1; v.p = level; if (!v.closed) { const was = v.price; v.price = ten(v.price * (1 + up), level); if (v.price > was) v.moves = [{ m: month, icon: 'tag', text: `Raised the price from ${E.fmt(was)} to ${kr(v.price)} as costs went up` }, ...v.moves].slice(0, 12); } }
  tempt(m, s, you); notice(m, s, you);
  const at = info[m.list[0].id].land, strong = m.list.map(v => ({ v, o: pull(m, v, Y.strict(s), month) })), { all } = Ch.split([you.pulls || Ch.times(Ch.price('standard', 0, Ch.prefs(at)), C.choice.you * (at ? 0 : 1)), ...strong.map(x => Ch.times(x.o.sum, 1 - (x.v.out || 0)))], usual(at), (m.size || 1) * (at ? 1 : C.size));
  grow(m, month, s);
  for (const { v, o } of strong) {
    if (v.closed) { if (v.bought === undefined && v.entered === undefined) reopen(m, v, month); continue; }
    const start = worthOf(v), had = { ...v.acc }; if (v.due && month >= v.due.m) { v.b.cash -= v.due.n; book(v, { other: v.due.n }); delete v.due; } if (v.hot) { v.hot = r(v.hot * C.shares.cool * 1000) / 1000; if (v.hot < 0.01) delete v.hot; }
    v.was = Ch.each(k => r(o.sum[k] * 10) / 10); const got = { online: Ch.total(Ch.times(o.on, all)), shops: Ch.total(Ch.times(o.sh, all)) };
    sell(m, v, got, season * Y.lift(s, v.quality), month, year, r((you.want || 0) * taken(s, v) * 0.7));
    decide(m, v, s, you, month);
    { const div = v.paid?.m === month ? v.paid.n : 0, net = worthOf(v) - start + div, pl = Object.fromEntries(SUM.map(k => [k, v.acc[k] - (had[k] || 0)])); pl.other += pl.rev - SUM.slice(1).reduce((a, k) => a + pl[k], 0) - net; v.last = { m: month, net, div, pl }; } // the owners' month, to the krona
    if (month % 12 === 11 && !v.closed && v.acc) { file(v, Math.floor(month / 12) + 1); v.acc = null; }
  }
}

function sell(m, v, o, mood, month, year, copied = 0) {
  const shake = () => 0.92 + rnd(m) * 0.16, want = { online: r(o.online * mood * shake()), shops: r(o.shops * mood * shake()) }; // the cycle and the season are in the mood
  const cost = r(pairCost(v) * (1 - (v.help?.cut || 0))), cap = v.lines * C.line.capacity;
  // Forecast from the last three months, off by habit and by chance
  const x = info[v.id], past = v.wants.length ? v.wants.reduce((a, b) => a + b, 0) / v.wants.length : (o.online + o.shops) * 0.92;
  const guess = past * year[month % 12] * (1 + x.guess + (rnd(m) - 0.5) * 0.2);
  const make = clamp(r(guess * 1.08 - v.units), 0, cap), staff = Math.ceil(Math.max(make, cap * 0.45) / C.worker.output) * r(C.worker.wage * lvl(v));
  v.units += make; const worth = v.b.inventory + make * cost;
  const online = Math.min(want.online, v.units), shops = Math.min(want.shops, v.units - online), sold = online + shops, wanted = want.online + want.shops;
  const goods = v.units ? r(worth * sold / v.units) : 0; v.units -= sold; v.b.inventory = v.units ? worth - goods : 0;
  const used = v.units || sold ? worth - v.b.inventory : 0;
  // The copies are bought finished from a supplier, pair by pair
  const extra = v.copy ? r(copied * (v.copy.price - (kind(v.copy.quality).buy + 65) * lvl(v))) : 0, more = v.copy ? copied * v.copy.price : 0;
  const rev = online * shelf(v) + shops * r(v.price * C.wholesaleShare) + more;
  const wear = Math.min(v.b.equipment, r(v.lines * C.line.cost / C.line.life));
  const running = r((online * 65 + C.overhead.rent + C.overhead.rivals + v.shops / C.rep.retailers * C.rep.wage + x.care) * lvl(v)) + (staff - Math.min(staff, r(make * E.labour() * lvl(v)))) + v.lines * C.line.rent + r(rev * x.office) + v.ads * 25000 + (v.serves ? r(38000 * lvl(v)) + online * 30 : 0) + (more - extra) - (v.help?.office || 0);
  const model = v.model ? r(C.model.cost / C.model.months) : 0;
  const interest = r(v.b.loan * 0.08 / 12) + (v.b.cash < 0 ? r(-v.b.cash * E.OVERDRAFT_RATE / 12) : 0);
  const pre = rev - used - running - model - wear - interest;
  // Tax is paid as they go, and a loss gives nothing back
  const tax = pre > 0 ? r(pre * E.TAX) : 0, net = pre - tax;
  v.b.equipment -= wear;
  v.b.cash += rev - make * cost - running - model - interest - tax;
  const people = r((v.shops / C.rep.retailers * C.rep.wage + x.care + (v.serves ? 38000 : 0)) * lvl(v)) + (staff - Math.min(staff, r(make * E.labour() * lvl(v)))), bought = more - extra;
  book(v, { n: 1, rev, goods: used + bought, staff: people, other: running - people - bought + model, wear, interest, tax });
  const miss = wanted ? (wanted - sold) / wanted : 0; v.out = r(Math.min(0.6, miss) * 100) / 100; // those who found an empty shelf buy from somebody else
  const q = matter(v), value = q.ref * lvl(v) * dear(v) * (0.86 + v.brand / 360), fair = clamp((value - shelf(v)) / value, -0.4, 0.3) * 30;
  v.sat = clamp(v.sat + (x.sat + fair * 0.6 - miss * 70 - v.sat) * 0.25, 0, 100);
  v.brand = clamp(v.brand + (q.target + fair + x.lift - v.brand) * 0.07 + (v.sat - 60) * 0.02 - (v.sale ? 1.6 : 0) - Math.min(2, miss * 4), 5, 96);
  v.aware = clamp((v.aware + v.ads * 7 * (1 - v.aware / 100)) * 0.88 + 3, 5, 96);
  const room = x.shops * (0.7 + v.brand / 180); v.shops = clamp(v.shops + (room - v.shops) * 0.1 - v.shops * miss * 0.1, 0, 60);
  v.fresh = Math.max(0.6, v.fresh - 0.012);
  v.wants = [...v.wants, wanted / year[month % 12]].slice(-3); { const a = v.wants.reduce((t, b) => t + b, 0) / v.wants.length; v.usual = r(((v.usual ?? a) + (a - (v.usual ?? a)) * 0.08) * 10) / 10; }
  v.red = net < 0 ? v.red + 1 : 0;
  v.hist = [...v.hist, { m: month, sold: sold + copied, made: make, want: wanted, rev, pre, net, price: shelf(v), brand: r(v.brand), sat: r(v.sat), cash: v.b.cash }].slice(-KEEP);
}

/** What the company does for next month. It only sees what everyone can see: prices, campaigns and its own numbers. */
function decide(m, v, s, you, month) {
  const x = info[v.id], h = v.hist, now = h[h.length - 1], say = (icon, text) => { v.moves = [{ m: month, icon, text }, ...v.moves].slice(0, 12); };
  const avg = v.wants.reduce((a, b) => a + b, 0) / v.wants.length, last3 = h.slice(-3), margin = share(last3);
  const poor = v.b.cash < 150000, cap = v.lines * C.line.capacity;
  const price = (p, why) => { p = ten(p, lvl(v)); if (month < v.hold || Math.abs(p - v.price) < 20) return; say('tag', `${p < v.price ? 'Lowered' : 'Raised'} the price from ${E.fmt(v.price)} to ${kr(p)}${why}`); if (p > v.price && v.fresh < 1.1) { const up = Math.max(0, p / v.price - 1 - 0.04); v.sat = clamp(v.sat - up * 90, 0, 100); v.brand = clamp(v.brand - up * 25, 5, 96); } v.price = p; v.hold = month + C.price.rivals; };

  if (v.model && --v.model === 0) {
    const flop = rnd(m) < x.flop; v.fresh = flop ? 0.94 : 1.12;
    v.hold = 0; say('pen', flop ? 'Released a new model that few people liked' : 'Released a new model');
  }
  if (v.sale && --v.sale === 0) say('percent', 'Ended the sale');
  answer(m, v, month, say);

  // Price, now and then and each in its own way. A new one holds for a season, or until the next model
  if (month % x.every === x.at || (x.way === 'trend' && v.fresh > 1.1)) {
    const others = [...m.list.filter(b => b !== v && !b.closed).map(b => ({ price: shelf(b), quality: b.quality })), { price: you.price, quality: you.quality }], year12 = share(h.slice(-12));
    // What happens to every seller: fewer orders than one is used to press the price down as long as there is something left to give, and full lines or long losses press it up
    if (h.length >= 6 && avg < v.usual * (x.way === 'proud' ? 0.8 : 0.9) && year12 > 4) price(Math.max(v.price * 0.94, floorOf(v) * 0.95), ' as fewer bought');
    // With many sellers and good profits, somebody always gives a little to win customers from the others
    else if (h.length >= 12 && year12 > C.choice.fat && avg < v.usual * 1.06 && live(m).length > 3) price(Math.max(v.price * (x.way === 'proud' ? 0.98 : 0.965), floorOf(v)), ' to win customers from the others');
    else if (h.length >= 6 && (avg > cap * 0.97 && v.lines >= x.most && year12 < 25 || year12 < -3)) price(v.price * 1.04, year12 < -3 ? ' after a year of losses' : ' as it couldn\u2019t make enough');
    if (x.way === 'cheapest') { // follows the lowest price down, and forgets what a pair costs
      const low = Math.min(...others.map(b => b.price));
      if (v.red > 3) price(v.price * 1.07, ' after months of losses'); else if (low * 0.97 < v.price) price(Math.max(low * 0.95, v.price * 0.9, 620 * lvl(v) * dear(v)), ' to stay the cheapest'); else if (margin > 6) price(v.price * 0.97, ' to win more customers');
    } else if (x.way === 'proud') { // sees every good month as a reason to charge more, and is slow to back down
      if (v.red > 4) price(v.price * 0.93, ' after a long period of losses'); else if (margin > 4 && avg > v.usual * 0.97 && v.price < 1640 * lvl(v) * dear(v)) price(v.price * 1.03, '');
    } else if (x.way === 'trend') { // charges for news, then has to give way
      price((v.fresh > 0.99 ? 1190 : v.fresh > 0.9 ? 1090 : 980) * lvl(v) * dear(v), v.fresh > 0.99 ? ' for the new model' : ' as interest cooled');
    } else { // copies the others with the same kind of shoe, half a step behind
      const near = others.filter(b => b.quality === v.quality); if (near.length) price(v.price + (near.reduce((a, b) => a + b.price, 0) / near.length - v.price) * 0.5, ' to follow the others');
    }
  }
  // Stock that did not sell
  if (!v.sale && !x.never && v.units > avg * x.saleAt) { v.sale = 2; say('percent', 'Started a sale, 25% off for two months'); }
  // A new model
  if (!v.model && v.fresh < x.renew && v.b.cash > C.model.cost * 0.8) { v.model = C.model.months; say('pen', 'Started work on a new model'); }
  // Growing, on borrowed money if that is the habit
  if (avg * 1.05 > cap && v.lines < x.most && !poor) {
    const loan = x.borrows && v.b.loan + 400000 <= MAX_LOAN ? 400000 : 0;
    if (v.b.cash + loan > C.line.cost * x.safe) { v.b.loan += loan; v.b.cash += loan - C.line.cost; v.b.equipment += C.line.cost; v.lines++; say('factory', loan ? 'Borrowed for another production line' : 'Bought another production line'); }
  }
  imitate(m, v, s, you, month, say);
  // Marketing
  const before = v.ads;
  if (poor) v.ads = Math.max(0, v.ads - 1); else if (x.follows && month % 3 === 1) v.ads = clamp(v.ads + (you.ads / 25000 > v.ads ? 1 : 0), 0, 4); else if (v.ads < x.ads && margin > 0) v.ads++;
  if (rnd(m) < x.splash && v.b.cash > 500000) { v.b.cash -= 150000; book(v, { other: 150000 }); v.aware = clamp(v.aware + 16, 0, 96); say('horn', 'Ran a big campaign'); }
  else if (v.ads !== before && Math.abs(v.ads - x.ads) >= 1) say('horn', v.ads > before ? 'Spends more on marketing' : 'Cut back on marketing');
  // Short of money: borrow, then sell a line, then close
  if (v.b.cash < 0) {
    if (v.b.loan + 300000 <= MAX_LOAN && solidity(v) > 15) { v.b.loan += 300000; v.b.cash += 300000; say('bank', 'Borrowed to cover its losses'); }
    else if (v.lines > 1) { const left = r(v.b.equipment / v.lines); v.lines--; v.b.equipment -= left; v.b.cash += left; say('factory', 'Sold a production line to get cash'); }
    else if (v.b.cash < -300000) { v.closed = 1; v.sale = 0; v.model = 0; say('x', 'Closed down when the money ran out'); }
  } else if (v.b.cash > 900000 && v.b.loan) { const back = Math.min(v.b.loan, 200000); v.b.loan -= back; v.b.cash -= back; }
  else if (v.pays && v.b.cash > C.shares.pays + 200000) { const n = v.b.cash - C.shares.pays; v.b.cash -= n; v.paid = { m: month, n }; say('coins', `Paid ${kr(n)} in dividend to its owners`); }
  else if (v.b.cash > 2500000) { v.b.cash -= 1000000; v.paid = { m: month, n: 1000000 }; say('coins', `Paid ${kr(1000000)} in dividend to its owners`); }
}
/* ---------- How a market grows up ---------- */
/* Good profits draw new companies, and long losses drive some away. So the supply follows the profits, and prices move towards the level where an ordinary company only just gets a fair return.
   rich (0 to 1) is how good the trade looks from outside. The yearly reports are public, so it follows about a year after. */
const live = m => m.list.filter(v => !v.closed);
/** What the companies earn a year on the money that is tied up in them, by the last twelve months. */
export function returns(m) { const l = live(m).filter(v => v.hist.length >= 6), cap = l.reduce((a, v) => a + Math.max(300000, worthOf(v) + v.b.loan), 0); return cap ? l.reduce((a, v) => a + v.hist.slice(-12).reduce((t, h) => t + h.pre, 0) * 12 / Math.min(12, v.hist.length), 0) / cap : 0; }
function grow(m, month, s) {
  if (!s.history.length && !s.abroad) return; // the year before the game
  const [low, high] = C.choice.rich, look = Math.max(clamp((returns(m) - low) / (high - low), 0, 1), (m.heat?.v || 0) * 0.9); m.rich = r(((m.rich ?? 0.25) + (look - (m.rich ?? 0.25)) * 0.08) * 1000) / 1000;
  if (m.size) { m.size = r((m.size + (1 - m.size) * 0.015) * 1000) / 1000; if (Math.abs(m.size - 1) < 0.01) delete m.size; }
  for (const v of live(m)) { const h = v.hist.slice(-24); if (live(m).length > 2 && h.length === 24 && share(h) < C.choice.left && share(h.slice(-6)) < 0 && rnd(m) < 0.07) { v.closed = 1; v.sale = v.model = 0; v.copy = null; v.moves = [{ m: month, icon: 'x', text: 'Left the market after years of losses' }, ...v.moves].slice(0, 12); } }
  if (month < (m.next ?? 14) || live(m).length >= C.choice.most || rnd(m) > C.choice.entry * m.rich) return;
  const at = info[m.list[0].id].land, pool = (at ? C.markets.find(x => x.id === at).newcomers : C.newcomers).filter(x => !m.list.some(v => v.id === x.id) && !(m.enter || []).some(y => y.id === x.id)); if (!pool.length) return;
  // They go where the most is earned: a pair like the one with the best margin, the player's included
  const best = live(m).map(v => [v.quality, share(v.hist.slice(-12))]).concat([[s.plan.quality, (m.heat?.v || 0) * 25]]).sort((a, b) => b[1] - a[1])[0][0], pick = pool.find(x => info[x.id].quality === best) || pool[0];
  enter({ ...s, rivals: m, month }, pick.id); const v = m.list.at(-1), like = live(m).filter(x => x !== v && x.quality === v.quality); if (like.length) v.price = ten(Math.max(floorOf(v), like.reduce((a, x) => a + x.price, 0) / like.length * 0.96), lvl(v));
  m.next = month + 8 + Math.floor(rnd(m) * 8);
}
/** Someone buys the name and starts again, smaller, eight months later, if the trade looks worth it. */
function reopen(m, v, month) {
  if (++v.closed <= 8 || live(m).length > 2 && (m.rich ?? 0.3) < 0.2) return;
  const x = info[v.id], moves = v.moves, hist = v.hist;
  Object.assign(v, fresh({ ...x, brand: Math.max(30, v.brand - 8), aware: x.aware * 0.75, shops: x.shops * 0.6, lines: 1, loan: 300000, cash: 600000, units: 300, fresh: 1.08 }), { was: null, usual: undefined, out: 0, moves: [{ m: month, icon: 'store', text: 'Is back with new owners' }, ...moves].slice(0, 12), hist });
}

/** Profit before tax as a share of sales, in percent, over a list of months. */
export const share = list => { const rev = list.reduce((a, h) => a + h.rev, 0); return rev ? list.reduce((a, h) => a + h.pre, 0) / rev * 100 : 0; };

/** What the player sold for in the market the rivals are in: at home without the countries abroad. */
const sales = h => h.pl.revenue - (h.pl.abroad || 0);
/** Everyone's figures for the latest month, the player included, sorted by share of sales. */
export function table(s) {
  const at = s.month - 1, h = s.history.find(x => x.m === at);
  const rows = s.rivals.list.map(v => { const x = v.hist[v.hist.length - 1], live = x && x.m === at; return { id: v.id, name: info[v.id].name, closed: !!v.closed, bought: v.bought !== undefined, rev: live ? x.rev : 0, price: v.closed ? 0 : shelf(v), brand: v.closed ? 0 : r(v.brand), margin: v.closed ? null : share(v.hist.slice(-12)), v }; });
  rows.push({ id: 'you', name: s.name, you: true, rev: h ? sales(h) : 0, price: E.shelfPrice(s), brand: r(s.brand), margin: h ? s.history.slice(-12).reduce((a, x) => a + x.pl.pretax, 0) / Math.max(1, s.history.slice(-12).reduce((a, x) => a + x.pl.revenue, 0)) * 100 : null });
  const all = rows.reduce((a, x) => a + x.rev, 0);
  for (const x of rows) x.share = all ? x.rev / all * 100 : 0;
  return rows.sort((a, b) => b.share - a.share || a.closed - b.closed);
}
/** The player's share month by month, for the months the rivals have been followed. */
export const shares = s => s.history.filter(h => h.market).slice(-12).map(h => ({ m: h.m, y: h.market.all ? sales(h) / h.market.all * 100 : 0, rank: h.market.rank }));
/** Growth-share matrix (BCG) for the player, over the last six months. lead is sales compared with the largest competitor.
    growth is the whole market against the same months a year earlier, or null while there is nothing to compare with. */
export const GROWING = 5;
export function position(s, until = s.month) {
  const list = s.history.slice(0, until).filter(h => h.market), now = list.slice(-6); if (!now.length) return null;
  const months = new Set(now.map(h => h.m)), before = s.history.filter(h => h.market && months.has(h.m + 12));
  const own = now.reduce((a, h) => a + sales(h), 0), all = l => l.reduce((a, h) => a + h.market.all, 0);
  const top = s.rivals.list.map(v => ({ name: info[v.id].name, rev: v.hist.filter(h => months.has(h.m)).reduce((a, h) => a + h.rev, 0) })).sort((a, b) => b.rev - a.rev)[0];
  const lead = top.rev ? own / top.rev : 9, growth = now.length === 6 && before.length === 6 ? (all(now) / all(before) - 1) * 100 : null;
  // Until the market can be measured it counts as growing, as it does for a new company
  const fast = growth === null || growth >= GROWING, cash = now.reduce((a, h) => a + ['fromCustomers', 'toSuppliers', 'staff', 'marketing', 'running', 'interest', 'tax'].reduce((x, k) => x + h.cf[k], 0), 0);
  return { id: fast ? (lead >= 1 ? 'star' : 'question') : (lead >= 1 ? 'cow' : 'dog'), lead, growth, rival: top.name, cash, cashShare: own ? cash / own * 100 : 0, months: now.length };
}
/** What the market did in one month. */
export const movesIn = (s, month) => s.rivals.list.flatMap(v => v.moves.filter(x => x.m === month).map(x => ({ ...x, id: v.id, name: info[v.id].name })));

export const canSale = v => !v.closed && !v.sale && !info[v.id].never;
/** News: the rival closest to the player starts a sale. */
export function startSale(s) {
  const l = s.rivals.list.filter(canSale).sort((a, b) => overlap(s.plan.quality, b.quality) - overlap(s.plan.quality, a.quality) || Math.abs(a.price - s.plan.price) - Math.abs(b.price - s.plan.price));
  const v = l[0]; v.sale = 2; v.moves = [{ m: s.month, icon: 'percent', text: 'Started a sale, 25% off for two months' }, ...v.moves].slice(0, 12);
  return info[v.id].name;
}
/** The effect each rival had on the player's orders, as an average over closed months. */
export const pushed = list => { const l = list.filter(h => h.market?.parts); return l.length ? [...new Set(l.flatMap(h => h.market.parts.map(p => p.id)))].map(id => info[id]).map(x => ({ id: x.id, name: x.name, effect: l.reduce((a, h) => a + (h.market.parts.find(p => p.id === x.id)?.effect || 0), 0) / l.length })) : []; };
export { playerPull };
