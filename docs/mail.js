// The inbox. Everything that somebody has to say to the owner comes as an email: offers, the bank, news and the managers. Nothing opens by itself.
// A month's mail is written once, when the month begins, and kept as it was. Plain text only, app.js shows it. Pure functions, except collect(), read() and answer(), which change s.mail.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as P from './people.js';
import * as Bye from './farewell.js';
import * as Voice from './voices.js';
import * as I from './insights.js';
import * as Coach from './coach.js';
import * as An from './analyst.js';
import * as Mn from './mna.js';
import * as Lab from './lab.js';
import * as Run from './running.js';
import * as Ld from './lands.js';
import * as Mk from './markets.js';

const KEEP = 40, KEPT = 80, SAID = 3, kr = n => E.fmt(n) + '\u00a0kr';
const FROM = {
  bank: { n: 'Your bank', i: 'bank' }, estate: { n: 'A bankruptcy administrator', i: 'doc' }, trade: { n: 'The Shoe Trade', i: 'store' }, business: { n: 'Business Daily', i: 'globe' }, advisor: { n: 'Your advisor', i: 'info' }, supplier: { n: 'Your supplier', i: 'truck' },
  bulk: { n: 'A department store', i: 'store' }, fair: { n: 'The spring trade fair', i: 'flag' }, machine: { n: 'A closing factory', i: 'factory' }, prepay: { n: 'Your supplier', i: 'truck' }, surplus: { n: 'Your supplier', i: 'truck' }, factoring: { n: 'A finance company', i: 'coins' },
};
const boss = (s, id) => { const x = E.role(s, id), p = P.get(s, id)?.name; return { n: p || x.name, as: x.name, i: x.icon }; };
/** The inbox, and the archive. An archived mail has a = 1. */
export const list = s => (s.mail || []).filter(x => !x.a && !x.c), archive = s => (s.mail || []).filter(x => x.a && !x.c);
/** The employed manager who wrote it, if they are still here. 'all' for the analysts, who only take part in the meeting with everybody. */
export function sender(s, x) {
  const m = s.history.length && !s.over && C.managers.find(m => E.has(s, m.id) && (f => f.as === x.f.as && f.n === x.f.n)(boss(s, m.id)));
  return m ? m.id : s.history.length && !s.over && ['analyst', 'mna', 'rd'].some(k => s[k] && s[k].name === x.f.n) ? 'all' : null;
}
export const unread = s => list(s).filter(x => !x.r).length;
export const find = (s, id) => (s.mail || []).find(x => x.id === id);
/** With a CEO the month's mail goes to them (c = 1), and the owner gets one that sums it up. These are the ones it is about. */
export const about = (s, x) => (x.parts || []).map(id => find(s, id)).filter(Boolean);
/** The offer in this month's mail can still be answered. */
export const open = (s, x) => x?.k === 'offer' && x.m === s.month && !!s.offer && !s.over;

const usual = s => { const l = s.history.slice(-6); return Math.max(20000, l.reduce((a, h) => a + h.pl.pretax, 0) / Math.max(1, l.length)); }; // the profit of an ordinary month
/** What is written at the start of this month, the least important first, so that the most important ends up on top. extra comes from app.js, which knows how some things are put in words. */
function written(s, extra) {
  const out = [], h = s.history[s.history.length - 1], add = (id, f, title, b, l = [], more = {}) => out.push({ id: `${s.month}-${id}`, m: s.month, f, s: title, b: [].concat(b), l, ...more }), name = m => E.monthName(m);
  if (!h) {
    if (E.buys(s)) { const x = E.supplier(s); add('hello', { ...FROM.supplier, as: x.name }, 'Welcome as a customer', [`A pair of ${E.quality(s).name.toLowerCase()} quality costs you ${kr(E.materialCost(s))}, with freight and customs included.`, x.credit ? 'You get an invoice with each order, and pay it a month later.' : 'You pay when you order.'], [['Order shoes', 'edit', 'make']]); }
    add('account', FROM.bank, 'Your business account is open', [`There is ${kr(s.b.cash)} in it${s.b.loan ? `, and a loan of ${kr(s.b.loan)}` : ''}.`, `The account can go ${kr(E.overdraft(s))} below zero. If it is past that when a month closes, you get one month to put it right. The second time the company is over.`], [['See the account', 'account', '']]);
  } else {
    if (Coach.help(s) === 'learn') { const l = I.findings(s, 1).slice(0, 3), sig = l.map(x => x.id).join(); if (l.length && (s.learned?.sig !== sig || s.month - s.learned.m >= 6)) { s.learned = { sig, m: s.month }; add('learn', FROM.advisor, `What the numbers say about ${name(h.m)}`, l.map(x => `${x.title}. ${x.text}`), l.map(x => [x.title, 'finding', x.id, '1'])); } }
    for (const v of Voice.news(s).filter(v => !['meeting'].includes(v.link[0])).slice(0, SAID).reverse()) add(`v-${v.id}`, v.who === 'advisor' ? FROM.advisor : boss(s, v.who), v.title, v.text, [['Look at it', v.link[0], v.link[1]]], { v: v.id, lv: v.level, ...(/^cfo-(over|due)|-retire-|-rest-\d/.test(v.id) ? { crit: 1 } : {}), ...(['proposal', 'auto'].includes(v.link[0]) || /-retire-|-rest-\d/.test(v.id) ? { ask: 1 } : {}) });
  }
  // A job that is empty is said at once, with somebody to say yes to. Who went, when and why
  for (const g of h ? s.gone || [] : []) if (g.m === s.month && ['pay', 'ceo'].includes(g.why) && !E.has(s, g.id) && !s.plan.managers[g.id]) { const who = ['ceo', 'cfo', 'sales', 'production', 'marketing'].find(id => E.has(s, id)), a = E.role(s, g.id).name, job = /^C/.test(a) ? a : a.toLowerCase(), t = P.farewell(g);
    add(`gone-${g.id}`, who ? boss(s, who) : { n: g.n, as: a, i: E.role(s, g.id).icon }, g.why === 'ceo' ? `We let ${g.n} go` : t, [`${g.n} was your ${job}${g.from > 0 ? ` from ${E.dated(g.from)} to ${E.dated(g.m - 1)}` : ` until ${E.dated(g.m - 1)}`}.${g.why === 'ceo' ? ' We lose money, and the wage gave too little back.' : ''}`, g.why === 'ceo' ? 'The job can stay empty until we can afford it.' : 'Nobody has taken over, so the job is empty until you choose somebody.'], [[`Choose a new ${job}`, 'boss', g.id]], { v: `${who || g.id}-hire-${g.id}-${g.m}`, lv: 0.9, crit: 1, ...(g.why === 'ceo' ? {} : { ask: 1 }) }); }
  // Whoever retires writes a last email, in their own voice. When nobody takes over, it is also where to choose somebody
  for (const g of h ? s.gone || [] : []) if (g.m === s.month && g.why === 'retired') { const far = Ld.of(g.id), x = Bye.letter(s, g), y = far ? { name: Ld.title(far), icon: 'globe' } : C.managers.find(m => m.id === g.id) ? E.role(s, g.id) : C[g.id], open_ = far ? Ld.empty(s).some(m => m.id === far) : !g.next && !E.has(s, g.id) && !s.plan.managers[g.id], a = far ? 'country manager' : /^(C|FP|M&)/.test(y.name) ? y.name : y.name.toLowerCase();
    add(`bye-${g.id}`, { n: g.n, as: y.name, i: y.icon }, x.s, open_ ? [...x.b.slice(0, -1), 'Nobody has my job yet, so please choose somebody.', x.b.at(-1)] : x.b, open_ ? [[`Choose a new ${a}`, far ? 'land' : 'boss', far || g.id]] : [], { k: 'bye', nums: x.list, ...(open_ ? { v: `bye-hire-${g.id}-${g.m}`, lv: 0.9, crit: 1, ask: 1 } : { log: 1 }) }); }
  // A country without anybody in charge. Said once, and again when it has begun to cost orders
  { const l = h ? Ld.empty(s).filter(mk => !s.gone?.some(g => g.m === s.month && g.why === 'retired' && g.id === Ld.key(mk.id))) : [], was = s.heard.land?.m; if (l.length && !Run.on(s) && (was === undefined || s.month - was >= 6 || l.some(mk => mk.by === s.month))) { s.heard.land = { level: 1, m: s.month }; const who = ['ceo', 'sales', 'cfo', 'marketing', 'production'].find(id => E.has(s, id)), n = l.map(mk => Mk.info(mk.id).name), all = n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0], late = l.some(mk => (mk.by ?? s.month) <= s.month);
    add('land', who ? boss(s, who) : FROM.advisor, `${all} ${n.length > 1 ? 'need' : 'needs'} a country manager`, [`Nobody is in charge there. Whoever it is sets the price and the ads and looks for shops, and follows the rules you set for all countries.`, late ? 'Orders are already being lost, and there will be fewer every month.' : `It goes on as before until ${name(l.reduce((a, mk) => Math.min(a, mk.by), 1e9))}. After that we begin to lose orders.`], [['Other countries', 'markets', '']], { k: 'land', lv: 0.9, crit: 1, ask: 1, lands: l.map(mk => mk.id) }); } }
  { const x = h && An.letter(s); if (x) add('an', { n: s.analyst.name, as: C.analyst.name, i: C.analyst.icon }, x.title, x.text, [], { k: 'an', list: x.list, ...(x.quiet ? { log: 1 } : {}) }); }
  { const x = h && Mn.letter(s); if (x) add('mna', { n: s.mna.name, as: C.mna.name, i: C.mna.icon }, x.title, x.text, x.links); }
  { const x = h && Lab.letter(s); if (x) add('rd', { n: s.rd.name, as: C.rd.name, i: C.rd.icon }, x.title, x.text, x.links); }
  for (const x of extra) add(x.id, x.from || (x.f ? FROM[x.f] || boss(s, x.f) : FROM.trade), x.s, x.b, x.l, { ...(x.ask ? { ask: 1 } : {}), ...(x.log ? { log: 1 } : {}), ...(x.crit ? { crit: 1 } : {}) });
  // Several decisions over the limit come in one email. With a CEO everything does
  { const l = out.filter(x => /-ask-/.test(x.v || '')); if (l.length > 1 && !E.has(s, 'ceo')) { for (const x of l) { x.c = 1; out.splice(out.indexOf(x), 1); } add('limits', l.at(-1).f, `${l.length} decisions need your yes`, 'They cost more than you let us decide on our own.', [], { k: 'limits', ask: 1, parts: l.map(x => x.id).reverse() }); out.at(-1).kids = l; } }
  const n = s.news; if (n && !n.bank && !/owes more/.test(n.title)) add('news', n.loss ? FROM.estate : n.eco ? FROM.business : FROM.trade, n.title, n.text, [], n.loss && n.loss - (n.cover || 0) > Math.min(E.equity(s) * 0.1, usual(s) * 0.5) ? { ...(n.loss - (n.cover || 0) > usual(s) ? { crit: 1 } : {}) } : { log: 1 }); // a shop that doesn't pay can turn a good month into a loss, and then it has to be said
  const o = E.offerInfo(s); if (o) { const t = s.took?.m === s.month && s.took; add('offer', FROM[s.offer.id], o.title, o.body, [], { k: 'offer', ...(t ? { log: 1, by: t.who } : { ask: 1 }) }); } // one that a manager has answered is only in the archive
  const left = C.bank.under - (s.under || 0); if (s.under && !s.over && (s.under === 1 || left <= 3)) add('under', FROM.bank, 'You owe more than you own', [`The equity in your company is ${kr(E.equity(s))}.`, left > 1 ? `If it stays below zero, we have to stop the company in ${left} months.` : `If it is still below zero when ${name(s.month)} closes, we have to stop the company.`], [['Look at the balance sheet', 'toreports', '']], { crit: 1 });
  if (n?.bank) add('bank', FROM.bank, n.title, n.text, [['Bank loan', 'edit', 'loan'], ['Marketing', 'edit', 'channels'], ['Pairs', 'edit', 'make']], { crit: 1 });
  { const x = h && E.has(s, 'ceo') && Run.trouble(s); if (x && s.crisis?.m !== s.month && s.month - (s.heard.trouble?.m ?? -99) >= 6) { s.heard.trouble = { level: 1, m: s.month }; add('loss', boss(s, 'ceo'), x.title, x.text, [['Hold the meeting', 'meeting', '1']], { crit: 1 }); } }
  return out;
}
/** With a CEO there is one mail about what is new, or none at all. First what needs an answer, then what matters most, and the rest a tap away. A last warning from the bank still comes on its own. l: the most important first.
    When only what is critical is wanted, the rest goes straight to the archive, and once a year there is a short summary. */
function summed(s, l) {
  const own = l.filter(x => /-bank$/.test(x.id)), calm = Run.calm(s), an = calm ? null : l.find(x => x.k === 'an'), rest = l.filter(x => !own.includes(x) && x !== an && (!calm || x.crit)), logged = l.filter(x => !own.includes(x) && x !== an && !rest.includes(x)).map(away);
  const ask = rest.filter(x => x.ask).sort((a, b) => (/-rest-\d/.test(b.v) ? 1 : 0) - (/-rest-\d/.test(a.v) ? 1 : 0)), know = rest.filter(x => !x.ask && !/-learn$/.test(x.id)).sort((a, b) => (b.crit || 0) - (a.crit || 0)).slice(0, SAID), n = ask.length, y = calm && Run.year(s, l.filter(x => x.v && !x.crit).map(x => x.s));
  const big = an && an.list.some(y => y.c) && (n || know.length || s.month % 3 === 0); // alone at most once a quarter. Every month is in Reports
  if (an && !big) logged.push(away(an));
  if (!n && !know.length && !big) return [...own, ...(y ? [{ id: `${s.month}-year`, m: s.month, f: boss(s, 'ceo'), s: y.title, b: y.text, l: [['See the reports', 'toreports', 'growth'], ['Hold the meeting', 'meeting', '12']] }] : []), ...logged];
  for (const x of rest) x.c = 1; if (big) an.c = 1;
  const sum = { id: `${s.month}-sum`, m: s.month, f: boss(s, 'ceo'), k: 'sum', s: n > 1 ? `${n} things need your answer` : ([...ask, ...know][0] || an).s, b: [n ? 'This one needs your answer.' : know.length > 1 ? `And ${know.length - 1 > 1 ? `${know.length - 1} more things` : 'one more thing'} to know.` : ([...ask, ...know][0] || an).b[0]], l: [['Hold the meeting', 'meeting', '1']], ask: n, know: know.length, ...(big ? { an: an.id } : {}), ...(s.month % 3 === 0 && Ld.quarter(s) ? { lands: Ld.quarter(s) } : {}) };
  sum.parts = [...ask, ...know, ...rest.filter(x => !ask.includes(x) && !know.includes(x))].map(x => x.id); return [...own, sum, ...rest, ...(big ? [an] : []), ...logged];
}
/** Straight to the archive, where it can be looked up: news that changes nothing for the owner, and what has already been seen to. */
const away = x => Object.assign(x, { a: 1, r: 1 });
/** Once a month. Returns whether anything came. What came earlier counts as read by then, and stays where it is. */
export function collect(s, extra = () => []) {
  s.mail = (s.mail || []).filter(x => x.f.n !== 'Your bookkeeper'); // wrote until 0.65
  if (s.mailed === s.month || s.over) return false; for (const x of s.mail) { x.r = 1; if (x.v && x.m === s.mailed && !(s.heard[x.v]?.m >= x.m)) s.heard[x.v] = { level: x.lv, m: x.m }; }
  let l = written(s, extra().filter(Boolean)).reverse().flatMap(x => { const k = x.kids || []; delete x.kids; return [x, ...k]; }); const log = l.filter(x => x.log && (s.history.length > 11 || x.by)).map(away); l = l.filter(x => !log.includes(x)); if (E.has(s, 'ceo') && s.history.length) l = summed(s, l); l.push(...log);
  // The oldest move on to the archive by themselves, and out of there when it is full
  let a = 0, n = 0; s.mail = [...l, ...(s.mail || [])].filter(x => { if (x.c) return true; if (!x.a && ++n > KEEP) x.a = 1; return !x.a || ++a <= KEPT; }); const kept = new Set(s.mail.flatMap(x => [...(x.parts || []), x.an])); s.mail = s.mail.filter(x => !x.c || kept.has(x.id)); s.mailed = s.month; return true;
}
/** Opening a mail from a manager counts as having heard them, also in their area on Home. */
export function read(s, id) { const x = find(s, id); if (!x) return; x.r = 1; if (x.v) s.heard[x.v] = { level: x.lv, m: s.month }; return x; }
export const readAll = s => { for (const x of list(s)) if (!x.r) read(s, x.id); };
/** What still waits for the owner stays when the rest is archived: an offer, the budget and a warning from the bank. */
export const waits = (s, x) => open(s, x) || about(s, x).some(y => open(s, y)) || (x.m === s.month && /-bank$/.test(x.id));
/** Moves everything else to the archive, and gives back which it was, so that it can be undone. */
export const tidy = s => list(s).filter(x => !waits(s, x)).map(x => { x.a = 1; return x.id; });
export const put = (s, ids, away) => { for (const x of s.mail || []) if (ids.includes(x.id)) if (away) x.a = 1; else delete x.a; };
/** What was heard on Home needs no reading in the inbox. */
export const heard = s => { for (const x of list(s)) if (x.v && x.m === s.month && s.heard[x.v]?.m === s.month) x.r = 1; };
/** Before the month closes: what the answer to its offer was. */
export const answer = s => { const x = (s.mail || []).find(y => open(s, y)); if (x) { x.yes = !!s.accepted; x.r = 1; } };
