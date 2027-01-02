// The state of the economy: a business cycle with uneven length, and the usual season. It moves demand, prices and interest for everyone.
// The player never sees the phase, only indicators and news. Managers read the same indicators and can be wrong. Pure functions.
import { COMPANY as C } from './company.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), r = Math.round;
function rnd(e) { // own random numbers, so the economy never changes the player's luck in a saved game
  e.seed = (e.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(e.seed ^ (e.seed >>> 15), 1 | e.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (e, a, b) => a + rnd(e) * (b - a);
// Where activity is heading in each phase (-1 to 1) and how many months it lasts
const PHASES = { boom: [[0.6, 1], [6, 15]], slowdown: [[-0.35, -0.1], [3, 9]], recession: [[-1, -0.55], [5, 13]], recovery: [[0, 0.35], [5, 13]] };
const HEADS = {
  boom: [['Households spend more than in years', 'Shops are busy and it is hard to find staff.'], ['Wages rise and people spend', 'Restaurants, travel and clothes all sell more.']],
  slowdown: [['Fewer homes are sold', 'Buyers wait, and some economists say people have become more careful.'], ['Companies put off investments', 'Many wait to see what happens. Shops notice little so far.']],
  recession: [['Several large companies cut jobs', 'People save more and put off what they can do without.'], ['Shops report empty aisles', 'Customers compare prices and choose cheaper brands.']],
  recovery: [['More people find work again', 'Shops see a few more customers than last month.'], ['Households dare to spend a little more', 'It is a slow start, and nobody knows if it lasts.']],
};
function enter(e, phase) { const [to, months] = PHASES[phase]; e.phase = phase; e.target = between(e, ...to); e.left = Math.max(2, r(between(e, ...months) * C.cycle.length)); }

// Over the years people move towards better shoes, or towards cheaper ones. 1 is as far towards better as it gets. It has its own dice, so that the rest of the economy is the same as before
function aim(t) { t.to = Math.sign(rnd(t) - 0.5) * between(t, 0.3, 1); t.left = r(between(t, 24, 48)); }
const v = s => s.eco?.trend?.v || 0, LEAN = { basic: -0.22, standard: 0.05, premium: 0.3 };
export const fashion = (s, quality) => 1 + LEAN[quality] * C.cycle.trend * v(s);

/** A new company starts in ordinary times or on the way up. early: a saved game from before the cycle, which starts in the middle. */
export function start(seed, month = 0) {
  const e = { seed: (seed ^ 0x2545f491) | 0, level: 0, slow: 0, hist: [], head: null, trend: { seed: (seed ^ 0x51ed270b) | 0, v: 0, to: 0, left: 0 } };
  aim(e.trend);
  enter(e, rnd(e) < 0.6 ? 'recovery' : 'boom'); e.level = between(e, -0.05, 0.25); e.slow = 0;
  for (let i = 3; i > 0; i--) e.hist.push(look(e, month - i)); // everyone can read the last months in the paper
  return e;
}
/** What anyone can read: how households feel (100 is ordinary), what the central bank charges, what goods cost, and how many shops fail. */
function look(e, m) {
  return { m, mood: r(100 + 15 * e.level + 8 * (e.target - e.level) + between(e, -4, 4)), rate: r((C.cycle.rate + 0.018 * e.slow) * 1000) / 10, cost: r(100 * cost(e)), fails: Math.max(0, r(10 - 9 * e.level + between(e, -3, 3))), fine: r(100 * (1 + 0.3 * (e.trend?.v || 0))) };
}
/** One month passes. */
export function pass(e, month) {
  if (--e.left <= 0) { // a slowdown sometimes turns up again without a recession
    enter(e, { boom: 'slowdown', slowdown: rnd(e) < 0.3 ? 'recovery' : 'recession', recession: 'recovery', recovery: rnd(e) < 0.2 ? 'slowdown' : 'boom' }[e.phase]);
    e.tell = 1 + Math.floor(rnd(e) * 3); // the papers notice it later
  }
  e.level = clamp(e.level + (e.target - e.level) * 0.22 + between(e, -0.05, 0.05), -1, 1);
  const t = e.trend ||= { seed: (e.seed ^ 0x51ed270b) | 0, v: 0, to: 0, left: 0 }; if (--t.left <= 0) aim(t); t.v = clamp(t.v + (t.to - t.v) * 0.05, -1, 1);
  e.slow += (e.level - e.slow) * 0.14; // interest and goods follow later
  e.hist = [...e.hist, look(e, month)].slice(-60);
  if (e.tell && !--e.tell) { const [title, text] = HEADS[e.phase][Math.floor(rnd(e) * 2)]; e.head = { title, text, eco: true }; }
}

/* ---------- What it does ---------- */
const lvl = s => s.eco?.level || 0;
// In bad times people choose cheaper shoes: premium loses most, and basic wins a few of those customers
const HIT = { basic: -0.1, standard: 0.15, premium: 0.3 };
export const wave = (s, quality) => 1 + HIT[quality] * C.cycle.strong * lvl(s);
export const lift = (s, quality) => wave(s, quality) * fashion(s, quality);
/** Shops buy for what they think they will sell, so they swing more. */
export const shopLift = (s, quality) => (1 + (HIT[quality] + 0.06) * C.cycle.strong * lvl(s)) * fashion(s, quality);
/** How much more the price matters than usual. */
export const strict = s => 1 - 0.3 * lvl(s);
/** What used machines fetch: more when others want to grow. */
export const used = s => 1 + 0.15 * lvl(s);
const cost = e => 1 + 0.05 * e.slow;
export const goods = s => s.eco ? cost(s.eco) : 1;
/** What the loan costs more or less than usual. */
export const interest = s => C.cycle.rate - 0.025 + 0.018 * (s.eco?.slow || 0);
/** The risk that a shop fails and leaves its invoices unpaid, in a month. */
export const failing = s => clamp(C.cycle.risk * (1 - 10 * lvl(s)), 0, 0.25);

/* ---------- The season ---------- */
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, year = mean(C.season), ads = mean(C.adSeason);
/** 1 is an average month. Shops order for the month after. */
export const season = m => C.season[(m % 12 + 12) % 12] / year;
export const shopSeason = m => season(m + 1);
export const seasonOf = (m, shops = 0) => season(m) * (1 - shops) + shopSeason(m) * shops;
/** The price of being seen: dearest before Christmas, when everybody advertises, and higher in good times. */
export const adPrice = s => C.adSeason[s.month % 12] / ads * (1 + 0.08 * lvl(s));
export const adSeason = m => C.adSeason[m % 12] / ads;

/* ---------- How a manager reads it ---------- */
/** From the indicators of the last months, like anyone else. It can be wrong, most of all when things turn. */
export function read(s) {
  const h = s.eco?.hist || []; if (h.length < 3) return { id: 'normal', mood: 100, change: 0 };
  const a = h.slice(-2), b = h.slice(-5, -2), mood = mean(a.map(x => x.mood)), change = b.length ? mood - mean(b.map(x => x.mood)) : 0;
  return { id: mood < 92 ? change > 4 ? 'rising' : 'weak' : change < -6 ? 'falling' : mood > 109 ? 'strong' : 'normal', mood, change };
}
/** What the reading makes a manager count on for the coming month, as a share of ordinary orders compared with last month. */
export const lean = s => clamp(1 + read(s).change * 0.004, 0.93, 1.07);
