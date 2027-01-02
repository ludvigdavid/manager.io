// The whole business model. Pure functions, no page code, whole kronor.
// Every event is a balanced posting in a small ledger, and the three reports are read from it.
import * as Cr from './credit.js';
import * as P from './people.js';
import { COMPANY as C } from './company.js';
import * as Pay from './pay.js';
import * as St from './staff.js';
import * as Bon from './bonus.js';
import * as Ads from './ads.js';
import * as B from './budget.js';
import * as S from './strategy.js';
import * as Pc from './prices.js';
import * as Rs from './research.js';
import * as Coach from './coach.js';
import * as Setup from './setup.js';
import * as K from './customers.js';
import * as M from './rivals.js';
import * as Ch from './choice.js';
import * as Sh from './stores.js';
import * as Y from './economy.js';
import * as Pn from './planning.js';
import * as Change from './change.js';
import * as After from './after.js';
import * as Fix from './repair.js';
import * as Run from './running.js';
import * as Mk from './markets.js';
import * as Ld from './lands.js';
import * as Cam from './campaigns.js';
import * as Dm from './demand.js';
import * as Lab from './lab.js';
import * as Life from './model.js';
import * as De from './deals.js';
import * as Sa from './shares.js';
import * as Mn from './mna.js';
import { copy } from './copy.js';
import * as Cl from './climate.js';

export const SAVE_VERSION = 21;
export let TAX = C.tax; Cl.changed(() => { TAX = C.tax; });
export const OVERDRAFT_RATE = 0.18;
export const FACTORING = 0.06; // what a finance company usually keeps when it buys your invoices
export const RUN_MONTHS = 36;
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const LEVELS = {
  easy: { name: 'Relaxed', cash: 900000, demand: 1.1, overdraft: 500000 },
  normal: { name: 'Normal', cash: 500000, demand: 0.92, overdraft: 300000 },
  hard: { name: 'Tough', cash: 350000, demand: 0.86, overdraft: 150000 },
};

const ASSETS = ['cash', 'receivables', 'inventory', 'equipment', 'goodwill', 'shares'];
const DEBTS = ['payables', 'taxDebt', 'bonusDebt', 'loan', 'capital', 'retained'];
// Income statement accounts. Revenue is positive, costs are negative.
export const PL = ['online', 'wholesale', 'material', 'making', 'idle', 'shipping', 'lineRent', 'marketing', 'salesStaff', 'service', 'rent', 'admin', 'bonus', 'design', 'losses', 'other', 'depreciation', 'disposal', 'interest', 'tax', 'abroad', 'goodsAbroad', 'export', 'adsAbroad', 'officeAbroad', 'impairment', 'shares'];
export const CF = ['fromCustomers', 'toSuppliers', 'staff', 'marketing', 'running', 'interest', 'tax', 'equipment', 'loan', 'dividend', 'deals', 'shares'];

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const r = Math.round;
const zero = keys => Object.fromEntries(keys.map(k => [k, 0]));
/** Who the finished pairs come from. A company with its own production has nobody. */
export const supplier = s => (C.places.find(p => p.id === s.place)?.id !== 'factory' && C.suppliers.find(x => x.id === s.plan.supplier)) || C.suppliers[0];
/** Shops that pay later owe the company money. */
export const onCredit = s => S.choice(s, 'terms').months > 0;
export const quality = s => { const q = C.qualities.find(q => q.id === s.plan.quality), up = supplier(s).target; return up ? { ...q, target: q.target + up } : q; };
export const promo = s => C.promos.find(p => p.id === s.plan.promo);
export const monthName = m => MONTHS[m % 12];
export const yearOf = m => Math.floor(m / 12) + 1;
/** The game starts in January 2027. yearOf counts the company's years from 1 and is what everything is stored under. */
export const calendar = m => C.firstYear - 1 + yearOf(m);
export const fy = y => `FY${C.firstYear - 1 + y}`;
export const dated = m => `${monthName(m)} ${calendar(m)}`;

// Small seeded generator, so a saved game continues the same way after a reload.
function rnd(s) {
  s.seed = (s.seed + 0x6D2B79F5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function newGame({ name = C.defaultName, owner = '', level = 'normal', seed = Date.now() | 0, setup, climate = Cl.ordinary() } = {}) {
  Cl.use({ climate });
  const L = LEVELS[level];
  const equipment = 390000, loan = 400000;
  const b = { cash: L.cash, receivables: 0, inventory: 0, equipment, goodwill: 0, shares: 0, payables: 0, taxDebt: 0, bonusDebt: 0, loan, retained: 0 };
  b.capital = b.cash + b.equipment - b.loan;
  const s = {
    v: SAVE_VERSION, climate, name, level, help: Coach.byLevel(level), seed, month: 0, over: false, finished: false,
    b, units: 0, lines: 1, lineAssets: [{ left: equipment, monthly: Math.round(C.line.cost / C.line.life) }],
    place: 'factory', workers: 2, reps: 1, managers: {}, scale: 0.85, retailers: 8, awareness: 42, brand: 52, fresh: 1, model: 0,
    due: [], // customer invoices: { in: months left, amount }
    pay: Pay.start(), bonus: Bon.start(), people: P.start(seed), loss: 0, ytd: 0, taxYtd: 0, taxDue: 0,
    materials: { factor: 1, months: 0 }, market: { factor: 1, months: 0 },
    plan: { place: 'factory', price: C.price.start, quality: 'standard', make: 0, workers: 2, reps: 1, lines: 0, promo: 'none', ads: { social: 25000 }, loan: 0, model: false, managers: {} },
    offer: null, accepted: false, news: null, history: [],
    stockLabour: 0, // the part of the stock value that is staff time, the rest is material
    want: { ...B.OWNERS[level], ...S.TARGETS[level] }, budgets: {}, reviews: [],
    owner, strategy: { ...S.START }, sat: 60, customers: K.none(), lastYear: 0, paidOut: 0, rivals: M.newMarket(seed), eco: Y.start(seed), heard: {}, deals: [], shares: {}, markets: [], know: {}, world: Mk.world(seed), oldLoan: 0, eased: -12,
  };
  Setup.apply(s, setup); s.strategy.bonus = 10;
  s.held = { price: s.plan.price, quality: s.plan.quality, until: 0 }; // price and material, fixed until this month
  B.newBudget(s);
  Setup.requirements(s);
  return s;
}

/** Brings a saved game from an older version up to date. Returns null if it can't be used. */
export function upgrade(s) {
  if (s?.history) { s.climate ||= Cl.before(); Cl.use(s); } // 0.92: every company was in the same market
  if (s?.v === 1) { // 0.1 and 0.2: one line for cost of shoes, one for rent, no budget
    for (const h of s.history) {
      const p = h.pl, lab = Math.min(-p.cogs, h.sold * labour(s)), lines = h.lines * C.line.rent;
      p.material = p.cogs + lab; p.making = -lab; p.lineRent = -lines; p.rent += lines; p.service = 0; delete p.cogs; totals(p);
    }
    s.stockLabour = Math.min(s.b.inventory, s.units * labour(s));
    s.want = { ...B.OWNERS[s.level], ...S.TARGETS[s.level] }; s.strategy = { ...S.START }; s.sat = 60; s.budgets = {}; s.reviews = []; s.v = 2;
    if (!s.over) { B.newBudget(s, s.month - s.month % 12).ytd = 0; }
  }
  if (s?.v === 2) { // 0.3: no strategy
    s.want = { ...S.TARGETS[s.level], ...s.want }; s.strategy = { ...S.START }; s.sat = 60; s.owner = ''; s.paidOut = 0; delete s.goals;
    const y = s.month - s.month % 12; s.lastYear = s.history.slice(Math.max(0, y - 12), y).reduce((a, h) => a + h.pl.net, 0);
    for (const h of s.history) { h.pl.service = 0; h.cf.dividend = 0; h.sat = 60; h.want = h.sold + h.missed; }
    s.v = 3;
  }
  if (s?.v === 3) { s.vision = null; s.setup = null; s.v = 4; } // 0.4: no vision
  if (s?.v === 4) { s.rivals = M.newMarket(s.seed); s.held = { price: s.plan.price, quality: s.plan.quality, until: 0 }; s.v = 5; } // 0.5: no competitors, prices could change every month
  if (s?.v === 5) { s.managers = { cfo: true }; s.plan.managers = { cfo: true }; s.v = 6; } // 0.10: finance was always there, at the same cost
  if (s?.v === 6) s.v = 7;
  if (s?.v === 7) { delete s.clock; s.v = 8; } // 0.15 ran on a clock. A month that had begun starts over: its books are not touched until it closes
  if (s?.v === 8) { s.place = s.plan.place = 'factory'; s.v = 9; } // 0.16: every company had its own production
  if (s?.v === 9) { // 0.17: depreciation was a cost in level 2. Now it comes after EBITDA, and the budget has a line for it. Net profit stays the same
    for (const h of s.history) totals(h.pl);
    const wear = r(s.lineAssets.reduce((a, x) => a + Math.min(x.left, x.monthly), 0) / 500) * 500;
    for (const b of Object.values(s.budgets)) if (b.plan.wear === undefined) { b.plan.wear = Math.min(b.plan.lines, wear); b.plan.lines -= b.plan.wear; }
    s.v = 10;
  }
  if (s?.v === 10) { s.customers = K.fromHistory(s.history); s.v = 11; } // 0.19: nobody counted the customers
  if (s?.v === 11) { // 0.20: following the orders was a setting anyone could use. Now it is what the production manager does
    if (s.plan.follow && !has(s, 'production')) { s.plan.follow = false; s.notice = 'follow'; }
    s.v = 12;
  }
  if (s?.v === 12) { s.plan.ads = Ads.fromList(s.plan.channels); delete s.plan.channels; s.v = 13; } // 0.21: channels had a fixed cost
  if (s?.v === 13) { s.eco = Y.start(s.seed, s.month); s.heard = {}; s.v = 14; } // 0.28: no business cycle, so it starts in ordinary times
  if (s?.v === 14) { for (const h of s.history) h.pl.disposal = 0; s.v = 15; } // 0.30: production lines could not be sold
  if (s?.v === 15) { // 0.32: the same salaries for ever, and no bonus
    s.pay = Pay.start(); s.bonus = Bon.start(); s.b.bonusDebt = 0; s.strategy = { ...S.START, ...s.strategy };
    for (const h of s.history) { h.pl.bonus = 0; h.b.bonusDebt = 0; h.open.bonusDebt = 0; } s.v = 16;
  }
  if (s?.v === 16) { s.people = P.fromBefore(s); s.v = 17; } // 0.33: managers were all the same
  if (s?.v === 17) { s.markets = []; s.world = Mk.world(s.seed, s.month); for (const h of s.history) for (const k of ['abroad', 'goodsAbroad', 'export', 'adsAbroad', 'officeAbroad']) h.pl[k] = 0; s.v = 18; } // 0.37: Sweden was the only market
  if (s?.v === 18) { s.staff = St.fromHistory(s); s.v = 19; } // 0.42: whoever was let go left at once, so nobody kept count of who had been there longest
  if (s?.v === 19) { s.deals = []; s.b.goodwill = 0; s.rivals.flaws = M.flaws(s.rivals.seed); for (const h of s.history) { h.pl.impairment = 0; h.pl.odd = h.pl.disposal || 0; h.cf.deals = 0; h.b.goodwill = 0; h.open.goodwill = 0; } s.v = 20; } // 0.43: competitors could not be bought
  if (s?.v === 20) { s.shares = {}; s.b.shares = 0; for (const h of s.history) { h.pl.shares = 0; h.cf.shares = 0; h.b.shares = 0; h.open.shares = 0; } s.v = 21; } // 0.68: a company was bought whole or not at all
  if (s?.v === SAVE_VERSION) for (const m of [s.rivals, ...(s.markets || []).map(x => x.rivals)]) if (m?.list.some(v => !v.books)) M.oldBooks(m); // 0.55: no yearly reports
  if (s?.v === SAVE_VERSION && !s.know) Rs.start(s); // 0.53: everything about the competitors was known
  if (s?.v === SAVE_VERSION) M.fit(s); // 0.64: customers didn't choose between the companies
  if (s?.people?.rein?.ceo !== undefined && !s.people.run) Run.start(s); // until 0.74 a CEO with free rein had a limit a month, and left the rest to the owner
  if (s?.v === SAVE_VERSION) { Fix.repair(s); Fix.letters(s); } // 0.70 to 0.72.0: shares with a price under zero lost the books
  if (s?.v === SAVE_VERSION) { s.oldLoan ??= s.b.loan; s.eased ??= s.month; if (s.model) s.design ??= buys(s) ? C.collection : C.model.cost; } // 0.78: the loan, the office and a model under way keep what they cost before
  if (s?.v === SAVE_VERSION) Ld.upgrade(s); // 0.80: nobody was in charge of a country
  if (s?.v === SAVE_VERSION) P.widen(s);
  if (s?.v === SAVE_VERSION) P.ages(s, true); // 0.77: nobody grew older
  if (s?.v === SAVE_VERSION) Cr.named(s); // 0.76: what shops never paid was hidden among the other costs
  return s?.v === SAVE_VERSION ? s : null;
}
/** Results per level. The three levels are the same in the reports and in the budget. */
export function totals(pl) {
  pl.revenue = pl.online + pl.wholesale + (pl.abroad || 0);
  pl.gross = pl.revenue + pl.material + (pl.goodsAbroad || 0);
  pl.contribution = pl.gross + pl.making + pl.idle + pl.shipping + pl.lineRent + (pl.export || 0);
  pl.ebitda = pl.contribution + (pl.adsAbroad || 0) + (pl.officeAbroad || 0) + pl.marketing + pl.salesStaff + pl.service + pl.rent + pl.admin + (pl.bonus || 0) + pl.design + (pl.losses || 0) + pl.other;
  pl.disposal = pl.disposal || 0; // older saves
  pl.odd = pl.disposal + (pl.impairment || 0) + (pl.shares || 0); // what has nothing to do with how the business goes
  pl.ebit = pl.ebitda + pl.depreciation + pl.odd;
  pl.pretax = pl.ebit + pl.interest;
  pl.net = pl.pretax + pl.tax;
}

/** Where the company is run from. A company without its own production buys finished pairs. */
/** The premises, with what they cost today. */
export const places = s => Pay.prices(s) === 1 ? C.places : C.places.map(x => ({ ...x, rent: Pay.cost(s, x.rent), admin: Pay.cost(s, x.admin) }));
export const placeOf = s => { const l = places(s), x = l.find(x => x.id === s?.place) || l.find(x => x.id === 'factory'), n = x.perLine ? halls(s?.lines) - 1 : 0; return n ? { ...x, rent: x.rent + n * Pay.cost(s, C.hall.rent), admin: x.admin + n * Pay.cost(s, C.hall.admin) } : x; };
/** Places for people at the lines there will be next month, with what is bought, sold or accepted. Nobody can be hired without one. */
export const seats = s => s.plan.place === 'factory' ? Math.max(0, s.lines + s.plan.lines + (s.accepted && s.offer?.id === 'machine' ? 1 : 0)) * C.line.seats : 0;
/** Enough people to use those lines fully, as far as the places go. */
export const crew = s => Math.min(seats(s), Math.ceil(seats(s) / C.line.seats * C.line.capacity / output(s)));
/** How many buildings the lines take, and the most lines there can be. */
export const halls = lines => Math.max(1, Math.ceil((lines || 0) / C.hall.lines));
export const MOST_LINES = C.hall.lines * C.hall.most;
/** What more lines cost at once: the lines, and the buildings for them. */
/** What a production line costs to buy, to have and in wear, at today's prices. Whole kronor a month in wear. */
export const lineCost = s => r(C.line.cost * Pay.prices(s) / 6000) * 6000, lineRent = s => Pay.cost(s, C.line.rent), lineWear = s => r(lineCost(s) / C.line.life), hallOnce = s => Pay.cost(s, C.hall.once);
/** Repairs of a line that is fully depreciated. They grow over five years to what a new one would cost in wear. */
export const repair = (s, a) => a.left ? 0 : r(lineWear(s) * clamp((a.extra || 0) / C.line.life, 0, 1)), repairs = s => (s.lineAssets || []).reduce((n, a) => n + repair(s, a), 0);
export const linesCost = (s, n) => n > 0 ? n * lineCost(s) + (halls(s.lines + n) - halls(s.lines)) * hallOnce(s) : 0;
/** What falls due this month: suppliers, last year's tax and last year's bonuses. */
export const due = s => s.b.payables + (s.taxDue || 0) + (s.bonus?.due || 0);
export const topPrice = s => r(C.price.max * Pay.prices(s) / 100) * 100;
export const buys = s => placeOf(s).id !== 'factory';
export const channelsFor = s => C.channels.filter(c => buys(s) || !c.small);
/** How far below zero the account may go: a fixed sum, or a part of an ordinary month's sales in a company that owns more than it owes. */
export const overdraft = (s, level = s.level) => { const l = (s.history || []).slice(-12), low = r(LEVELS[level].overdraft * placeOf(s).bank); return l.length < 6 || solidity(s.b) < 10 ? low : Math.max(low, r(l.reduce((a, h) => a + h.pl.revenue, 0) / l.length * C.bank.room / 50000) * 50000); };
/** What the bank pays a month on what stands on the account above the first million. */
export const saving = (s, cash = s.b.cash) => r(Math.max(0, cash - Pay.cost(s, C.bank.keep)) * C.bank.save / 12);
/** A new model costs less when it is picked from the supplier's collection. */
/** A large company has more sizes, colours and shops to fill, so a new model costs a part of a year's sales. One that is under way keeps its price. */
export const modelCost = s => { if (s.model && s.design) return s.design; const l = s.history.slice(-12), year = l.length ? l.reduce((a, h) => a + h.pl.revenue, 0) * 12 / Math.max(6, l.length) : 0, own = !buys(s); return Math.max(own ? C.model.cost : C.collection, r(year * (own ? C.model.part : C.model.picked) / 10000) * 10000); };
/** Pairs that fit where the company is now, and how many more there is room for. A company that already has more keeps them. */
/** What a buyer pays for a used line. It falls fastest at first, unlike the book value, and follows the economy. */
export const paidFor = a => r(a.monthly * C.line.life);
export const age = a => a.left ? Math.max(0, paidFor(a) - a.left) / a.monthly : C.line.life + (a.extra || 0);
export const usedPrice = (s, a) => r(lineCost(s) * Math.max(0.08, 0.7 * Math.exp(-age(a) / 36)) * Y.used(s) / 1000) * 1000;
/** Selling n lines, the oldest first. The book value is after this month's depreciation, since the line works until the month closes. */
export function sale(s, n = -s.plan.lines) {
  const list = s.lineAssets.map((a, i) => i).sort((a, b) => s.lineAssets[a].left - s.lineAssets[b].left).slice(0, n), all = f => list.reduce((x, i) => x + f(s.lineAssets[i]), 0), price = all(a => usedPrice(s, a)), book = all(a => a.left - Math.min(a.left, a.monthly));
  return { n, list, price, book, gain: price - book };
}
export const storage = s => placeOf(s).room + (placeOf(s).perLine || 0) * s.lines;
export const space = s => Math.max(0, storage(s) - s.units - (s.accepted && s.offer?.id === 'surplus' ? s.offer.units : 0));
/** What staff and lines can make in a month. */
/** With own lines the company can still buy finished pairs for what it can't make itself: while the lines and the people are on their way, or when more is ordered than they manage. plan.fill is the supplier. */
export const filler = s => (buys(s) ? null : C.suppliers.find(x => x.id === s.plan.fill)) || null;
/** What such a pair costs. Small orders, so no discounts. */
export const fillPrice = (s, id = s.plan.fill, q = C.qualities.find(x => x.id === s.plan.quality)) => pairPrice({ ...s, place: 'depot', managers: {}, history: [], plan: { ...s.plan, supplier: id } }, q);
/** What one more bought pair adds to the profit in each channel: what it brings in, less buying and sending it. A store with an agreement also charges for what is missing. */
export function gains(s, id = s.plan.fill) {
  const cost = fillPrice(s, id), h = s.history[s.history.length - 1];
  return { cost, web: shelfPrice(s) - S.choice(s, 'delivery').cost - cost, shops: r(s.plan.price * C.wholesaleShare) - cost, stores: Sh.deals(s).map(d => ({ id: d.id, each: r(d.price * (1 + C.bargain.fine)) - cost })), sells: s.retailers >= 1 || !!h && h.wholesale > (h.deals || 0) };
}
/** The most pairs worth buying: only those that go to somebody who pays more than the pair costs. Own pairs and the stock go to the stores with an agreement first, then online and last to the shops. */
export function worthwhile(s, id = s.plan.fill) {
  const g = gains(s, id), poor = g.stores.some(x => x.each <= 0) || g.sells && g.shops <= 0; if (g.web <= 0 && !g.stores.some(x => x.each > 0) && !(g.sells && g.shops > 0)) return 0; if (g.web > 0 && !poor) return Infinity;
  const late = C.suppliers.find(x => x.id === id)?.lead ? 1 : 0, m = s.month + late, h = s.history[s.history.length - 1]; if (!h) return g.web > 0 ? Infinity : 0;
  const all = expected(s, m), deals = Sh.deals(s).map((d, i) => [Sh.promised({ ...s, stores: { ...s.stores, list: { [d.id]: s.stores.list[d.id] } } }, m), g.stores[i].each]), home = atHome(s, h, m), part = Sh.part(h);
  const line = [...deals, [all - deals.reduce((a, x) => a + x[0], 0) - home * part, g.web], [home * part, g.shops]]; let have = late ? Math.max(0, s.units - all) + makes(s) : s.units + makes(s), n = 0;
  for (const [q, each] of line) { const want = Math.max(0, q) * (1 + extra(s) / 100), lack = Math.max(0, want - have); have = Math.max(0, have - want); if (each > 0) n += lack; }
  return r(n);
}
/** How n pairs are divided: [made, bought]. */
export const split = (s, n) => { const own = buys(s) ? 0 : Math.min(n, makes(s)); return [own, n - own]; };
/** What the pairs of a month cost: material, or the supplier's invoice. */
export const bill = (s, n = s.plan.make) => { const [own, more] = filler(s) ? split(s, n) : [n, 0]; return own * materialCost(s) + (more ? more * fillPrice(s) : 0); };
/** The most there can ever be room or hands for in a month, with an empty storage. Choosing the most means this. */
export const fullest = s => buys(s) || filler(s) ? storage(s) : Math.min(makes(s), storage(s));
export const atMost = s => { const n = capacity(s), top = fullest(s); s.plan.make = n; if (top > n) { s.plan.wish = top; s.plan.held = n; } };
export const makes = s => Math.min(s.lines * C.line.capacity, s.workers * output(s));
/** The most that can be ordered or made this month. Stock and new pairs have to fit together. */
export const capacity = s => buys(s) ? space(s) >= supplier(s).min ? space(s) : 0 : filler(s) ? withFill(s) : Math.min(makes(s), space(s));
const withFill = s => { const own = Math.min(makes(s), space(s)), more = Math.min(space(s) - own, worthwhile(s)); return more >= Math.max(1, filler(s).min) ? own + more : own; };
/** Pairs that can be sold in an ordinary month, once and for all: what can be made, or what the storage lets through. Pairs that come a month later have to stand next to those being sold, so half of it. */
export const flow = s => buys(s) ? r(storage(s) * (supplier(s).lead ? 0.5 : 1)) : makes(s);
/** Pairs that can be delivered this month: the stock, and what can still be ordered or made in time. */
export const within = s => s.units + (buys(s) && supplier(s).lead ? 0 : filler(s)?.lead ? Math.min(makes(s), space(s)) : capacity(s));
/** An order the supplier takes: nothing, or at least the smallest one. */
export const whole = (s, n) => { const f = filler(s); if (f) { const [own, more] = split(s, n); return own + (more >= f.min || !more ? more : more >= f.min / 2 && capacity(s) >= own + f.min ? f.min : 0); } const min = buys(s) ? supplier(s).min : 0; return n >= min || !min ? n : n >= min / 2 && capacity(s) >= min ? min : 0; };
export const manager = id => C.managers.find(x => x.id === id);
/** What a manager is called, costs and does where the company is now. Without own production, the production manager is a purchasing manager. */
export const role = (s, id) => { const x = manager(id), y = x.buying && buys(s) ? { ...x, output: 0, waste: 0, ...x.buying, ...(large(s) ? {} : { saving: 0 }) } : x; const h = P.share(s, id), w = (P.get(s, id)?.w ?? 1) * h * (P.get(s, id)?.c ? C.hire.interim : 1); return Pay.own(s) === 1 && w === 1 ? y : { ...y, h, wage: Pay.wage(s, Math.round(y.wage * w)) }; };
/** What a candidate would cost a month. */
export const wageOf = (s, id, who) => role({ ...s, people: { ...s.people, list: { [id]: who } } }, id).wage;
export const has = (s, id) => !!s?.managers?.[id];
/** Pairs each person makes in a month. */
/** How far each krona of ads goes. A marketing manager gets more out of it. */
export const adPower = s => (has(s, 'marketing') ? 1 + (manager('marketing').power - 1) * P.skill(s, 'marketing') : 1) / Pay.prices(s) / (s.wide || 1);
export const output = s => r((C.worker.output + (has(s, 'production') ? manager('production').output * P.skill(s, 'production') : 0)) * (s ? quality(s).speed : 1) * Pay.skill(s) * Pay.effort(s) * (s ? 1 + Lab.effect(s, 'making') : 1));
/** The orders a manager counts on this month: last month's, moved to this month's usual season and to what the indicators say. In a company's first year it is the season of the trade. */
export const expected = (s, m = s.month) => {
  const h = s.history[s.history.length - 1]; return h ? atHome(s, h, m) + Sh.promised(s, m) + Mk.expected(s, m) : 0;
};
// Another shoe from this month: last month's orders were for the old one, so the managers go by what their plan for the change says
export const turning = (s, h = s.history.at(-1)) => !!h?.quality && h.quality !== s.plan.quality && s.plan.turn?.q === s.plan.quality, turned = (s, h) => (turning(s, h) ? s.plan.turn.k : 1);
export const homeOf = s => atHome(s, s.history.at(-1), s.month);
const atHome = (s, h, m) => {
  const t = Dm.told(s); if (t) return t.now * Pn.shifts(s).all / t.x.f * Y.seasonOf(m, t.shops); // a demand report for this month says more than last month's orders
  const shops = Sh.part(h); return turned(s, h) * Math.max(0, h.want - Sh.single(h)) / Y.seasonOf(h.m, shops) * Y.seasonOf(m, shops) * Y.lean(s) * (turning(s, h) ? 1 : Pn.shifts(s).all); // the plan for another shoe has the new price in it
};
/** The number of pairs the production manager asks for: the expected orders and a safety stock, less what is in stock. Before a month with more orders than can be made or stored, a part is made early. */
/** The safety stock in percent. What the owner has set is what applies, whatever the manager would have chosen. */
export const extra = s => s.strategy.buffer;
/** The fewest pairs this month: a supplier discount that has been accepted can come with a smallest order. */
export const least = s => s.accepted && s.offer?.id === 'prepay' ? Math.min(s.offer.min || 0, capacity(s)) : 0;
export const followed = s => Math.max(least(s), asked(s));
const asked = s => {
  if (!s.history.length) return s.plan.make;
  const need = m => expected(s, m) * fromStock(s) * (1 + extra(s) / 100), most = flow(s), early = s.model === 1 || filler(s) ? 0 : Math.max(0, need(s.month + 1) - most); // nothing is built up of a model that is about to be replaced
  // Pairs that come next month are ordered for that month, and what this month leaves is counted off
  if (buys(s) && supplier(s).lead) return whole(s, Math.max(0, Math.min(capacity(s), r(need(s.month + 1)) - Math.max(0, r(s.units - taken(s) - expected(s, s.month) * fromStock(s))))));
  return whole(s, Math.max(0, Math.min(capacity(s), r(need(s.month) + early) - s.units + taken(s))));
};
// What an accepted offer adds to the pairs needed, or takes away
const taken = s => !s.accepted || !s.offer ? 0 : s.offer.id === 'bulk' ? s.offer.units : s.offer.id === 'surplus' ? -s.offer.units : 0;
/** What the owner takes out to live on. */
export const ownerCost = s => s.month < C.owner.after ? 0 : Pay.cost(s, C.owner.wage);
export const managerCost = (s, on = s.managers) => C.managers.reduce((a, x) => a + (on?.[x.id] && !s.coach?.[x.id] ? role(s, x.id).wage : 0), 0) + (on === s.managers ? P.beside(s).reduce((a, [id, x]) => a + wageOf(s, id, x), 0) : 0);
/** The analyst has a wage like the managers' and works part time in a small company, but leads nobody and decides nothing. s.analyst: { start, name, h, said }. */
export const analystCost = (s, on = s.analyst) => on ? Pay.wage(s, Math.round(C.analyst.wage * (on.h ?? P.hours(s)) * (on.c ? C.hire.interim : 1))) : 0;
/** The M&A manager, by the same rules. s.mna: { start, name, h, said }. */
export const mnaCost = (s, on = s.mna) => on ? Pay.wage(s, Math.round(C.mna.wage * (on.h ?? P.hours(s)) * (on.c ? C.hire.interim : 1))) : 0;
export const equity = s => s.b.capital + s.b.retained;
export const labour = s => buys(s) ? 0 : r((s?.workers && s.staff?.workers?.some(x => x.c) ? St.wages(s, 'workers') / s.workers : Pay.worker(s)) / output(s)); // people on contract make each pair dearer
/** What a pair costs before staff time: the material, or the supplier's price for a finished pair. */
/** Large orders are cheaper per pair. The supplier looks at the pairs a month over the last half year, after the first thousand. A small customer gets nothing, whoever asks. */
export const large = s => joint(s) >= C.volume.from;
export const volume = s => { const l = (s.own || s.history).slice(-6); return l.length < 3 ? 0 : l.reduce((a, h) => a + h.made, 0) / l.length; };
/** With the pairs that companies you control order together with you. */
export const joint = s => volume(s) + (s.shares ? Mn.volume(s) : 0);
export const bulkCut = (s, q = quality(s), v = joint(s)) => q.bulk * (1 - Math.exp(-Math.max(0, v - C.volume.from) / C.volume.wide));
/** Profit before tax as a share of sales over the last year, as in the yearly accounts everyone can read. */
const earned = s => { const l = s.history.slice(-12), rev = l.reduce((a, h) => a + h.pl.revenue, 0); return rev ? l.reduce((a, h) => a + h.pl.pretax, 0) / rev * 100 : 0; };
export const pairPrice = (s, q) => { const m = has(s, 'production') ? role(s, 'production') : {}; return r((buys(s) ? q.buy * supplier(s).price * (1 - (m.saving || 0) * P.skill(s, 'production')) : q.material * (1 - (m.waste || 0) * P.skill(s, 'production'))) * s.materials.factor * Y.goods(s) * Pay.prices(s) * (1 - bulkCut(s, q)) * (1 - Lab.effect(s, 'material'))); };
/** How online orders get to the customers. Only a supplier can send them, so not with own production. */
export const drop = s => (buys(s) && C.drops.some(x => x.id === s.plan.drop) ? s.plan.drop : 'none');
/** What the supplier takes for a pair sent straight to a customer, postage apart. Single pairs get no volume discount. */
export const dropPrice = s => r(C.qualities.find(q => q.id === s.plan.quality).buy * C.drop.price * s.materials.factor * Y.goods(s) * Pay.prices(s));
export const dropSend = s => Pay.cost(s, C.drop.send);
/** The part of the expected orders that has to come from stock. */
export const fromStock = s => { const h = s.history[s.history.length - 1]; return drop(s) !== 'all' || !h ? 1 : h.sold ? h.wholesale / h.sold : 0; };
export const materialCost = s => pairPrice(s, quality(s));
/** The ads the card can pay for this month: as planned, or less of each when the account and the bank can't carry them. */
export function card(s) { const ads = s.plan.ads, all = Ads.total(ads), room = Math.max(0, s.b.cash + s.plan.loan - due(s) + overdraft(s) + Math.max(0, s.history[s.history.length - 1]?.cf.fromCustomers || 0)); return all > room ? Object.fromEntries(Object.entries(ads).map(([k, v]) => [k, v > 1 ? Math.floor(v * room / all) : v])) : ads; }
/** The company with the prices it buys at when the month is closed: a discount that has been accepted replaces the one there is. */
export const bought = s => { const o = s.accepted && s.offer; return o?.id === 'prepay' ? { ...s, materials: { factor: 1 - o.cut, months: o.months, prepay: true } } : s; };
/** What is behind the price of a pair, each as a factor, so that a change can be explained. */
export const costParts = s => ({ q: `${buys(s) ? supplier(s).id : 'own'}-${quality(s).id}`, cost: materialCost(s), market: r(Y.goods(s) * 1000) / 1000, prices: r(Pay.prices(s) * 1000) / 1000, bulk: r((1 - bulkCut(s, quality(s))) * 1000) / 1000, offer: s.materials.factor });
export const unitCost = s => materialCost(s) + labour(s);
export const shelfPrice = s => r(s.plan.price * (1 - (promo(s).back ? 0 : promo(s).cut)));
/** More in stock when the month begins than an ordinary month and a bit, or an old model that soon has to go: then a sale has a reason. */
export const clearing = s => { const l = s.history.slice(-3); return l.length > 1 && s.units > l.reduce((a, h) => a + Mk.all(h).want, 0) / l.length * (s.model ? 0.5 : 1.3); };
/** What those who have bought before pay. */
export const againPrice = s => r(s.plan.price * (1 - promo(s).cut));

/** Office and management. Grows as the team does. */
/** Office and bookkeeping. Managers come on top. */
export const officeCost = s => placeOf(s).admin + r(Math.max(0, s.workers + s.reps + St.serving(s).people - C.overhead.freeHeads) * Pay.cost(s, C.overhead.perHead) * headCost(s));
/** The more people, the more meetings, systems and managers of managers each of them takes. 1 in a small company. */
export const headCost = (s, n = s.workers + s.reps + St.serving(s).people) => 1 + C.overhead.crowd[2] * (1 - Math.exp(-Math.max(0, n - C.overhead.crowd[0]) / C.overhead.crowd[1] / C.overhead.crowd[2])) * clamp((s.month - (s.eased ?? -12)) / 12, 0, 1);
/** Retailers a sales team can look after. The easy ones are won first, so each new person adds a little less. */
/** The shops a team of this size has time for, with the manager's help and those that come through companies you control. And how many people a number of shops takes. */
export const shopRoom = (s, reps = s.reps) => retailerRoom(reps, has(s, 'sales'), P.skill(s, 'sales')) + r(Mn.shops(s));
export const repsFor = (s, shops = s.retailers) => { let n = 0; while (n < C.rep.most && shopRoom(s, n) < Math.floor(shops)) n++; return n; };
export const retailerRoom = (reps, led, k = 1) => r(C.rep.retailers * Math.pow(reps, 0.88) * (led ? 1 + (manager('sales').room - 1) * k : 1));

/** Equity as a share of all assets, in percent. An overdraft is a debt, not a negative asset. */
export const solidity = b => { const a = Math.max(0, b.cash) + b.receivables + b.inventory + b.equipment + (b.goodwill || 0) + (b.shares || 0); return a > 0 ? clamp((b.capital + b.retained) / a * 100, -99, 100) : -99; };
/** The bank charges a strong company less. */
export const loanRate = (b, old = 0) => clamp(0.115 - 0.0008 * solidity(b), 0.05, 0.115) + C.bank.dear * clamp(C.bank.solid - solidity(b), 0, C.bank.solid) * (b.loan > 0 ? 1 - Math.min(old, b.loan) / b.loan : 1);
/** The interest the company pays now. */
export const rate = s => Math.max(0.02, loanRate(s.b, s.oldLoan) + Y.interest(s)) - (has(s, 'cfo') ? manager('cfo').rate * P.skill(s, 'cfo') : 0);

/** What the bank will lend in total, and how much you can owe without going under your own solidity target.
    Only the bank stops a loan. Going under your own target is allowed and shows in the follow-up. */
export function loanCaps(s) {
  const assets = s.b.cash + s.b.receivables + s.b.inventory + s.b.equipment + s.b.goodwill + s.b.shares, t = s.want.solidity / 100;
  return { bank: bankLimit(s), own: t ? Math.max(0, Math.floor((equity(s) / t - assets + s.b.loan) / 10000) * 10000) : Infinity };
}
/** In the month the bank gives you, it lends more than usual. */
export const rescue = s => s.grace === s.month && s.b.cash < 0 ? Math.max(LEVELS[s.level].overdraft, overdraft(s)) * C.bank.rescue : 0;
export const loanLimit = s => Math.max(s.b.loan, bankLimit(s)) + rescue(s);
function bankLimit(s) {
  const last = s.history.slice(-6);
  const avg = last.length ? last.reduce((a, h) => a + h.pl.ebitda, 0) / last.length : buys(s) ? 0 : 20000;
  return Math.max(placeOf(s).loan, r(clamp((equity(s) - (s.b.goodwill || 0)) * 0.6 + avg * 8, 0, Math.max(C.bank.lend[0], s.history.slice(-12).reduce((a, h) => a + h.pl.revenue, 0) * C.bank.lend[1])) / 50000) * 50000);
}

/** Rough company value: a multiple of the last year's EBIT plus net cash, never below book value of cash and debts. */
export function valuation(s) {
  const last = s.history.slice(-12);
  if (!last.length) return Math.max(0, equity(s));
  const year = last.reduce((a, h) => a + h.pl.ebit - h.pl.odd, 0) * 12 / Math.max(last.length, 6);
  const net = s.b.cash + s.b.receivables - s.b.payables - s.b.taxDebt - (s.b.bonusDebt || 0) - s.b.loan + s.b.shares;
  return Math.max(0, r(Math.max(equity(s), year * 4 * (0.7 + s.brand / 170) + net)));
}

/** Demand for the coming month before any random variation. alone leaves out what the competitors take. */
/** What customers go by. A new company has no reputation, and that is not the same as a bad one: at first they judge by the shoe, the price and the pictures. Within a little more than a year the opinions decide. */
export const standing = s => (s.abroad ? s.brand : Math.max(s.brand, (26 + 0.36 * quality(s).target) * Math.min(1, Math.max(0, 1.25 - s.month / 14))));
/** The first opinions weigh more than those that come when many have one already. */
const learns = s => 0.07 + 0.09 * Math.max(0, 1 - s.month / 12);
/** What draws people to the player this month if nobody else had changed: on, sh: online and in shops, back: those who return, by group of buyers. */
function draw(s) {
  const q = quality(s), p = promo(s), at = Ch.prefs(s.abroad), strict = Y.strict(s), level = LEVELS[s.level].demand, year = s.seasons || C.season, trend = s.market.factor * s.fresh, taste = (s.abroad ? s.taste?.[q.id] || 1 : C.taste[q.id]) * (s.rivals ? Ch.interest(s.rivals, s.abroad, q.id, s.month) : 1);
  const many = trend * taste * level * (s.scale || 1) * q.reach, month = year[s.month % 12] * many * Y.lift(s, q.id), order = year[(s.month + 1) % 12] * many * Y.shopLift(s, q.id); // shops order for the month after
  const worth = Pc.ref(s) * Pc.newer(s) * Pay.prices(s) * (s.dear || 1) * (0.86 + standing(s) / 360), aware = clamp(s.awareness + (Ads.lift(s.plan.ads, 'aware', adPower(s), s) + Cam.lift(s, 'aware')) * (1 - s.awareness / 100), 0, 100);
  const feel = Ch.name(standing(s), at), dear = shelfPrice(s) / worth - 1, known = Ch.named(standing(s), at), web = Ch.times(Ch.times(Ch.price(q.id, dear, at, strict), Ch.cares(s.sat, at)), known), shop = Ch.times(Ch.price(q.id, s.plan.price / worth - 1, at, strict * C.choice.shops), known), asked = Ch.total(web) || 1e-9;
  // New customers have to know the brand. Those who come back care less about the price and about what others do
  const lift = p.back ? 1 : p.old && clearing(s) ? p.old : p.lift, appeal = feel * month * lift * Pc.bargain(s) * Pc.trust(s) * Ch.service(s.sat, at), organic = 760 * C.customers.fresh * C.ads.organic * Math.pow(aware / 50, 0.9) * appeal;
  // A click becomes an order more often when the price feels fair, people speak well of you and the season is right
  const clicks = Ads.traffic(s.plan.ads, adPower(s), Y.adPrice(s), s).map(x => ({ ...x, buy: C.ads.buy * x.buy * feel * month * lift * Pc.bargain(s) * Pc.trust(s) * (0.4 + Ch.felt(C.choice.mix[q.id], s.sat) / 100) })), paid = e => clicks.map(({ buy, ...x }) => ({ ...x, orders: Math.min(x.clicks * 0.2, x.clicks * buy * e) }));
  const back = K.returning(s.customers) * year[s.month % 12] * many / q.reach / (level * (s.scale || 1)) * Y.lift(s, q.id) * (p.back ? p.lift : lift) * Pc.trust(s) * Pc.loyal(s, strict * at.price * (againPrice(s) / worth - 1)) * Math.pow(at.habit, 0.5) * Ads.extra(s.plan.ads, 'email', adPower(s), s);
  const whole = S.choice(s, 'terms').lift * (has(s, 'sales') ? 1 + (manager('sales').lift - 1) * P.skill(s, 'sales') : 1) * Pay.effort(s) * Ads.extra(s.plan.ads, 'display', adPower(s), s) * s.retailers * Sh.alone(s) * C.rep.orders * feel * Pc.trust(s) * (0.7 + aware / 170) * order;
  const first = Ch.times(web, (organic + paid(asked).reduce((a, x) => a + x.orders, 0) / asked)), mix = Pc.crowd(s).mix, inSeason = year[s.month % 12] * s.market.factor * level * Y.lift(s, q.id), ahead = year[(s.month + 1) % 12] * s.market.factor * level * Y.shopLift(s, q.id);
  // The pull is without season and cycle, which are the same for everybody
  return { pulls: Ch.each(k => (first[k] + Math.min(s.customers.ready, back) * mix[k]) / inSeason + shop[k] * whole / ahead + (s.abroad ? 0 : Sh.steady(s) * mix[k])), web, shop, asked, organic, paid, back, whole, mix, aware, worth };
}
export const pulls = s => draw(s).pulls;
export function demand(s, alone = false) {
  const x = draw(s), one = Ch.each(() => 1), m = alone ? { all: one, lost: 0 } : M.shared(s, x.pulls), get = o => Ch.total(Ch.times(o, m.all)) * (1 - m.lost), e = get(x.web);
  const paid = x.paid(e), fresh = r(x.organic * e) + r(paid.reduce((a, y) => a + y.orders, 0));
  // Habit protects those who come back from most of what the others do
  const again = r(Math.min(s.customers.ready, x.back * Math.sqrt(get(x.mix))));
  return { online: fresh + again, fresh, again, paid, wholesale: r(x.whole * get(x.shop)), aware: x.aware, worth: x.worth, market: alone ? null : m };
}

/** How the price feels to customers, in points. Zero is what they expect to pay. */
export const fairness = (s, d = demand(s)) => clamp((d.worth - shelfPrice(s)) / d.worth, -0.4, 0.3) * 30;

/** Offers follow how the company is doing: the pairs ordered in the last three months, the reputation and the shops. */
const usual = s => { const h = s.history.slice(-3); return h.length ? h.reduce((a, x) => a + x.want, 0) / h.length : 0; };
const halfYear = s => { const h = s.history.slice(-6); return h.length ? h.reduce((a, x) => a + x.sold, 0) / h.length : 0; };
const between = (s, a, b) => a + rnd(s) * (b - a);
const OFFERS = {
  // The terms vary so that some offers are good and some are bad. The text gives the facts and never says which
  bulk: {
    title: 'Large order from a department store', yes: 'Accept order', no: 'Decline',
    // Department stores only write to companies that people have heard of and that have shown for some time that they can deliver
    ok: s => { const x = C.noticed; return s.history.length >= x.months && halfYear(s) >= x.pairs && (!x.deal || Sh.deals(s).length > 0) && s.brand >= x.brand && s.awareness >= x.aware; },
    // Mostly a part of an ordinary month, now and then more than you can deliver. A known brand gets larger orders and a better price, and a large order a lower one
    make: s => { const size = Math.pow(rnd(s), 1.5) * 1.5 + 0.25; return { units: Math.min(storage(s), Math.max(10, r(usual(s) * size * (0.6 + s.brand / 125) / 10) * 10)), price: r(s.plan.price * clamp(between(s, 0.36, 0.68) + (s.brand - 50) / 1000 - size * 0.03, 0.3, 0.68) / 5) * 5, whole: true, wait: 1 + Math.floor(rnd(s) * 3), extra: rnd(s) < 0.4 ? r(usual(s) * size * s.plan.price * between(s, 0.02, 0.12) / 500) * 500 : 0 }; },
    text: o => `We want ${o.units} pairs at ${o.price} kr each and pay after ${(o.wait || 2) * 30} days.${o.extra ? ` We also want our own boxes and labels, which costs you ${fmt(o.extra)} kr.` : ''} The pairs are taken from stock first.${o.whole ? ' If you deliver fewer, we pay for fewer, and we will tell others about it.' : ''}`,
  },
  fair: {
    title: 'Stand at the spring trade fair', yes: 'Book the stand', no: 'Skip it',
    ok: s => s.month > 0 && s.place !== 'home', make: s => { const n = Math.max(2, r((6 + s.retailers * 0.12) * (0.5 + s.brand / 110) * between(s, 0.8, 1.3))); return { cost: r((6000 + n * between(s, 1000, 9000)) / 1000) * 1000, retailers: n, vary: true }; },
    text: o => `A stand costs ${fmt(o.cost)} kr. It usually brings about ${o.retailers} new retailers, if your sales team can look after them.`,
  },
  machine: {
    title: 'Used production line for sale', yes: 'Buy the line', no: 'Pass',
    ok: s => s.month > 3 && !buys(s) && s.lines < 4, make: s => ({ cost: r(lineCost(s) * between(s, 0.4, 0.95) / 5000) * 5000, full: lineCost(s) }),
    text: o => `Our factory is closing, and we sell a line for ${fmt(o.cost)} kr instead of ${fmt(o.full || C.line.cost)} kr. You pay now and can use it from next month. It needs staff to run.`,
  },
  prepay: {
    title: 'Discount from your supplier', yes: 'Take the deal', no: 'Keep normal terms',
    ok: s => s.materials.months === 0 && large(s) && (!buys(s) || supplier(s).credit > 0), make: s => ({ cut: r(between(s, 3, 18)) / 100, months: 3, min: rnd(s) < 0.6 ? Math.max(10, r(usual(s) * between(s, 0.6, 3.5) / 10) * 10) : 0 }),
    text: o => `What you buy gets ${r(o.cut * 100)}% cheaper for ${o.months} months, but you pay on delivery instead of a month later.${o.min ? ` You have to take at least ${fmt(o.min)} pairs this month, and pay also for those you have no room for.` : ''}`,
  },
  surplus: {
    title: 'Leftover pairs from your supplier', yes: 'Buy the pairs', no: 'Decline',
    ok: s => s.month > 1 && buys(s) && space(s) >= 20 && large(s),
    make: s => { const units = Math.max(10, Math.floor(Math.min(space(s), Math.max(20, usual(s)) * between(s, 0.4, 4)) / 10) * 10); return { units, price: r(materialCost(s) * between(s, 0.6, 1.25) / 5) * 5 }; },
    text: o => `Another customer has cancelled. You can buy all ${fmt(o.units)} pairs for ${fmt(o.price)} kr each, with your name on them. You pay on delivery, and they take room in your storage.`,
  },
  factoring: {
    title: 'Get paid early for your invoices', yes: 'Sell the invoices', no: 'Wait for payment',
    ok: s => s.b.receivables > 60000 && s.b.cash < 350000, make: s => ({ amount: s.b.receivables, fee: r(s.b.receivables * between(s, 0.02, 0.1)) }),
    text: o => `We pay out your ${fmt(o.amount)} kr in unpaid invoices now, for a fee of ${fmt(o.fee)} kr.`,
  },
};
const NEWS = [
  { ok: s => s.materials.months === 0, run: s => { s.materials = { factor: 1.14, months: 4 }; return ['Leather prices are up', buys(s) ? 'Your supplier charges 14% more for the next four months.' : 'Materials cost 14% more for the next four months.']; } },
  { ok: s => s.rivals.list.some(M.canSale), run: s => { const name = M.startSale(s); return [`${name} started a sale`, `Their shoes are 25% cheaper for two months.`]; } },
  { ok: s => s.market.months === 0, run: s => { s.market = { factor: 1.15, months: 2 }; return ['Retro sneakers are trending', 'Shoes like yours are in every magazine right now.']; } },
  { ok: () => true, run: s => { s.awareness = clamp(s.awareness + 14, 0, 100); return ['An artist wore your shoes', 'More people have heard of the brand.']; } },
  { ok: s => s.b.receivables > 80000, run: s => { const x = Cr.gone(s, true, between(s, 0.5, 1.5)); return ['A retailer went bankrupt', `You will not be paid for ${fmt(x.loss)} kr of invoices.${Cr.coverText(x)}`, x]; } },
];
export const offerInfo = s => s.offer && { ...OFFERS[s.offer.id], body: OFFERS[s.offer.id].text(s.offer) };
/** One decimal, with a real minus sign and never a negative zero. */
export const dec = v => { const x = v.toFixed(1); return x === '-0.0' ? '0.0' : x.replace('-', '\u2212'); };
export const fmt = n => r(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0').replace('-', '\u2212');

const TEAM = { workers: 'the production staff', reps: 'the sales team', service: 'customer service' };
/** Who leaves when, as in \u201c2 leave after March and 1 after May\u201d. */
export const goWhen = l => l.map((g, i) => `${g.n}${i ? '' : g.n > 1 ? ' leave' : ' leaves'} after ${monthName(g.out)}`).join(', ').replace(/, ([^,]*)$/, ' and $1');
const staffNotes = res => St.TEAMS.flatMap(k => { const o = res[k], n = o.fresh.reduce((a, g) => a + g.n, 0);
  return [...(n ? [`${n > 1 ? n : 'One'} in ${TEAM[k]} got notice. ${goWhen(o.fresh)}`] : []), ...(o.ended ? [`${o.ended > 1 ? o.ended : 'One'} on contract in ${TEAM[k]} left`] : []), ...(o.back ? [`${o.back > 1 ? `${o.back} notices` : 'One notice'} in ${TEAM[k]} taken back`] : []), ...(o.left ? [`${o.left > 1 ? o.left : 'One'} in ${TEAM[k]} left after their notice`] : [])]; });

/** Keeps every choice inside what is possible right now. */
export function cleanPlan(s) {
  const p = s.plan;
  if (!C.places.some(x => x.id === p.place) ) p.place = s.place;
  if (p.place === 'factory') { p.lines = Math.max(1 - s.lines, p.lines); } else { p.workers = 0; p.lines = -s.lines; } // the last line only goes with the whole production
  if (p.place === 'home') { p.reps = 0; p.managers = {}; p.analyst = p.mna = p.rd = false; s.strategy.service = 'self'; }
  p.ads = Object.fromEntries(channelsFor(s).map(c => [c.id, c.cost ? clamp(r(p.ads[c.id] || 0), 0, Ads.top(c, s)) : p.ads[c.id] ? 1 : 0]).filter(x => x[1] > 0));
  p.price = clamp(p.price, C.price.min, topPrice(s));
  p.watch = C.research.watch.includes(p.watch) ? p.watch : 0;
  if (!C.drops.some(x => x.id === p.drop)) p.drop = 'none';
  if (p.fill && !C.suppliers.some(x => x.id === p.fill)) delete p.fill;
  if (!C.suppliers.some(x => x.id === p.supplier)) p.supplier = C.suppliers[0].id;
  // What doesn't fit now is only put off: the number that was chosen comes back when there is room for it, unless another one has been chosen since
  { if (p.follow || p.wish && p.make !== p.held) delete p.wish; const want = p.wish || p.make; p.make = Math.max(least(s), whole(s, clamp(want, 0, capacity(s)))); if (p.make < want && !p.follow) { p.wish = want; p.held = p.make; } else { delete p.wish; delete p.held; } }
  if (!has(s, 'production')) p.follow = false;
  if (!has(s, 'marketing')) p.adsBy = false;
  p.reps = clamp(p.reps, 0, Math.max(C.rep.most, s.reps));
  p.lines = clamp(p.lines, -s.lines, Math.max(0, Math.min(10, MOST_LINES - s.lines)));
  // A line has places for so many people. Who is there already stays until a line is sold, and then those who no longer fit leave. cut: how many there were, if the line is kept after all
  if (p.place === 'factory') {
    const room = seats(s), most = p.lines < 0 ? room : Math.max(room, Math.min(s.workers, p.workers));
    if (p.lines < 0 && p.workers > most) { p.cut = Math.max(p.cut || 0, p.workers); p.cutTemps ??= St.temps(s, 'workers'); } else if (p.lines >= 0 && p.cut) { p.workers = Math.max(p.workers, Math.min(p.cut, Math.max(room, s.workers))); delete p.cut; if (p.cutTemps) (p.temps ??= {}).workers = p.cutTemps; delete p.cutTemps; }
    St.resize(s, 'workers', clamp(p.workers, 0, p.lines < 0 ? room : Math.max(room, St.staying(s, 'workers'))));
  } else { delete p.cut; delete p.cutTemps; }
  if (p.temps) for (const k of St.TEAMS) p.temps[k] = St.temps(s, k);
  if (p.temps && !St.TEAMS.some(k => p.temps[k])) delete p.temps;
  p.loan = clamp(p.loan, -s.b.loan, Math.max(0, loanLimit(s) - s.b.loan));
  if (s.model) p.model = false;
  if (p.buy) De.clean(s); if (p.stake) Sa.clean(s); if (p.team) Mn.clean(s); Mk.clean(s); Cam.clean(s); Lab.clean(s); if (p.enter && s.b.cash + p.loan < Mk.entry(s, p.enter)) p.enter = null;
  p.payout = clamp(p.payout || 0, 0, Math.max(0, Math.floor(Math.min(S.free(s), s.b.cash) / 10000) * 10000));
  return s;
}

/** Plays one month. Returns a new state; the old one is left alone. noise = false gives the forecast, and rivals lets the other companies move in it. */
export function step(old, { noise = true, rivals = noise } = {}) {
  Cl.use(old); const s = cleanPlan(copy(old));
  if (s.over) return s;
  if (noise) { Change.note(s); After.note(s); }
  const pl = zero(PL), cf = zero(CF), open = { ...s.b }, plan = s.plan, notes = [], count = Pn.note(s), ads = plan.ads;

  if (s.held && (plan.price !== s.held.price || plan.quality !== s.held.quality)) {
    if (s.history.length) Pc.changed(s, s.held?.price, plan.price); s.held = { price: plan.price, quality: plan.quality }; s.pay.at = s.pay.prices;
  }
  // Ads are paid by card. They stop when the account is empty and the bank says no
  { const paid = card(s); if (paid !== ads) { plan.ads = paid; notes.push(`The card was declined, so the ads stopped at ${fmt(Ads.total(plan.ads))} kr`); } }
  for (const mk of Mk.open(s)) if (mk.price !== mk.held) { if (mk.held !== null) { const v = Mk.view(s, { ...mk, price: mk.held }); Pc.changed(v, mk.held, mk.price); mk.crowd = v.crowd; } mk.held = mk.price; }

  const selling = plan.lines < 0 ? sale(s) : null; // the price that was shown

  // Ledger. Each helper keeps assets = debts + equity by itself.
  const cash = (kind, n) => { cf[kind] += n; s.b.cash += n; };
  const what = {}, result = (acc, n, why) => { pl[acc] += n; s.b.retained += n; if (why && n) { const l = what[acc] ||= [], x = l.find(y => y[0] === why); if (x) x[1] += n; else l.push([why, n]); } }; // why: what it was, for the lines that hold many different things
  const spend = (acc, kind, n, why) => { result(acc, -n, why); cash(kind, -n); };

  // 0. Things that became due
  if (s.b.payables) { cash('toSuppliers', -s.b.payables); s.b.payables = 0; }
  if (s.taxDue) { cash('tax', -s.taxDue); s.b.taxDebt -= s.taxDue; s.taxDue = 0; }
  if (s.bonus.due) { cash('staff', -s.bonus.due); s.b.bonusDebt -= s.bonus.due; notes.push(`Paid ${fmt(s.bonus.due)} kr in bonuses for last year`); s.bonus.due = 0; }
  if (s.news?.loss) {
    const loss = Math.min(s.news.loss, s.b.receivables); let left = loss;
    for (const d of s.due) { const x = Math.min(left, d.amount); d.amount -= x; left -= x; }
    const cover = Math.min(loss, s.news.cover || 0); s.b.receivables -= loss - cover; result('losses', -loss, Cr.BROKE);
    if (cover) { s.due.push({ in: 4, amount: cover }); result('losses', cover, Cr.PAID); } // it takes three months before the insurance pays
    notes.push(`A shop closed, and ${fmt(loss)} kr of its invoices will never be paid${cover ? `. The insurance covers ${fmt(cover)} kr` : ''}`);
  }

  // Dividend to the owner in January, from last year's profit
  if (s.month && s.month % 12 === 0) { const x = S.dividend(s), all = S.dividend(s, s.lastYear, true); if (x) { s.b.retained -= x; cash('dividend', -x); s.paidOut += x; notes.push(`Paid ${fmt(x)} kr in dividend to you`); } if (x < all) notes.push(`The bank stopped ${fmt(all - x)} kr of the dividend, since solidity would have gone under ${C.bank.solid}%`); }

  if (plan.payout) { const x = Math.max(0, Math.floor(Math.min(plan.payout, S.free(s), s.b.cash))); if (x) { s.b.retained -= x; cash('dividend', -x); s.paidOut += x; notes.push(`Paid ${fmt(x)} kr in extra dividend to you`); } }

  // 1. Bank
  if (plan.loan) { cash('loan', plan.loan); s.b.loan += plan.loan; s.oldLoan = Math.min(s.oldLoan || 0, s.b.loan); notes.push(plan.loan > 0 ? `Borrowed ${fmt(plan.loan)} kr` : `Paid back ${fmt(-plan.loan)} kr of the loan`); }

  // 2. Offer. One that changed the number of pairs only does so this month
  const back = s.accepted && !plan.follow && s.offer?.set === plan.make ? s.offer.was : undefined;
  let bulk = null, lot = 0, least = 0, prepaid = s.materials.prepay;
  if (s.offer && s.accepted) {
    const o = s.offer;
    if (o.id === 'bulk') { bulk = o; if (o.extra) spend('shipping', 'running', o.extra); }
    if (o.id === 'surplus') { lot = o.units; s.units += lot; s.b.inventory += lot * o.price; cash('toSuppliers', -lot * o.price); }
    if (o.id === 'fair') { spend('marketing', 'marketing', o.cost); const n = o.vary && noise ? r(o.retailers * between(s, 0.6, 1.4)) : o.retailers; s.retailers += n; notes.push(`${n} new retailers from the trade fair`); }
    if (o.id === 'machine') { cash('equipment', -o.cost); s.b.equipment += o.cost; s.lineAssets.push({ left: o.cost, monthly: r(o.cost / C.line.life) }); s.newLines = (s.newLines || 0) + 1; }
    if (o.id === 'prepay') { s.materials = { factor: 1 - o.cut, months: o.months, prepay: true }; prepaid = true; least = o.min || 0; }
    if (o.id === 'factoring') { const n = s.b.receivables; result('other', -o.fee, 'Invoices sold to a finance company'); cash('fromCustomers', n - o.fee); s.b.receivables = 0; s.due = []; }
    s.accepted = false; // the pairs are in the storage now
  }

  // 3. Production. Material and the staff time used become stock, spare staff time is a cost.
  const can = capacity(s), whole = Math.min(Math.max(plan.make, least), can), fill = filler(s), [made, more] = fill ? split(s, whole) : [whole, 0], material = made * materialCost(s), bought = more ? more * fillPrice(s) : 0;
  if (more) { if (fill.credit) s.b.payables += bought; else cash('toSuppliers', -bought); if (!fill.lead) { s.units += more; s.b.inventory += bought; } }
  const late = buys(s) && supplier(s).lead > 0;
  if (prepaid || (buys(s) && !supplier(s).credit)) cash('toSuppliers', -material); else s.b.payables += material;
  if (!late) s.b.inventory += material;
  const roomless = Math.max(0, least - made - more); if (roomless) { const n = roomless * materialCost(s); spend('other', 'toSuppliers', n, 'Pairs there was no room for'); notes.push(`You paid ${fmt(n)} kr for ${fmt(roomless)} pairs you had no room for`); }
  const wages = St.wages(s, 'workers'), used = Math.min(wages, made * labour(s));
  cash('staff', -wages); s.b.inventory += used; s.stockLabour += used; result('idle', -(wages - used));
  if (!late) s.units += made;

  // 4. Demand and sales
  const mine = pulls(s), push = M.shared(s, mine), pull = M.playerPull(s), mood = s.market.factor;
  const d = demand(s), shake = () => (noise ? 0.92 + rnd(s) * 0.16 : 1);
  const how = drop(s), want = { online: r(d.online * shake() * (how === 'all' ? C.drop.stay.all : 1)), wholesale: r(d.wholesale * shake()) };
  const sellable = s.units;
  const bulkSold = bulk ? Math.min(bulk.units, s.units) : 0; s.units -= bulkSold;
  // What has been agreed with stores goes first
  const agreed = Sh.orders(s, noise).map(o => { const n = Math.min(o.want, s.units); s.units -= n; return [o, n]; });
  // The markets share what there is after how much they want
  const far = Mk.orders(s, noise), asked = (how === 'all' ? 0 : want.online) + want.wholesale, wide = far.reduce((a, o) => a + o.want.online + o.want.wholesale, 0), short = asked + wide > s.units ? s.units / (asked + wide) : 1, kept = wide ? Math.min(s.units, Math.ceil(asked * short)) : s.units;
  const shelf = how === 'all' ? 0 : Math.min(want.online, kept); s.units -= shelf;
  // The supplier sends the rest, to those who are willing to wait
  const direct = how === 'all' ? want.online : how === 'rest' ? r((want.online - shelf) * C.drop.stay.rest) : 0, online = shelf + direct;
  const wantAgain = Math.min(want.online, r(d.online ? want.online * d.again / d.online : 0)), again = Math.min(wantAgain, online); // regulars are served first
  const wholesale = Math.min(want.wholesale, kept - shelf); s.units -= wholesale;
  for (const o of far) { const n = o.want.online + o.want.wholesale; o.units = Math.min(s.units, short < 1 ? r(n * short) : n); s.units -= o.units; }
  const byDeal = agreed.map(([o, n]) => Sh.sell(s, o, n, { cash, result, spend })), dealt = byDeal.reduce((a, x) => a + x.sold, 0), dealMiss = byDeal.reduce((a, x) => a + x.miss, 0); s.units += byDeal.reduce((a, x) => a + x.back, 0); notes.push(...byDeal.flatMap(x => x.notes));
  const sold = bulkSold + online + wholesale + dealt;
  const missed = want.online + want.wholesale - online - wholesale + dealMiss;

  const onlineRev = (online - again) * shelfPrice(s) + again * againPrice(s), paidWeb = online ? r(onlineRev / online) : shelfPrice(s);
  result('online', onlineRev); cash('fromCustomers', onlineRev);
  const whPrice = r(plan.price * C.wholesaleShare), whRev = wholesale * whPrice, bulkRev = bulk ? bulkSold * bulk.price : 0;
  s.due.forEach(x => x.in--);
  const paid = s.due.filter(x => x.in <= 0).reduce((a, x) => a + x.amount, 0);
  s.due = s.due.filter(x => x.in > 0);
  s.b.receivables -= paid; cash('fromCustomers', paid); const owed = s.b.receivables - byDeal.reduce((a, x) => a + (x.owed || 0), 0);
  const wait = S.choice(s, 'terms').months;
  if (whRev) { result('wholesale', whRev); if (wait) { s.b.receivables += whRev; s.due.push({ in: wait, amount: whRev }); } else cash('fromCustomers', whRev); }
  if (bulkRev) { result('wholesale', bulkRev); s.b.receivables += bulkRev; s.due.push({ in: bulk.wait || 2, amount: bulkRev }); }
  const value = s.b.inventory, work = s.stockLabour, part = (v, n) => r(v * n / sellable) || 0, gone = [];
  for (const o of far) { const g = Math.min(s.b.inventory, part(value, o.units)), w = Math.min(g, s.stockLabour, part(work, o.units)); s.b.inventory -= g; s.stockLabour -= w; gone.push(Mk.sell(s, o, o.units, g, { cash, result, spend })); }
  { const n = Cr.premium(s, s.b.receivables - owed); if (n) spend('losses', 'running', n, Cr.FEE); } // what shops bought on credit this month
  const cogs = s.units === 0 ? s.b.inventory : Math.min(s.b.inventory, part(value, sold - direct));
  const cogsLabour = s.units === 0 ? Math.min(cogs, s.stockLabour) : Math.min(cogs, s.stockLabour, part(work, sold - direct));
  s.b.inventory -= cogs; s.stockLabour -= cogsLabour; result('material', cogsLabour - cogs); result('making', -cogsLabour);
  spend('shipping', 'running', shelf * S.choice(s, 'delivery').cost + direct * dropSend(s)); if (direct) spend('material', 'toSuppliers', direct * dropPrice(s)); // the supplier is paid for each order
  s.wait = online ? direct / online : 0;
  // Pairs that are too old for the shop go to an outlet for less than they cost
  const l3 = [...s.history.slice(-2).map(h => Mk.all(h).want), sold + missed + wide], usual = s.history.length > 1 ? l3.reduce((a, x) => a + x, 0) / l3.length : 0, old_ = clearing(old), out = Math.min(s.units, Life.dead(s, usual)); let aged = null;
  if (out > 0) {
    const all = out === s.units, v = all ? s.b.inventory : Math.min(s.b.inventory, r(s.b.inventory * out / s.units)), w = all ? Math.min(v, s.stockLabour) : Math.min(v, s.stockLabour, r(s.stockLabour * out / s.units)), got = r(v * C.outlet.price);
    s.units -= out; s.b.inventory -= v; s.stockLabour -= w; result('material', got + w - v); result('making', -w); cash('fromCustomers', got); aged = { n: out, lost: v - got, end: s.model === 1 };
    notes.push(`${aged.end ? `The last ${fmt(out)} pairs of the old model` : `${fmt(out)} pairs that had stood too long`} went to an outlet for ${fmt(got)} kr. That is ${fmt(v - got)} kr less than they cost`);
  }
  if (more && fill.lead) { s.units += more; s.b.inventory += bought; }
  if (late && made) { s.units += made; s.b.inventory += material; } // by sea: on the shelves when the month is over

  // 5. Running costs
  spend('marketing', 'marketing', Ads.total(plan.ads)); if (Cam.fees(s)) spend('marketing', 'marketing', Cam.fees(s)); notes.push(...Cam.begin(s, { spend, rnd }));
  spend('salesStaff', 'staff', St.wages(s, 'reps'));
  spend('service', 'staff', St.serving(s).cost);
  { const n = Rs.budget(s) + Rs.ordered(s); if (n) spend('admin', 'running', n); }
  spend('rent', 'running', placeOf(s).rent);
  spend('lineRent', 'running', s.lines * lineRent(s) + repairs(s));
  spend('admin', 'running', officeCost(s)); spend('admin', 'staff', managerCost(s) + analystCost(s) + mnaCost(s) + Lab.wage(s) + Lab.crew(s) + ownerCost(s));
  notes.push(...Lab.begin(s)); if (Lab.fees(s)) spend('design', 'running', Lab.fees(s));
  if (plan.model && !s.model) { s.design = modelCost(s); s.model = C.model.months; notes.push('Started work on a new model'); }
  if (s.model) spend('design', 'running', r(modelCost(s) / C.model.months), 'New model');


  // 6. Wear on the equipment
  for (const a of s.lineAssets) { const w = Math.min(a.left, a.monthly); if (!a.left) a.extra = (a.extra || 0) + 1; a.left -= w; s.b.equipment -= w; result('depreciation', -w); }

  // 7. Investments and staff changes, in use from next month
  if (selling) {
    const book = selling.list.reduce((a, i) => a + s.lineAssets[i].left, 0); s.b.equipment -= book; cash('equipment', selling.price); result('disposal', selling.price - book);
    s.lineAssets = s.lineAssets.filter((_, i) => !selling.list.includes(i)); s.newLines = (s.newLines || 0) + plan.lines;
    notes.push(`Sold ${selling.n > 1 ? `${selling.n} production lines` : 'a production line'} for ${fmt(selling.price)} kr`);
  }
  if (plan.lines > 0) {
    const n = plan.lines * lineCost(s); cash('equipment', -n); s.b.equipment += n;
    for (let i = 0; i < plan.lines; i++) s.lineAssets.push({ left: lineCost(s), monthly: lineWear(s) });
    s.newLines = (s.newLines || 0) + plan.lines;
    const more = halls(s.lines + plan.lines) - halls(s.lines); if (more) { spend('other', 'running', more * hallOnce(s), 'Another factory building'); notes.push(`Another factory building is ready next month, for ${C.hall.lines} more lines`); }
  }
  if (plan.place !== s.place) { if (C.move[plan.place]) spend('other', 'running', C.move[plan.place], 'Moving to other premises'); notes.push({ home: 'You are moving everything home', store: 'The small warehouse is ready next month', depot: 'The large warehouse is ready next month', factory: 'Your own production is ready next month' }[plan.place]); }
  if (plan.enter) { const x = Mk.info(plan.enter), n = Mk.entry(s, plan.enter); spend('officeAbroad', 'running', n, `Starting in ${x.name}`); const mk = { ...Mk.enter(s, plan.enter), total: -n, fresh: true }; s.markets.push(mk); Ld.start(s, mk, plan.chief?.id === plan.enter ? plan.chief : Ld.pick(s, plan.enter), s.month + 1 + x.wait); notes.push(`Started preparing for ${x.in}. The shop opens in ${monthName(s.month + x.wait + 1)}`); }
  if (plan.exit) { const x = Mk.info(plan.exit), mk = Mk.get(s, plan.exit), n = Mk.closing(s, plan.exit); spend('officeAbroad', 'running', n, `Leaving ${x.name}`); s.markets = s.markets.filter(y => y !== mk); s.left = [...(s.left || []), { id: mk.id, since: mk.since, m: s.month, total: mk.total - n }].slice(-8); notes.push(`Left ${x.in}. Closing cost ${fmt(n)} kr`); }
  for (const x of Ld.parting(s)) { spend('officeAbroad', 'running', x.paid, 'Notice pay to a country manager'); Mk.get(s, x.id).total -= x.paid; notes.push(`Paid ${fmt(x.paid)} kr to ${x.n}, who ran ${Mk.info(x.id).name}, for the notice`); }
  const quits = {}, leaving = C.managers.reduce((a, x) => a + (P.leaves(s, x.id) ? role(s, x.id).wage * P.notice(s, x.id) : 0), 0);
  if (leaving) { spend('other', 'staff', leaving, 'Notice pay to managers'); notes.push(`Paid ${fmt(leaving)} kr to the managers who leave, for their notice`); }

  if (s.analyst && !plan.analyst && P.notice(s, 'analyst')) { const n = analystCost(s) * P.notice(s, 'analyst'); spend('other', 'staff', n, 'Notice pay to FP&A'); notes.push(`Paid ${fmt(n)} kr to FP&A, for the notice`); }

  // A competitor changes hands
  if (s.mna && !plan.mna && P.notice(s, 'mna')) { const n = mnaCost(s) * P.notice(s, 'mna'); spend('other', 'staff', n, 'Notice pay to the M&A manager'); notes.push(`Paid ${fmt(n)} kr to the M&A manager, for the notice`); }
  if (s.rd && !plan.rd && P.notice(s, 'rd')) { const n = Lab.wage(s) * P.notice(s, 'rd'); spend('other', 'staff', n, 'Notice pay to the head of R&D'); notes.push(`Paid ${fmt(n)} kr to the head of R&D, for the notice`); }
  notes.push(...Sa.earn(s, { cash, result })); if (plan.stake) { notes.push(Sa.trade(s, { cash, result })); delete plan.stake; }
  if (plan.team) { notes.push(Mn.start(s, { spend })); delete plan.team; }
  let taken = null, joined = {}; if (plan.buy) { const x = De.close(s, { cash, result, spend }); notes.push(x.note); taken = x.taken; joined = x.joined; }
  if (s.deals.length) notes.push(...De.month(s, { spend }));

  // People who earn less than they would elsewhere may leave by themselves
  if (noise && Pay.quits(s)) {
    const n = s.workers + s.reps;
    if (n && rnd(s) < Pay.quits(s)) { const k = rnd(s) * n < s.workers ? 'workers' : 'reps'; if (plan[k] > 0 && plan[k] >= s[k] && St.hired(s, k) < s[k]) { const n = r((k === 'workers' ? Pay.worker(s) : Pay.rep(s)) / 1000) * 1000; plan[k]--; quits[k] = 1; spend('other', 'staff', n, 'Finding somebody new'); notes.push(`${k === 'workers' ? 'One of the production staff' : 'Someone in the sales team'} left for a better paid job. Overtime and advertising for a new one cost ${fmt(n)} kr`); } }
    if (rnd(s) < Pay.quits(s) / 3) { const l = C.managers.filter(x => s.managers[x.id] && plan.managers[x.id]), x = l[Math.floor(rnd(s) * l.length)]; if (x) { P.left(s, x.id, 'pay', s.month + 1); delete plan.managers[x.id]; notes.push(`Your ${x.name === 'CFO' ? 'CFO' : role(s, x.id).name.toLowerCase()} left for a better paid job`); } }
  }

  // 8. Interest and tax
  const interest = r(open.loan * rate({ ...s, b: open }) / 12) + (s.b.cash < 0 ? r(-s.b.cash * OVERDRAFT_RATE / 12) : 0) - saving(s);
  if (interest) spend('interest', 'interest', interest);
  // Bonuses are a cost as the year goes, and a debt until January
  { const so = { ...pl }; totals(so); const n = Bon.settle(s, { m: s.month, pl: so, sold, want: sold + missed, units: s.units, b: { ...s.b }, shelf: paidWeb, ads: Ads.share(d.paid, d.fresh, online - again) }); if (n) { result('bonus', -n); s.b.bonusDebt += n; } }
  { const so = { ...pl }; totals(so); const x = De.test(s, so); if (x) { result('impairment', -x.n); s.b.goodwill -= x.n; notes.push(`Wrote down goodwill by ${fmt(x.n)} kr, because the business earns less than the purchase was meant to give`); } }
  const before = PL.reduce((a, k) => a + pl[k], 0);
  s.ytd += before - pl.impairment - pl.shares; // a written down goodwill doesn't lower the tax, and what comes from shares isn't taxed
  const taxNow = r(Math.max(0, s.ytd - s.loss) * TAX), dTax = taxNow - s.taxYtd;
  if (dTax) { result('tax', -dTax); s.b.taxDebt += dTax; s.taxYtd = taxNow; }

  // Totals
  totals(pl);

  // 9. Market reactions
  const q = quality(s), p = promo(s);
  const fair = fairness(s, d);
  const fine = more ? fill.target * more / (made + more) : 0; // pairs from a better workshop lift the name by their share
  s.brand = clamp(s.brand + (q.target + Lab.effect(s, 'comfort') + fine + fair - s.brand) * learns(s) + (Ads.lift(plan.ads, 'brand', adPower(s), s) + Cam.lift(s, 'brand')) * (1 - s.brand / 110) + p.brand * (old_ ? C.crowd.calm : 1) - (missed > 0 ? Math.min(3, 5 * missed / (sold + missed)) : 0), 0, 100);
  const parts = S.satisfactionParts(s, fair, missed / Math.max(1, sold + missed));
  s.sat = clamp(s.sat + (S.satisfactionPull(s, fair, missed / Math.max(1, sold + missed)) + Lab.effect(s, 'comfort') - s.sat) * 0.25, 0, 100);
  if (bulk) { const short = 1 - bulkSold / bulk.units; if (short > 0) { if (bulk.whole) s.brand = clamp(s.brand - 4 * short, 0, 100); notes.push(`The department store got ${fmt(bulkSold)} of the ${fmt(bulk.units)} pairs it ordered`); } }
  { const x = Ads.tired(plan.ads, old); if (x >= 0.5) { s.sat = clamp(s.sat - x * 0.25, 0, 100); parts.push(['Too many emails', -Math.max(1, r(x))]); } }
  { const x = Pc.mood(s); s.sat = clamp(s.sat + x.sat * 0.25, 0, 100); s.brand = clamp(s.brand + x.brand, 0, 100); if (x.sat <= -1) parts.push(['A price they aren\u2019t used to', Math.round(x.sat)]); }
  s.brand = clamp(s.brand + (Ch.felt(C.choice.mix[q.id], s.sat) - 60) * 0.02, 0, 100);
  const crowd = K.pass(s.customers, { fresh: online - again, again, refused: wantAgain - again, sat: Ch.felt(Pc.crowd(s).mix, s.sat) }), had = K.size(s.customers);
  s.customers = crowd.base; const left = Pc.month(s, online - again, plan.price, old_);
  if (left.lost >= 5) notes.push(`About ${fmt(left.lost)} customers left because the price was ${r(left.jump * 100)}% above what they were used to${left.gone.low > left.lost / 2 ? ', most of them price-conscious' : ''}`);
  s.awareness = clamp(d.aware * 0.85, 5, 100);
  const was = s.fresh, life = Life.pass(s, noise ? () => rnd(s) : null);
  if (life === 'new') notes.push('The new model is ready and goes on sale next month. People accept a higher price more easily for something new');
  if (life === 'flop') notes.push('The new model hasn\u2019t caught on. People looked at it, but few want it');
  if (life === 'hit') notes.push(s.life.peak > 1.1 ? 'People like the new model, and more of them hear about it' : 'The new model sells, but many felt that the last one was still new');
  far.forEach((o, i) => Mk.react(s, o, gone[i], noise));
  const room = shopRoom(s);
  const unhappy = want.wholesale ? (want.wholesale - wholesale) / want.wholesale : 0;
  s.retailers = Math.max(0, Math.round((s.retailers + (room - s.retailers) * (room > s.retailers ? 0.28 : 0.4) - s.retailers * unhappy * 0.15) * 10) / 10);
  if (s.materials.months && --s.materials.months === 0) s.materials = { factor: 1, months: 0 };
  if (s.market.months && --s.market.months === 0) s.market = { factor: 1, months: 0 };

  if (s.month && s.month % 12 === 0) { const x = Pay.review(s), pc = v => v.toFixed(1) + '%'; if (managerCost(s) || s.workers || s.reps) notes.push(`Salaries rise by ${pc(x.own)} from February. The trade raised them by ${pc(x.trade)}`); else notes.push(`Prices in the trade rose by ${pc(x.prices)}`); const h = P.rehour(s); if (s.analyst) s.analyst.h = P.hours(s); if (s.mna) s.mna.h = P.hours(s); if (s.rd) s.rd.h = P.hours(s); if (h) notes.push(h < 1 ? `The managers work ${r(h * 100)}% of full time from now on` : 'The managers work full time from now on'); }

  const share = made / Math.max(1, fill ? Math.min(can, r(wages / Math.max(1, labour(old)))) : can);
  s.history.push({ ...(Object.keys(what).length ? { what } : {}), ...(count ? { count } : {}), ...(taken ? { taken } : {}),
    m: s.month, pl, cf, b: { ...s.b }, open, sold, online, web: want.online, wholesale: wholesale + dealt, bulk: bulkSold, ...(agreed.length ? { deals: dealt + dealMiss, stores: byDeal.map(({ notes, ...x }) => x) } : {}), made: made + more + lot, ...(more ? { bought: more } : {}), ...(late && made || more && fill.lead ? { late: 1 } : {}), missed, units: s.units, use: share, can: can + lot, climate: r(Y.wave(old, plan.quality) * Math.exp(2.5 * (1 - Y.strict(old)) * (shelfPrice(old) / d.worth - 1)) * 1000) / 1000, shops: s.retailers,
    unit: costParts(old), place: s.place, again, base: K.size(s.customers), lost: had + online - again - K.size(s.customers), price: plan.price, brand: r(s.brand), stand: r(standing(s)), aware: r(d.aware), sat: r(s.sat * 10) / 10, want: sold + missed, workers: s.workers, output: output(s), reps: s.reps, lines: s.lines, notes, value: 0,
    fair: r(fair * 10) / 10, parts, ...(left.lost ? { left } : {}), promo: plan.promo, quality: plan.quality, fresh: was, ...(aged ? { aged } : {}), ...(direct ? { direct } : {}),
    ...(gone.length ? { abroad: gone } : {}), shelf: paidWeb, ads: Ads.more(Ads.share(d.paid, d.fresh, online - again), old, adPower(old), { again, whole: wholesale, web: paidWeb - materialCost(old) - S.choice(old, 'delivery').cost, shop: paidWeb * C.wholesaleShare - materialCost(old) }), adsWant: Ads.share(d.paid, d.fresh, want.online - wantAgain).reduce((a, x) => a + x.orders, 0),
  });
  { const g = Sa.snapshot(s); if (g.length) s.history[s.history.length - 1].group = g; }
  s.history[s.history.length - 1].value = valuation(s);

  if (noise) P.drift(s, s.history[s.history.length - 1], Y.read(s).id);

  // 10. Next month
  if (s.month % 12 === 11) { // year end: tax falls due, a loss can be used later
    s.taxDue = s.b.taxDebt;
    s.lastYear = s.history.slice(-12).reduce((a, h) => a + h.pl.net, 0);
    s.loss = Math.max(0, s.loss - s.ytd); s.ytd = 0; s.taxYtd = 0;
  }
  if (noise && s.month % 12 === 11) s.reviews.push(B.review(s, s.month));
  if (rivals) {
    Mn.help(s); M.play(s.rivals, s, { month: s.month, mood, pull, pulls: mine, price: shelfPrice(old), quality: plan.quality, ads: Ads.total(plan.ads), want: online + wholesale + missed, margin: earned(s), served: S.speed(s) + St.serving(s).sat });
    const rev = s.rivals.list.map(v => { const x = v.hist[v.hist.length - 1]; return x?.m === s.month ? x.rev : 0; }), got = pl.online + pl.wholesale;
    s.history[s.history.length - 1].market = { all: rev.reduce((a, x) => a + x, got), rank: 1 + rev.filter(x => x > got).length, factor: push.factor, parts: push.parts, none: push.none, you: push.you };
  }
  if (noise) notes.push(...Rs.month(s)); else delete s.plan.study;
  s.month++;
  if (noise) notes.push(...Sh.pass(s));
  if (noise && s.eco) Y.pass(s.eco, s.month - 1);
  if (noise && s.world) Mk.pass(s, s.month - 1);
  const fresh = noise ? De.newcomers(s) : null;
  for (const mk of s.markets) if (mk.fresh) delete mk.fresh; else if (mk.wait && !--mk.wait) notes.push(`${Mk.info(mk.id).name} opens now. Nobody knows the brand there yet`);
  if (plan.managers.production && !has(s, 'production')) plan.follow = true; // a new production manager takes over the number of pairs
  if (plan.managers.marketing && !has(s, 'marketing')) { plan.adsBy = true; plan.adTotal = Ads.total(plan.ads); } // and a marketing manager the division of the ad budget
  s.place = plan.place; notes.push(...staffNotes(St.close(s, quits, s.month - 1, joined))); notes.push(...P.change(s), ...P.report(s)); Ld.change(s); s.managers = { ...plan.managers }; s.lines += s.newLines || 0; s.newLines = 0;
  delete plan.cut; delete plan.cutTemps; plan.lines = 0; plan.loan = 0; plan.model = false; plan.payout = 0; plan.enter = plan.exit = plan.buy = null; delete plan.chief; plan.ads = ads;
  if (back !== undefined) plan.make = back;
  s.offer = null; s.accepted = false; s.news = null; delete s.notice;
  // The bank waits a month the first time, and a company can't owe more than it owns for ever
  const last = s.b.cash < -overdraft(s) && !s.grace; if (last) s.grace = s.month; else if (s.b.cash < -overdraft(s)) { s.over = true; s.cause = 'cash'; }
  s.under = equity(s) < 0 ? (s.under || 0) + 1 : 0; if (!s.over && s.under >= C.bank.under) { s.over = true; s.cause = 'equity'; }
  if (s.month === RUN_MONTHS) s.finished = true;
  if (noise && !s.over) { surprise(s); if (fresh && !s.news) { const x = M.about(fresh[0]); s.news = { title: `${x.name} enters the market`, text: 'It sells to the same customers as you. You can see its price under Strategy and Market.' }; } if (last) s.news = { title: 'The bank gives you one month', bank: true, text: `The account is ${fmt(-s.b.cash)} kr below zero, and the limit is ${fmt(overdraft(s))}. If it is still past the limit when ${monthName(s.month)} closes, the company is over. The bank can lend up to ${fmt(loanLimit(s))} kr in all this month. You can also sell what you have, or cut the costs.` }; else if (s.under === 1 || s.under === 9) s.news = { title: 'The company owes more than it owns', text: `Equity is ${fmt(equity(s))} kr. The bank accepts that for ${C.bank.under} months in a row${s.under > 1 ? `, and ${C.bank.under - s.under} are left` : ''}. A profit brings it back.` }; if (s.month % 12 === 0) B.newBudget(s); }
  if (noise) After.learn(s);
  if (noise && plan.ads.pr) { const u = rnd(s), c = Ads.find('pr'); s.press = c.luck.find(x => u < x[0])[1]; if (s.press > 3 && !s.news) s.news = { title: 'The newspapers are writing about your shoes', text: 'Your PR agency got a long article printed, and others picked it up.' }; else if (s.press < 0 && !s.news) s.news = { title: 'An article went the wrong way', text: 'A journalist your PR agency invited wrote about what the shoes cost to make. It hurts the reputation a little.' }; } else delete s.press;
  if (noise && s.camps) { const x = Cam.month(s, rnd); if (x && !s.news) s.news = x; }
  if (noise && !s.over) s.news ||= Cl.pass(s, !!s.news);
  if (noise && plan.adsBy && has(s, 'marketing')) plan.ads = Ads.divide(s, plan.adTotal);
  if (noise && plan.follow && has(s, 'production')) plan.make = followed(s);
  const wasMake = plan.make, chosen = plan.wish; cleanPlan(s);
  if (!plan.follow && plan.wish && plan.make !== wasMake) notes.push(plan.make ? `Only ${fmt(plan.make)} of the ${fmt(plan.wish)} pairs you chose fit now. The rest is back when there is room` : `Nothing more fits until you have sold some. Then it is back to ${fmt(plan.wish)} pairs`);
  else if (!plan.follow && chosen && !plan.wish && plan.make === chosen) notes.push(`There is room again, so it is back to ${fmt(chosen)} pairs`);
  if (noise && !s.over) { notes.push(...Lab.month(s, rnd)); Lab.choose(s); } else if (s.lab) s.lab.run = s.lab.run.filter(x => x.end > s.month);
  return s;
}

function surprise(s) {
  const x = rnd(s);
  const offers = Object.keys(OFFERS).filter(id => id !== s.lastOffer && OFFERS[id].ok(s));
  if (offers.includes('factoring') && x < 0.6) { s.offer = { id: 'factoring', ...OFFERS.factoring.make(s) }; }
  else if (x < 0.42 && offers.length) { const id = offers[Math.floor(rnd(s) * offers.length)]; s.offer = { id, ...OFFERS[id].make(s) }; }
  else if (x < 0.66 && s.month > 2) {
    const n = NEWS.filter((_, i) => i !== s.lastNews && NEWS[i].ok(s));
    const pick = n[Math.floor(rnd(s) * n.length)];
    const [title, text, x] = pick.run(s); s.lastNews = NEWS.indexOf(pick); s.news = { title, text, ...x };
  }
  // Weaker shops fail more often in bad times, and the invoices they leave are not paid
  if (!s.news && s.b.receivables > 20000 && s.retailers >= 2 && rnd(s) < Y.failing(s)) { const x = Cr.gone(s, false, between(s, 0.5, 1.5)); s.retailers = Math.max(0, s.retailers - 1); s.news = { title: 'A shop that sold your shoes has closed', text: `${fmt(x.loss)} kr of invoices will not be paid.${Cr.coverText(x)}`, ...x }; }
  if (!s.news && s.eco?.head) { s.news = s.eco.head; s.eco.head = null; }
  if (s.offer) s.lastOffer = s.offer.id;
}

/** The coming month without chance. Used in tests and by the test players only, never shown. */
export const forecast = s => { const h = step(s, { noise: false }).history; return h[h.length - 1]; };
export const balances = b => ASSETS.reduce((a, k) => a + b[k], 0) === DEBTS.reduce((a, k) => a + b[k], 0);

/** Why cash moved differently from profit. The parts always add up to the change in cash. */
export function bridge(h) {
  const d = k => h.b[k] - h.open[k];
  return [
    ['Net profit', h.pl.net], ['Wear on equipment, not paid in cash', -h.pl.depreciation], ['Unpaid customer invoices', -d('receivables')],
    ['Money tied up in stock', -d('inventory') + (h.taken?.inventory || 0)], ['Bills not yet paid', d('payables')], ['Tax not yet paid', d('taxDebt')], ['Bonuses not yet paid', d('bonusDebt') || 0],
    ['Gain or loss on sold equipment', -h.pl.disposal], ['Goodwill written down', -(h.pl.impairment || 0)], ['Result from shares, not paid in cash', -(h.pl.shares || 0)], ['Dividends from shares', h.cf.shares || 0], ['Companies and shares bought', h.cf.deals || 0], ['Equipment bought and sold', h.cf.equipment], ['Loan', h.cf.loan], ['Dividend to you', h.cf.dividend],
  ];
}
/** Adds several months together for a year-to-date report. */
export function sum(list) {
  const add = k => Object.fromEntries(Object.keys(list[0][k]).map(x => [x, list.reduce((a, h) => a + h[k][x], 0)]));
  const e = list[list.length - 1];
  const inventory = list.reduce((a, h) => a + (h.taken?.inventory || 0), 0);
  return { ...e, taken: { inventory }, pl: add('pl'), cf: add('cf'), open: list[0].open, sold: list.reduce((a, h) => a + h.sold, 0) };
}
