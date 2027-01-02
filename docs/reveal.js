// What kind of market it was, told when a run is over and never before. climate.js knows the figures, this file has the words for them. Pure functions.
import { COMPANY as C } from './company.js';
import { causes, look, change as changeOf } from './climate.js';

// The hidden causes when they are strong, one way and the other
const CAUSE = {
  W: [['Rich customers', 'Many looked for quality and accepted higher prices. Rent and tax tended to be higher too.'], ['Customers with little to spend', 'Many looked for a low price, and few paid extra for quality.']],
  M: [['An old market', 'It grew slowly, the competitors were well known, and large stores asked for more.'], ['A young market', 'It had room to grow, the competitors were weaker, and newcomers were on their way.']],
  L: [['Costly labour', 'Pay was high for everyone you hired, but each person in production made more.'], ['Cheap labour', 'Pay was low for everyone you hired, but each person in production made less.']],
  T: [['Open trade', 'Material and shoes from abroad were cheap, and good ideas were copied sooner.'], ['Closed borders', 'Material and shoes from abroad were expensive, and customs were high.']],
  D: [['People lived online', 'Ads online were sought after, customers compared prices, and shops sold less.'], ['People liked real shops', 'Shops sold a lot, and outdoor ads and events worked well. Parcels cost more to send.']],
  C: [['Easy money', 'Banks lent a lot at a low interest, to your competitors as well.'], ['Careful banks', 'Banks lent little, charged more and wanted more of your own money in the company.']],
  F: [['Fast fashion', 'Models got old quickly, people changed brand often, and creators sold well.'], ['Slow fashion', 'Models lasted long, and people stayed with the brand they knew.']],
  U: [['Unsettled times', 'Demand, currencies and unpaid bills swung more than usual.'], ['Calm times', 'Demand and currencies moved less than usual.']],
};
// Each factor: its group, its name and how it is written. % is compared with an ordinary market, p is a share, the others have a unit
const G = ['Customers', 'The market', 'Models', 'Competitors', 'Costs', 'Supply', 'Being seen', 'Stores', 'Money', 'Other countries', 'People and knowledge'];
const NAMES = {
  'prefs.mix.low': [0, 'Price-conscious customers', '%'], 'prefs.mix.mid': [0, 'Customers in the middle', '%'], 'prefs.mix.high': [0, 'Customers after quality', '%'], 'prefs.price': [0, 'How much the price mattered', '%'], 'prefs.name': [0, 'How much a known name mattered', '%'], 'prefs.service': [0, 'How much service and delivery mattered', '%'], 'prefs.habit': [0, 'Habit of staying with one brand', '%'],
  'taste.basic': [0, 'Liking for basic shoes', '%'], 'taste.standard': [0, 'Liking for standard shoes', '%'], 'taste.premium': [0, 'Liking for premium shoes', '%'], 'qualities.*.ref': [0, 'What people thought a shoe was worth', '%'], 'customers.back': [0, 'Customers who ordered again each month', 'p'], 'customers.leave.at60': [0, 'Customers who left each month', 'p'], 'customers.leave.refused': [0, 'Customers lost when shoes ran out', 'p'], 'crowd.up': [0, 'How fast people got used to a higher price', 'p', ' a month'],
  size: [1, 'Size of the market', '%'], 'choice.grows.basic.0': [1, 'Growth of basic shoes, in all', 'p'], 'choice.grows.standard.0': [1, 'Growth of standard shoes, in all', 'p'], 'choice.grows.premium.0': [1, 'Growth of premium shoes, in all', 'p'], 'choice.grows.*.1': [1, 'Time until growth was fastest', '%'], 'season.peaks': [1, 'How tall the seasonal peaks were', '%'], 'season.autumn': [1, 'Sales moved from spring to autumn', 'p'], 'cycle.length': [1, 'Length of good and bad times', '%'], 'cycle.strong': [1, 'Strength of good and bad times', '%'], 'cycle.trend': [1, 'Strength of the long trend in taste', '%'],
  'model.fade': [2, 'How fast a model got old', 'p', ' a month'], 'model.flop': [2, 'Risk that a new model failed', 'p'], 'model.usual': [2, 'What an ordinary new model sold, against the old one', 'p'], 'model.cost': [2, 'Price of a new model', 'kr'], 'model.months': [2, 'Time to develop a model', 'u', ' months'],
  'rivals.*.cash': [3, 'Their cash at the start', '%'], 'rivals.*.shops': [3, 'Their shops', '%'], 'rivals.*.price': [3, 'Their prices', '%'], 'choice.fat': [3, 'Your margin that made them cut prices', 'u', '%'], 'choice.entry': [3, 'How fast new companies could enter', 'p', ' a month'], 'choice.most': [3, 'Room for companies', 'u', ''], copying: [3, 'How quickly a good shoe was copied', '%'], 'deals.years': [3, 'What owners wanted for their company', 'u', ' × EBITDA'],
  'qualities.@basic.material': [4, 'Material for a basic shoe', 'kr'], 'qualities.@standard.material': [4, 'Material for a standard shoe', 'kr'], 'qualities.@premium.material': [4, 'Material for a premium shoe', 'kr'], 'qualities.*.buy': [4, 'A finished pair from the agent', '%'], 'worker.wage': [4, 'A person in production, a month', 'kr'], 'worker.output': [4, 'Pairs each person made a month', 'u', ''], 'managers.*.wage|analyst.wage|mna.wage|rd.wage': [4, 'Pay for managers', '%'], 'rep.wage': [4, 'A salesperson, a month', 'kr'], inflation: [4, 'Inflation in ordinary times', 'u', '%'], 'line.cost': [4, 'A production line', 'kr'], 'places.*.rent': [4, 'Rent', '%'], 'delivery.*.cost': [4, 'Delivery of an online order', '%'], tax: [4, 'Tax on profit', 'p'],
  'qualities.*.bulk': [5, 'Discount for large orders', '%'], 'suppliers.@direct.price': [5, 'Price at the factory abroad, against the agent', 'p'], 'suppliers.@direct.min': [5, 'Smallest order from the factory abroad', 'u', ' pairs'], 'suppliers.@near.price': [5, 'Price at the workshop in Europe, against the agent', 'p'], 'drop.price': [5, 'Price of direct shipping, against the usual', 'p'], 'places.*.room': [5, 'Room for storage', '%'],
  'channels.@social.cpm': [6, 'Ads online, 1\u00a0000 views', 'kr'], 'channels.@creators.buy': [6, 'Effect of creators', 'ratio'], 'channels.@search.cpm': [6, 'Ads in search, 1\u00a0000 views', 'kr'], 'channels.@outdoor.aware': [6, 'Effect of outdoor ads', 'ratio'], 'channels.@email.lift': [6, 'Extra orders from email', 'p'], 'channels.@community.brand': [6, 'Effect of running clubs and events', 'ratio'], 'ads.organic': [6, 'Orders that came without an ad', 'ratio'],
  wholesaleShare: [7, 'What stores paid, of your price', 'p'], 'choice.shops': [7, 'How strongly stores reacted to a high price', 'ratio'], 'rep.orders': [7, 'Pairs each shop ordered at most', 'u', ''], 'rep.retailers': [7, 'Shops each salesperson looked after', 'u', ''], 'stores.*.brand': [7, 'Reputation large stores asked for', '%'], 'stores.*.size': [7, 'Pairs large stores took', '%'], 'bargain.fine': [7, 'Fine for a late delivery', 'p'], 'cycle.risk': [7, 'Risk that a shop closed without paying', 'p', ' a month'],
  'cycle.rate': [8, 'Interest from the central bank in ordinary times', 'p'], 'bank.lend.1': [8, 'What the bank lent, of a year\u2019s sales', 'p'], 'bank.room': [8, 'Overdraft, of a month\u2019s sales', 'p'], 'bank.solid': [8, 'Solidity the bank wanted', 'u', '%'], 'bank.under': [8, 'Time the bank waited with negative equity', 'u', ' months'],
  'markets.*.entry': [9, 'Cost to enter a country', '%'], 'markets.*.duty': [9, 'Customs', '%'], 'markets.*.swing': [9, 'Swings in exchange rates', '%'], 'markets.*.returns': [9, 'Returns', '%'], 'markets.*.freight': [9, 'Freight', '%'],
  quits: [10, 'How easily underpaid staff left', 'ratio'], 'rd.hit': [10, 'Chance that an R&D project worked', 'p'], 'rd.half': [10, 'Time until half of an improvement was copied', 'u', ' months'], 'demand.kinds.*.cost': [10, 'Price of demand reports', '%'],
};
const ABROAD = { 'prefs.mix.low': 'price-conscious customers', 'prefs.mix.high': 'customers after quality', 'prefs.price': 'how much the price mattered', 'prefs.name': 'how much a known name mattered', 'prefs.service': 'how much service mattered', size: 'size of the market', adCost: 'price of ads' };
/** The group, name and way of writing for a factor, or null for a competitor that wasn't there. */
export function named(key, c) {
  let m = /^rivals\.@(\w+)\./.exec(key); if (m) { const x = C.rivals.find(y => y.id === m[1]); return c?.four && !c.four.includes(m[1]) ? null : [3, `How well known and liked ${x.name} was`, '%']; }
  m = /^markets\.@(\w+)\.(.+)$/.exec(key); if (m) return [9, `${C.markets.find(x => x.id === m[1]).name}: ${ABROAD[m[2]]}`, '%'];
  return NAMES[key];
}
const space = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'), minus = t => String(t).replace('-', '\u2212');
function write(v, [, , kind, unit = '']) {
  if (kind === 'kr') return `${space(Math.round(v))}\u00a0kr`;
  if (kind === 'p') { const n = v * 100; return minus(`${Math.abs(n) < 25 ? Math.round(n * 10) / 10 : Math.round(n)}%${unit}`); }
  return minus(`${space(Math.round(v * 10) / 10)}${unit}`);
}
const against = n => { const p = Math.round((n - 1) * 100); return p ? `${p > 0 ? '+' : '\u2212'}${Math.abs(p)}%` : 'As usual'; };
/** One factor as a row: its name, its value and what is ordinary. */
function rowOf(x, c) {
  const n = named(x.key, c); if (!n) return null;
  if (n[2] === '%' || n[2] === 'ratio') return { key: x.key, t: x.t, g: n[0], name: n[1], value: against(x.by ?? x.value / x.ordinary), usual: '' };
  const value = write(x.value, n), usual = write(x.ordinary, n); return { key: x.key, t: x.t, g: n[0], name: n[1], value, usual };
}
/** What the market was like from the start: the strong causes, the figures furthest from ordinary, and all of them in groups. */
export function market(c) {
  const d = causes(c.code), strong = Object.entries(d).filter(x => Math.abs(x[1]) >= 1.3).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([k, n]) => ({ title: CAUSE[k][n > 0 ? 0 : 1][0], text: CAUSE[k][n > 0 ? 0 : 1][1] }));
  const rows = look(c).map(x => rowOf(x, c)).filter(Boolean), far = rows.filter(x => x.g !== 9 && x.value !== x.usual && x.value !== 'As usual').sort((a, b) => Math.abs(b.t) - Math.abs(a.t)).slice(0, 8);
  return { strong, far, groups: G.map((name, g) => ({ name, rows: rows.filter(x => x.g === g) })), four: c.four.map(id => [...C.rivals, ...C.newcomers].find(x => x.id === id).name) };
}
/** The large change: whether it has come, when, and what it does to each figure. */
export function change(c) {
  const x = changeOf(c); if (!x) return null; const a = look(c), b = look(c, true), of = l => k => rowOf(l.find(y => y.key === k), c);
  return { ...x, rows: x.keys.map(k => [of(a)(k), of(b)(k)]).filter(y => y[0] && y[0].value !== y[1].value).map(([p, q]) => ({ name: p.name, before: p.value, after: q.value })) };
}
