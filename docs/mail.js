// The inbox. Everything that somebody has to say to the owner comes as an email: offers, the bank, news and the managers. Nothing opens by itself.
// A month's mail is written once, when the month begins, and kept as it was. Plain text only, app.js shows it. Pure functions, except collect(), read() and answer(), which change s.mail.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as P from './people.js';
import * as Voice from './voices.js';
import * as I from './insights.js';
import * as Coach from './coach.js';
import * as An from './analyst.js';
import * as Mn from './mna.js';

const KEEP = 40, KEPT = 80, SAID = 3, kr = n => E.fmt(n) + '\u00a0kr';
const FROM = {
  bank: { n: 'Your bank', i: 'bank' }, estate: { n: 'A bankruptcy administrator', i: 'doc' }, trade: { n: 'The Shoe Trade', i: 'store' }, business: { n: 'Business Daily', i: 'globe' }, advisor: { n: 'Your advisor', i: 'info' }, supplier: { n: 'Your supplier', i: 'truck' },
  bulk: { n: 'A department store', i: 'store' }, fair: { n: 'The spring trade fair', i: 'flag' }, machine: { n: 'A closing factory', i: 'factory' }, prepay: { n: 'Your supplier', i: 'truck' }, surplus: { n: 'Your supplier', i: 'truck' }, factoring: { n: 'A finance company', i: 'coins' },
};
const boss = (s, id) => { const x = E.role(s, id), p = P.get(s, id)?.name; return { n: p || x.name, as: x.name, i: x.icon }; };
/** The inbox, and the archive. An archived mail has a = 1. */
export const list = s => (s.mail || []).filter(x => !x.a && !x.c), archive = s => (s.mail || []).filter(x => x.a && !x.c);
export const unread = s => list(s).filter(x => !x.r).length;
export const find = (s, id) => (s.mail || []).find(x => x.id === id);
/** With a CEO the month's mail goes to them (c = 1), and the owner gets one that sums it up. These are the ones it is about. */
export const about = (s, x) => (x.parts || []).map(id => find(s, id)).filter(Boolean);
/** The offer in this month's mail can still be answered. */
export const open = (s, x) => x?.k === 'offer' && x.m === s.month && !!s.offer && !s.over;

/** What is written at the start of this month, the least important first, so that the most important ends up on top. extra comes from app.js, which knows how some things are put in words. */
function written(s, extra) {
  const out = [], h = s.history[s.history.length - 1], add = (id, f, title, b, l = [], more = {}) => out.push({ id: `${s.month}-${id}`, m: s.month, f, s: title, b: [].concat(b), l, ...more }), name = m => E.monthName(m);
  if (!h) {
    if (E.buys(s)) { const x = E.supplier(s); add('hello', { ...FROM.supplier, as: x.name }, 'Welcome as a customer', [`A pair of ${E.quality(s).name.toLowerCase()} quality costs you ${kr(E.materialCost(s))}, with freight and customs included.`, x.credit ? 'You get an invoice with each order, and pay it a month later.' : 'You pay when you order.'], [['Order shoes', 'edit', 'make']]); }
    add('account', FROM.bank, 'Your business account is open', [`There is ${kr(s.b.cash)} in it${s.b.loan ? `, and a loan of ${kr(s.b.loan)}` : ''}.`, `The account can go ${kr(E.overdraft(s))} below zero. If it is past that when a month closes, you get one month to put it right. The second time the company is over.`], [['See the account', 'account', '']]);
  } else {
    if (Coach.help(s) === 'learn') { const l = I.findings(s, 1).slice(0, 3); if (l.length) add('learn', FROM.advisor, `What the numbers say about ${name(h.m)}`, l.map(x => `${x.title}. ${x.text}`), l.map(x => [x.title, 'finding', x.id, '1'])); }
    const team = C.managers.filter(x => E.has(s, x.id)); if (team.length) { const who = team.find(x => x.id === 'ceo') || team[0]; add('meet', boss(s, who.id), `Shall we go through ${name(h.m)}?`, team.length > 1 && who.id !== 'ceo' ? 'We can meet when it suits you. Everyone has something to say about their own area.' : 'I can meet when it suits you.', [['Hold the meeting', 'meeting', '1']]); }
    for (const v of Voice.news(s).filter(v => !['meeting'].includes(v.link[0])).slice(0, SAID).reverse()) add(`v-${v.id}`, v.who === 'advisor' ? FROM.advisor : boss(s, v.who), v.title, v.text, [['Look at it', v.link[0], v.link[1]]], { v: v.id, lv: v.level, ...(['proposal', 'auto'].includes(v.link[0]) ? { ask: 1 } : {}) });
  }
  { const x = h && An.letter(s); if (x) add('an', { n: s.analyst.name, as: C.analyst.name, i: C.analyst.icon }, x.title, x.text, [], { k: 'an', list: x.list }); }
  { const x = h && Mn.letter(s); if (x) add('mna', { n: s.mna.name, as: C.mna.name, i: C.mna.icon }, x.title, x.text, x.links); }
  for (const x of extra) add(x.id, x.from || (x.f ? FROM[x.f] || boss(s, x.f) : FROM.trade), x.s, x.b, x.l, x.ask ? { ask: 1 } : {});
  const n = s.news; if (n && !n.bank && !/owes more/.test(n.title)) add('news', n.loss ? FROM.estate : n.eco ? FROM.business : FROM.trade, n.title, n.text);
  const o = E.offerInfo(s); if (o) add('offer', FROM[s.offer.id], o.title, o.body, [], { k: 'offer', ask: 1 });
  const left = C.bank.under - (s.under || 0); if (s.under && !s.over && (s.under === 1 || left <= 3)) add('under', FROM.bank, 'You owe more than you own', [`The equity in your company is ${kr(E.equity(s))}.`, left > 1 ? `If it stays below zero, we have to stop the company in ${left} months.` : `If it is still below zero when ${name(s.month)} closes, we have to stop the company.`], [['Look at the balance sheet', 'toreports', '']]);
  if (n?.bank) add('bank', FROM.bank, n.title, n.text, [['Bank loan', 'edit', 'loan'], ['Marketing', 'edit', 'channels'], ['Pairs', 'edit', 'make']]);
  return out;
}
/** One mail from the CEO about all the others: first what needs an answer, then what matters most, and the rest a tap away. l: the most important first. A last warning from the bank still comes on its own. */
function summed(s, l) {
  const own = l.filter(x => /-bank$/.test(x.id)), an = l.find(x => x.k === 'an'), rest = l.filter(x => !own.includes(x) && x !== an && !/-meet$/.test(x.id)), ask = rest.filter(x => x.ask), know = rest.filter(x => !x.ask && !/-learn$/.test(x.id)).slice(0, SAID), n = ask.length, m = E.monthName(s.month);
  for (const x of rest) x.c = 1; if (an) an.c = 1;
  const sum = { id: `${s.month}-sum`, m: s.month, f: boss(s, 'ceo'), k: 'sum', s: n ? `${n > 1 ? `${n} things need` : 'One thing needs'} your answer` : `${m} in short`, b: [[...ask, ...know][0]?.s || an?.s || 'Nothing has come in that you need to know about.'], l: [['Hold the meeting', 'meeting', '1']], ask: n, know: know.length, ...(an ? { an: an.id } : {}) };
  sum.parts = [...ask, ...know, ...rest.filter(x => !ask.includes(x) && !know.includes(x))].map(x => x.id); return [...own, sum, ...rest, ...(an ? [an] : [])];
}
/** Once a month. Returns whether anything came. What came earlier counts as read by then, and stays where it is. */
export function collect(s, extra = () => []) {
  s.mail = (s.mail || []).filter(x => x.f.n !== 'Your bookkeeper'); // wrote until 0.65
  if (s.mailed === s.month || s.over) return false; for (const x of s.mail) x.r = 1; let l = written(s, extra().filter(Boolean)).reverse(); if (E.has(s, 'ceo') && s.history.length) l = summed(s, l);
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
