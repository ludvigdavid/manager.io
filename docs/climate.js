// What kind of market a company starts in. Every new company can get its own: what customers care about, who the competitors are, what things cost, what the bank allows and much more.
// A seed first draws a few hidden causes (rich customers, costly labour...). Every factor then lands somewhere in its range, partly after the causes and partly by its own luck, so that things that belong together move together.
// The result is kept in the saved company (s.climate), so that later versions never change a market that somebody plays in. use() writes it into COMPANY, which everything else reads.
// The player is never told what the market is like, only what anyone could find out. Pure functions, apart from use().
import { COMPANY as C } from './company.js';

// W rich customers, M a mature market, L costly labour, T open trade, D digital habits, C easy money, F fast fashion, U unsettled times
export const CAUSES = ['W', 'M', 'L', 'T', 'D', 'C', 'F', 'U'];
// Where the value is in company.js (@id finds something in a list, * is all of them, | is several places), its lowest and highest value, and the causes it follows.
// x: the range is a multiple of the ordinary value. r: whole numbers. s: rounded to so much. hard: 1 when high is harder for the player, -1 when low is, 0 when it only suits some plans. late: only read when a company starts
export const FACTORS = [
  // What customers care about
  ['prefs.mix.low', 0.6, 1.6, { W: -0.7, M: 0.3 }, { x: 1, hard: 0 }],
  ['prefs.mix.mid', 0.75, 1.3, { M: 0.3 }, { x: 1, hard: 0 }],
  ['prefs.mix.high', 0.6, 1.6, { W: 0.75 }, { x: 1, hard: 0 }],
  ['prefs.price', 0.75, 1.4, { W: -0.5, M: 0.3, D: 0.4 }, { x: 1, hard: 1 }],
  ['prefs.name', 0.5, 1.8, { F: 0.4, W: 0.3, M: 0.3 }, { x: 1, hard: 1 }],
  ['prefs.service', 0.6, 1.7, { D: 0.4, W: 0.3 }, { x: 1, hard: 0 }],
  ['prefs.habit', 0.6, 1.35, { F: -0.7, M: 0.3 }, { x: 1, hard: 0 }],
  ['taste.basic', 0.8, 1.3, { W: -0.4 }, { x: 1, hard: 0 }],
  ['taste.standard', 0.8, 1.3, {}, { x: 1, hard: 0 }],
  ['taste.premium', 0.8, 1.3, { W: 0.4 }, { x: 1, hard: 0 }],
  ['qualities.*.ref', 0.92, 1.12, { W: 0.5, T: -0.3, L: 0.3 }, { x: 1, s: 10, hard: -1 }],
  ['customers.back', 0.028, 0.055, { F: 0.5, W: 0.3 }, { hard: -1 }],
  ['customers.leave.at60', 0.07, 0.14, { F: 0.6, D: 0.3 }, { hard: 1 }],
  ['customers.leave.refused', 0.35, 0.85, { D: 0.6, M: 0.2 }, { hard: 1 }],
  ['crowd.up', 0.1, 0.24, { U: 0.4, W: 0.3 }, { hard: -1 }],
  // The market as a whole
  ['size', 0.8, 1.25, { W: 0.4 }, { hard: -1 }],
  ['choice.grows.basic.0', -0.1, 0.4, { M: -0.6, W: -0.4 }, { hard: -1 }],
  ['choice.grows.standard.0', -0.1, 0.5, { M: -0.7 }, { hard: -1 }],
  ['choice.grows.premium.0', -0.1, 0.6, { M: -0.5, W: 0.5 }, { hard: -1 }],
  ['choice.grows.*.1', 0.5, 1.6, { M: -0.6 }, { x: 1, r: 1, hard: 0 }],
  ['season.peaks', 0.35, 1.8, { F: 0.3, U: 0.3 }, { hard: 1 }],
  ['season.autumn', -0.2, 0.2, {}, { hard: 0 }],
  ['cycle.length', 0.55, 1.8, { U: -0.6 }, { hard: 0 }],
  ['cycle.strong', 0.4, 1.8, { U: 0.7 }, { hard: 1 }],
  ['cycle.trend', 0.4, 1.7, { F: 0.6 }, { hard: 0 }],
  // How long a model lasts
  ['model.fade', 0.008, 0.024, { F: 0.8 }, { hard: 1 }],
  ['model.flop', 0.05, 0.3, { F: 0.5, U: 0.3 }, { hard: 1 }],
  ['model.usual', 1.08, 1.28, { F: 0.6 }, { hard: -1 }],
  ['model.cost', 150000, 390000, { L: 0.5 }, { s: 5000, hard: 1 }],
  ['model.months', 2, 5, { L: 0.3, T: -0.3 }, { r: 1, hard: 1 }],
  // Competitors. Which four there are is drawn by itself, in lineup()
  ['rivals.@pocket.brand|rivals.@pocket.aware', 0.7, 1.4, { M: 0.5, W: -0.4 }, { x: 1, r: 1, hard: 1 }],
  ['rivals.@holm.brand|rivals.@holm.aware', 0.7, 1.28, { M: 0.5, W: 0.4 }, { x: 1, r: 1, hard: 1 }],
  ['rivals.@neon.brand|rivals.@neon.aware', 0.7, 1.4, { F: 0.6, M: 0.3 }, { x: 1, r: 1, hard: 1 }],
  ['rivals.@midtown.brand|rivals.@midtown.aware', 0.7, 1.4, { M: 0.7 }, { x: 1, r: 1, hard: 1 }],
  ['rivals.*.cash', 0.5, 2.5, { C: 0.5, M: 0.4 }, { x: 1, s: 10000, hard: 1 }],
  ['rivals.*.shops', 0.6, 1.6, { M: 0.5, D: -0.5 }, { x: 1, r: 1, hard: 1 }],
  ['rivals.*.price', 0.9, 1.12, { M: -0.4, T: -0.4, L: 0.3 }, { x: 1, s: 10, hard: -1 }],
  ['choice.fat', 7, 20, { M: -0.5, T: -0.3 }, { hard: -1 }],
  ['choice.entry', 0.03, 0.18, { M: -0.4, C: 0.5, D: 0.3 }, { hard: 1 }],
  ['choice.most', 6, 10, { M: 0.4 }, { r: 1, hard: 1 }],
  ['copying', 0.5, 1.7, { F: 0.5, T: 0.4 }, { hard: 1 }],
  ['deals.years', 6, 14, { C: 0.7, M: -0.3 }, { s: 0.5, hard: 1 }],
  // What things cost
  ['qualities.@basic.material', 100, 175, { T: -0.6 }, { r: 1, hard: 1 }],
  ['qualities.@standard.material', 195, 315, { T: -0.5 }, { r: 1, hard: 1 }],
  ['qualities.@premium.material', 295, 480, { T: -0.4, W: 0.4 }, { r: 1, hard: 1 }],
  ['qualities.*.buy', 0.87, 1.17, { T: -0.7 }, { x: 1, r: 1, hard: 1 }],
  ['qualities.*.bulk', 0.5, 1.5, { T: 0.4, M: 0.2 }, { x: 1, hard: -1 }],
  ['worker.wage', 33000, 50000, { L: 0.85 }, { s: 500, hard: 1 }],
  ['worker.output', 210, 300, { L: 0.4 }, { s: 5, hard: -1 }],
  ['managers.*.wage|analyst.wage|mna.wage|rd.wage', 0.8, 1.28, { L: 0.75 }, { x: 1, s: 500, hard: 1 }],
  ['rep.wage', 36000, 57000, { L: 0.75 }, { s: 500, hard: 1 }],
  ['quits', 0.015, 0.06, { L: 0.6 }, { hard: 1 }],
  ['inflation', 2, 4.5, { U: 0.5, C: 0.4 }, { s: 0.1, hard: 1 }],
  ['line.cost', 340000, 620000, { T: -0.4, L: 0.3 }, { s: 10000, hard: 1 }],
  ['places.*.rent', 0.65, 1.55, { W: 0.5, C: 0.3 }, { x: 1, s: 500, hard: 1 }],
  ['places.*.room', 0.8, 1.3, { W: -0.3 }, { x: 1, s: 10, hard: -1 }],
  ['delivery.*.cost', 0.75, 1.4, { D: -0.5, L: 0.4 }, { x: 1, r: 1, hard: 1 }],
  ['tax', 0.15, 0.29, { W: 0.3 }, { s: 0.005, hard: 1 }],
  // Suppliers
  ['suppliers.@direct.price', 0.7, 0.92, { T: -0.7 }, { hard: 1 }],
  ['suppliers.@direct.min', 200, 800, { T: -0.4 }, { s: 50, hard: 1 }],
  ['suppliers.@near.price', 1.02, 1.22, { L: 0.5 }, { hard: 1 }],
  ['drop.price', 1.05, 1.24, { D: -0.5, T: -0.4 }, { hard: 1 }],
  // Being seen
  ['channels.@social.cpm', 65, 170, { D: 0.5, M: 0.4 }, { s: 5, hard: 1 }],
  ['channels.@creators.buy', 0.9, 2.1, { F: 0.5, D: 0.4 }, { hard: -1 }],
  ['channels.@search.cpm', 550, 1500, { D: 0.4, M: 0.5 }, { s: 10, hard: 1 }],
  ['channels.@outdoor.aware', 12, 26, { D: -0.6 }, { hard: -1 }],
  ['channels.@email.lift', 0.07, 0.23, { F: -0.4 }, { hard: -1 }],
  ['channels.@community.brand', 1.3, 3.5, { D: -0.4, F: -0.3 }, { hard: -1 }],
  ['ads.organic', 0.75, 1.05, { M: -0.5 }, { hard: -1 }],
  // Shops and stores
  ['wholesaleShare', 0.58, 0.75, { M: -0.4, D: 0.4 }, { s: 0.01, hard: -1 }],
  ['choice.shops', 0.65, 1.1, { M: 0.3 }, { hard: 1 }],
  ['rep.orders', 26, 47, { D: -0.7 }, { r: 1, hard: -1 }],
  ['rep.retailers', 15, 27, {}, { r: 1, hard: -1 }],
  ['stores.*.brand', 0.7, 1.35, { M: 0.5 }, { x: 1, r: 1, hard: 1 }],
  ['stores.*.size', 0.6, 1.5, { D: -0.5, M: 0.3 }, { x: 1, r: 1, hard: -1 }],
  ['bargain.fine', 0.05, 0.35, { M: 0.5 }, { hard: 1 }],
  ['cycle.risk', 0.006, 0.045, { D: 0.4, U: 0.5, C: -0.3 }, { hard: 1 }],
  // Banks and money
  ['cycle.rate', 0.006, 0.055, { C: -0.7, U: 0.3 }, { s: 0.001, hard: 1 }],
  ['bank.lend.1', 0.13, 0.4, { C: 0.8 }, { hard: -1 }],
  ['bank.room', 0.07, 0.26, { C: 0.8 }, { hard: -1 }],
  ['bank.solid', 15, 38, { C: -0.7, U: 0.3 }, { r: 1, hard: 1 }],
  ['bank.under', 7, 15, { C: 0.5 }, { r: 1, hard: -1 }],
  // Other countries. What people there are like moves less, so that the description of the country stays true
  ['markets.*.entry', 0.65, 1.5, { T: -0.6 }, { x: 1, s: 10000, hard: 1 }],
  ['markets.*.duty', 0.4, 1.7, { T: -0.8 }, { x: 1, s: 0.01, hard: 1 }],
  ['markets.*.swing', 0.5, 2, { U: 0.7 }, { x: 1, hard: 1 }],
  ['markets.*.returns', 0.85, 1.15, { D: 0.4, F: 0.3 }, { x: 1, s: 0.01, hard: 1 }],
  ['markets.*.freight', 0.75, 1.5, { T: -0.6, U: 0.3 }, { x: 1, r: 1, hard: 1 }],
  ...['no', 'de', 'uk', 'us'].flatMap(id => [
    [`markets.@${id}.prefs.mix.low`, 0.8, 1.25, { W: -0.3 }, { x: 1, hard: 0 }], [`markets.@${id}.prefs.mix.high`, 0.8, 1.25, { W: 0.3 }, { x: 1, hard: 0 }],
    [`markets.@${id}.prefs.price`, 0.85, 1.18, {}, { x: 1, hard: 1 }], [`markets.@${id}.prefs.name`, 0.8, 1.25, {}, { x: 1, hard: 0 }], [`markets.@${id}.prefs.service`, 0.8, 1.25, {}, { x: 1, hard: 0 }],
    [`markets.@${id}.size`, 0.85, 1.18, {}, { x: 1, hard: -1 }], [`markets.@${id}.adCost`, 0.8, 1.25, {}, { x: 1, hard: 1 }]]),
  // Finding things out
  ['rd.hit', 0.42, 0.78, {}, { hard: -1 }],
  ['rd.half', 20, 56, { T: -0.4, F: -0.3 }, { r: 1, hard: -1 }],
  ['demand.kinds.*.cost', 0.65, 1.6, { D: -0.4 }, { x: 1, s: 100, hard: 1 }],
].map(([key, lo, hi, causes, more]) => ({ key, lo, hi, causes, ...more }));

/* What changes for everybody some years in. ahead: months between the first news and the change. to: how far each factor moves in its range, where 2 is all the way from one end to the other. */
const SHIFTS = [
  { id: 'goods', ahead: 4, to: { 'qualities.@basic.material': 0.6, 'qualities.@standard.material': 0.6, 'qualities.@premium.material': 0.8 }, soon: ['Dry years make leather and rubber scarce', 'Farms and plantations report poor harvests. Shoe makers say their stocks last for some months.'], now: ['Material for shoes has become dearer', 'The stocks are empty, and every maker pays the new prices.'] },
  { id: 'customs', ahead: 5, to: { 'qualities.*.buy': 0.7, 'suppliers.@direct.price': 0.9, 'markets.*.duty': 0.7 }, soon: ['Countries argue about customs on shoes', 'The talks have broken down. New customs may come, and importers worry.'], now: ['New customs on imported shoes', 'Finished pairs from abroad cost more from today. Shoes made here are not affected.'] },
  { id: 'open', ahead: 5, to: { 'qualities.*.buy': -0.8, 'suppliers.@direct.price': -0.8, 'choice.fat': -0.5 }, soon: ['A trade agreement is close', 'If it is signed, shoes from abroad become cheaper for everyone who buys them.'], now: ['The trade agreement is signed', 'Finished pairs from abroad are cheaper from today, for you and for everybody else.'] },
  { id: 'wages', ahead: 4, to: { 'worker.wage': 0.8, 'rep.wage': 0.7, quits: 0.6 }, soon: ['Hard to find people', 'Factories and shops look for staff, and the unions want more this time.'], now: ['A costly wage agreement', 'Pay for production staff and salespeople rises at once in the whole trade.'] },
  { id: 'ads', ahead: 3, to: { 'channels.@social.cpm': 0.9, 'channels.@search.cpm': 0.8, 'channels.@community.brand': 0.5 }, soon: ['New rules for ads online are discussed', 'Fewer people could be shown each ad, and the places would be fought over.'], now: ['Ads online have become dearer', 'The new rules are here. The same money reaches fewer people.'] },
  { id: 'bank', ahead: 4, to: { 'bank.lend.1': -0.9, 'bank.room': -0.7, 'bank.solid': 0.8, 'cycle.rate': 0.6 }, soon: ['Banks have lent too much, says the authority', 'The banks are asked to look closer at companies with little money of their own.'], now: ['The banks have tightened their rules', 'They lend less, want more solidity and charge more.'] },
  { id: 'thrift', ahead: 4, to: { 'prefs.mix.low': 0.8, 'prefs.mix.high': -0.7, 'prefs.price': 0.6 }, soon: ['More people write about saving', 'Lists of what is worth its price are shared widely.'], now: ['It has become fashionable to pay little', 'Many say they no longer see the point of expensive clothes and shoes.'] },
  { id: 'care', ahead: 4, to: { 'prefs.mix.high': 0.8, 'prefs.mix.low': -0.6, 'model.fade': -0.5 }, soon: ['Repair shops have queues', 'People ask how things are made, and how long they last.'], now: ['People buy fewer and better things', 'Shops say that customers ask for quality, and keep their shoes longer.'] },
  { id: 'rush', ahead: 3, to: { 'model.fade': 0.8, 'model.usual': 0.7, 'prefs.habit': -0.7 }, soon: ['New styles come and go faster', 'What was everywhere in spring is hardly seen in autumn.'], now: ['Fashion has sped up', 'People change shoes and brands more often than before.'] },
  { id: 'parcels', ahead: 4, to: { 'delivery.*.cost': 0.8, 'rep.orders': 0.6, 'wholesaleShare': -0.3 }, soon: ['The parcel companies lose money', 'They say that prices can\u2019t stay as low as they are.'], now: ['Sending parcels costs more', 'Every online order costs more to deliver. Shops get more visitors.'] },
  { id: 'rents', ahead: 4, to: { 'places.*.rent': 0.9 }, soon: ['Few empty warehouses', 'Companies compete for space near the cities, and owners notice it.'], now: ['Rents for warehouses and factories go up', 'The new rents hold for everybody from this month.'] },
];

/* ---------- Drawing a market ---------- */
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Six letters and digits, without those that look alike. */
export const codeOf = n => { let t = ''; for (let i = 0, x = n >>> 0; i < 6; i++) { t = ABC[x % 32] + t; x = Math.floor(x / 32); } return t; };
/** What somebody has written, tidied up, or null when it isn't a code. */
export const read = text => { const t = String(text || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return t.length === 6 && [...t].every(c => ABC.includes(c)) ? t : null; };
export const any = () => codeOf(Math.floor(Math.random() * 2 ** 30));
// Each factor has its own luck from the code and its name, so that a factor added later doesn't move the others
function dice(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const bell = R => { let z; do z = Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()); while (Math.abs(z) > 2.2); return z; };
export const MODE = { now: 'few' };
/** How strong each cause is, about -2.2 to 2.2. Two or three stand out and the others are near ordinary, so that there is something to find out. */
export function causes(code, mode = MODE.now) {
  const R = dice(code + '|causes'), d = Object.fromEntries(CAUSES.map(k => [k, bell(R)])); if (mode !== 'few') return d;
  const many = R() < 0.5 ? 2 : 3, l = CAUSES.map(k => [R(), k]).sort((a, b) => a[0] - b[0]); l.forEach(([, k], i) => { d[k] = i < many ? (R() < 0.5 ? -1 : 1) * (1.3 + R() * 0.8) : d[k] * 0.4; }); return d;
}
/* Simulations of many markets show which factors decide if anybody can live there, whatever they sell. Adding up easy and hard ones says nothing, most of them only suit some plans.
   A market that is too poor for everyone gets more buyers and calmer years instead, until at least two kinds of companies usually do well. What its customers are like stays. */
const LIFE = { 'qualities.*.ref': 1, 'prefs.mix.high': 0.8, 'taste.premium': 0.5, 'prefs.mix.mid': 0.4, 'prefs.mix.low': 0.4, size: 1, 'cycle.strong': -0.9, 'cycle.length': 0.8, 'season.peaks': -0.6 }, HELP = ['size', 'cycle.strong', 'cycle.length', 'season.peaks'], LEAST = 0;
export const life = v => Object.entries(LIFE).reduce((a, [k, n]) => a + n * v[k], 0);
function livable(v) {
  for (let i = 0; i < 6 && life(v) < LEAST - 0.001; i++) { const l = HELP.filter(k => Math.abs(v[k]) < 1 || v[k] * LIFE[k] < 0), all = l.reduce((a, k) => a + LIFE[k] ** 2, 0), miss = LEAST - life(v); if (!l.length) return; for (const k of l) v[k] = Math.round(clamp(v[k] + miss * LIFE[k] / all, -1, 1) * 1000) / 1000; }
}
/** A market from a code: v is where each factor is in its range, -1 lowest, 0 ordinary and 1 highest. */
export function make(code, mode = MODE.now) {
  const d = causes(code, mode), v = {};
  for (const f of FACTORS) { const w = Object.entries(f.causes), own = Math.sqrt(Math.max(0, 1 - w.reduce((a, x) => a + x[1] ** 2, 0))), z = (mode === 'alone' ? 0 : w.reduce((a, [k, n]) => a + n * d[k], 0)) + (mode === 'alone' ? 1 : own * (mode === 'few' ? 0.8 : 1)) * bell(dice(code + '|' + f.key)); v[f.key] = Math.round(clamp(z / 2, -1, 1) * 1000) / 1000; }
  livable(v); const R = dice(code + '|later'), x = SHIFTS[Math.floor(R() * SHIFTS.length)];
  return { code, v, four: lineup(code), later: { id: x.id, m: 14 + Math.floor(R() * 24) }, moved: false };
}
/** Which four are there from the start. All kinds are usually there, but one of them may be missing and another have company. */
function lineup(code) {
  const R = dice(code + '|four'), kinds = C.rivals.map(x => x.id), any_ = k => { const l = [k, ...C.newcomers.filter(x => x.like === k).map(x => x.id)]; return l[Math.floor(R() * l.length)]; };
  const want = [...kinds]; if (R() < 0.5) want[Math.floor(R() * 4)] = kinds[Math.floor(R() * 4)]; const out = [];
  for (const k of want) { let id = any_(k); while (out.includes(id)) id = any_(k); out.push(id); } return out;
}
/** The ordinary market, which the first company gets. */
export const ordinary = () => ({ code: '', v: {} });
/** For a company from before there were different markets: it keeps what it had. */
export const before = () => ({ code: 'old', v: {} });
const OLD = { 'choice.name.low': 1, 'choice.name.high': 1, 'choice.mix.basic.low': 0.6, 'choice.mix.basic.mid': 0.33, 'choice.mix.basic.high': 0.07, 'choice.mix.standard.low': 0.26, 'choice.mix.standard.mid': 0.52, 'choice.mix.standard.high': 0.22, 'choice.mix.premium.low': 0.07, 'choice.mix.premium.mid': 0.33, 'choice.mix.premium.high': 0.6,
  'choice.grows.basic.0': 0.04, 'choice.grows.basic.1': 10, 'choice.grows.standard.0': 0.16, 'choice.grows.premium.0': 0.34, 'choice.grows.premium.1': 40, 'qualities.@basic.material': 150, 'qualities.@basic.buy': 390, 'qualities.@basic.speed': 1.25, 'qualities.@premium.buy': 700 };

/* ---------- Putting it in place ---------- */
function spots(path) { let l = [[null, null, C]]; for (const k of path.split('.')) l = l.flatMap(([, , o]) => (k === '*' ? Object.keys(o).map(j => [o, j, o[j]]) : k[0] === '@' ? (j => [[o, j, o[j]]])(o.findIndex(y => y.id === k.slice(1))) : [[o, k, o[k]]])); return l; }
const first = structuredClone({ season: C.season, notes: [C.places.map(x => x.note), C.suppliers.map(x => x.note), C.managers.map(x => x.note)] });
const PLAIN = new Map(FACTORS.map(f => [f.key, f.key.startsWith('season.') ? [] : f.key.split('|').flatMap(spots)])), OLDS = Object.entries(OLD).map(([k, n]) => [...spots(k)[0], n]);
const touched = [...[...PLAIN.values()].flat(), ...OLDS.map(x => x.slice(0, 3))];
/** The value a factor gets at t in its range, when the ordinary one is now. */
export function at(f, t, now) {
  const lo = f.x ? now * f.lo : f.lo, hi = f.x ? now * f.hi : f.hi, v = lo > 0 && now > 0 ? now * Math.pow(t < 0 ? now / lo : hi / now, t) : now + (t < 0 ? now - lo : hi - now) * t;
  return f.s ? Math.round(Math.round(v / f.s) * f.s * 1e6) / 1e6 : f.r ? Math.round(v) : v;
}
const shiftOf = c => c?.later && SHIFTS.find(x => x.id === c.later.id);
const place = (c, key) => clamp((c.v[key] || 0) + (c.moved && shiftOf(c)?.to[key] || 0), -1.15, 1.15);
let on = ''; const heard = [], space = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
/** f() is run whenever another market is put in place, for what is worked out from COMPANY and kept. */
export const changed = f => { heard.push(f); };
/** Puts the company's own market in place. Costs nothing when it is there already. */
export function use(s) {
  const c = s?.climate, id = c ? `${c.code}${c.moved ? '+' : ''}` : ''; if (id === on) return; on = id;
  for (const [o, k, n] of touched) o[k] = n;
  if (c?.code === 'old') for (const [o, k, , n] of OLDS) o[k] = n;
  else if (c) for (const f of FACTORS) { const t = place(c, f.key); if (t) for (const [o, k, n] of PLAIN.get(f.key)) o[k] = at(f, t, n); }
  const t = k => (c ? place(c, k) : 0), peaks = at(FACTORS.find(f => f.key === 'season.peaks'), t('season.peaks'), 1), late = at(FACTORS.find(f => f.key === 'season.autumn'), t('season.autumn'), 0), mean = first.season.reduce((a, x) => a + x, 0) / 12;
  first.season.forEach((x, i) => { C.season[i] = Math.round((mean + (x - mean) * peaks + late * (i > 7 && i < 11 ? 1 : i > 1 && i < 5 ? -1 : 0)) * 1000) / 1000; });
  C.lineup = c?.four || C.rivals.map(x => x.id);
  const say = (list, notes, pairs) => list.forEach((x, i) => { x.note = pairs(x).reduce((t_, [a, b]) => t_.replace(a, b), notes[i]); });
  say(C.places, first.notes[0], x => [[/Storage for [\d\u00a0]+ pairs/, `Storage for ${space(x.room)} pairs`]]); say(C.suppliers, first.notes[1], x => [[/At least [\d\u00a0]+ pairs/, `At least ${space(x.min)} pairs`]]);
  say(C.managers, first.notes[2], x => (x.id === 'production' ? [['300 pairs a month instead of 250', `${C.worker.output + x.output} pairs a month instead of ${C.worker.output}`]] : []));
  for (const f of heard) f();
}
/** The month's end: news when something is on its way, and the change itself. busy: there is other news, so it waits a month. Returns { title, text } or null. */
export function pass(s, busy) {
  const c = s.climate, x = shiftOf(c); if (!x || c.moved || c.blind || busy) return null;
  if (!c.told) { if (s.month >= c.later.m) { c.told = s.month; return { title: x.soon[0], text: x.soon[1] }; } return null; }
  if (s.month < c.told + x.ahead) return null; c.moved = true; c.at = s.month; use(s); return { title: x.now[0], text: x.now[1] };
}
/** The company for somebody who looks ahead: nobody knows what will change. */
export const blind = s => { if (s.climate?.later) s.climate.blind = true; return s; };
/** The same market from the beginning, for another try. */
export const again = s => { const c = own(s) ? structuredClone(s.climate) : ordinary(); delete c.told; delete c.blind; delete c.at; if ('moved' in c) c.moved = false; return c; };
/** True when the market isn't the ordinary one. */
export const own = s => !!s.climate?.code && s.climate.code !== 'old';
/** For the page that shows the market afterwards: where every factor is now, was from the start, and is in an ordinary market. by: how many times the ordinary value, for those that are counted so. moved: with the large change. */
export const look = (c, moved = false) => FACTORS.map(f => {
  const n = f.key === 'season.peaks' ? 1 : f.key === 'season.autumn' ? 0 : PLAIN.get(f.key).find(x => x[2])?.[2] ?? 0, t = place({ ...c, moved }, f.key);
  return { key: f.key, t, ordinary: n, value: at(f, t, n), by: f.x || f.key === 'season.peaks' ? at({ ...f, x: 1, s: 0, r: 0 }, t, 1) : null };
});
/** The large change of a market: its news, which factors it moves, and about when it comes. */
export const change = c => { const x = shiftOf(c); return x ? { soon: x.soon, now: x.now, keys: Object.keys(x.to), m: c.at ?? (c.told ?? c.later.m) + x.ahead, moved: !!c.moved } : null; };
