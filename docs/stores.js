// Stores the company writes to and bargains with. The owner makes contact, they answer the month after or not at all, and a deal is agreed on in at most three rounds.
// A deal runs for some months at a fixed price, whatever happens to the price in the shops, and the pairs have to be delivered. Pure functions, except those that change s.stores.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as M from './rivals.js';
import * as P from './people.js';
import * as Pay from './pay.js';
import * as Y from './economy.js';

const X = C.bargain, r = Math.round, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), kr = n => E.fmt(n) + '\u00a0kr', sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
export const info = id => C.stores.find(x => x.id === id);
/** Orders that say nothing about the ordinary demand: a large single order and the pairs of the deals. */
export const single = h => (h.bulk || 0) + (h.deals || 0);
const book = s => (s.stores ||= { list: {} });
/** How much of the ordinary orders at home came from shops, delivered or not. Months before 0.69 only know what was sold. */
export const part = h => h.web === undefined ? h.sold ? Math.max(0, h.wholesale - (h.deals || 0)) / h.sold : 0 : (all => all > 0 ? Math.max(0, all - h.web) / all : 0)(h.want - single(h));
/** What was ordered at home, online and by shops with an agreement or without, and what of it that wasn't delivered. Single large orders are left out. Online is served before the shops, so older months can often be told apart as well. known: false when they can't. */
export function split(h) {
  const want = h.want - (h.bulk || 0), miss = Math.min(h.missed, want), put = (web, late, known = true) => ({ web: { want: web, missed: late }, shops: { want: Math.max(0, want - web), missed: Math.max(0, miss - late) }, known });
  if (h.web !== undefined) return put(h.web, Math.max(0, h.web - h.online)); if (!miss || h.wholesale > (h.deals || 0)) return put(h.online, 0); return h.shops >= 1 || h.deals ? put(h.online, 0, false) : put(h.online + miss, miss);
}
export const at = (s, id) => s.stores?.list[id];
export const deals = s => Object.entries(s.stores?.list || {}).filter(([, x]) => x.at === 'deal').map(([id, x]) => ({ id, ...x }));
/** Pairs there can be in a month, with those that are bought next to the own ones. */
export const room = s => (E.filler(s) ? E.fullest(s) : E.flow(s));
const busy = s => Object.values(s.stores?.list || {}).filter(x => ['deal', 'asked', 'talk'].includes(x.at)).length;
/** How many stores there is time for: the owner manages a few, a salesperson more, and a sales manager keeps order among them. */
export const slots = s => (s.place === 'home' ? X.slots.home : X.slots.owner + X.slots.rep * s.reps) + (E.has(s, 'sales') ? X.slots.lead : 0);
export const free = s => Math.max(0, slots(s) - busy(s));
const rnd = s => { const b = book(s); b.seed = ((b.seed ?? s.seed ^ 0x51f1) + 0x6D2B79F5) | 0; let t = Math.imul(b.seed ^ (b.seed >>> 15), 1 | b.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Fixed for one conversation: how much they really want it. -1 to 1. */
const mind = (s, id, m) => { let h = 2166136261; for (const c of `${s.people?.seed ?? s.seed}|${id}|${m}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };

/* ---------- Making contact ---------- */
const sells = s => { const l = s.history.slice(-3); return l.length ? sum(l, h => h.sold) / l.length : 0; };
/** What they look at. Each part is 1 when it is just enough. */
const meets = (s, x) => [['brand', E.standing(s) / x.brand], ['aware', s.awareness / x.aware], ['sold', x.sold ? sells(s) / x.sold : 9]];
/** Why they can't be contacted now, or null. */
export function stop(s, id) {
  const x = at(s, id); if (!s.history.length) return 'new'; if (x && ['deal', 'asked', 'talk'].includes(x.at)) return x.at;
  if (x && s.month - x.m < X.again[x.at]) return 'wait'; return free(s) ? null : 'full';
}
/** Writes to them, or takes it back while the month is still open. */
export function contact(s, id) { const b = book(s), x = b.list[id]; if (x?.at === 'asked' && x.m === s.month) { if (x.was) b.list[id] = x.was; else delete b.list[id]; return; } if (!stop(s, id)) b.list[id] = { at: 'asked', m: s.month, ...(x ? { was: x } : {}) }; }
const REASON = { brand: 'Our customers ask for names they know and trust, and yours isn\u2019t there yet', aware: 'Too few of our customers have heard of you', sold: 'You are too small for us. We have to know that the shelf stays full' };

/* ---------- Bargaining ---------- */
/** What they know when the talks begin, and hold on to until the end: the cheapest shoe like it, and how good the name is. */
const look = s => { const like = s.rivals.list.filter(v => !v.closed && v.quality === s.plan.quality).map(M.shelf); return { low: like.length ? Math.min(...like) : 0, stand: E.standing(s) }; };
/** The most they would pay for a pair with these terms. They compare with what a shoe like it costs elsewhere, and with what they can sell it for. */
export function most(s, id, o) {
  const x = info(id), t = at(s, id), price = s.plan.price, q = E.quality(s), level = s.pay?.prices || 1, { low: least, stand } = t?.seen || look(s), worth = q.ref * level * (0.86 + stand / 360), low = least || price;
  const sell = Math.min(price, worth * 1.05); // a shoe that is too dear in the shops stays on the shelf
  const share = x.pays + 0.09 * clamp((stand - x.brand) / 40, -0.5, 1) - 0.07 * clamp((sell - low) / sell / 0.25, 0, 1) + 0.03 * mind(s, id, t?.m ?? s.month) + X.wait * (o.wait - 1) + (o.back ? X.back : 0) + (o.only ? X.only : 0) - 0.12 * Math.max(0, o.units / x.size - 1) + (o.months > 6 ? -0.01 : 0);
  return Math.max(0, sell * share);
}
const five = n => r(n / 5) * 5, ten = n => Math.max(5, r(n / 5) * 5);
/** What they begin with: a good deal for them. */
const first = (s, id) => { const x = info(id), o = { units: ten(x.size * (0.85 + 0.15 * mind(s, id, 'n'))), wait: x.wait, back: !!x.back, only: false, months: 6 }; return { ...o, price: five(most(s, id, o) * 0.88) }; };
/** The player's offer, answered at once. Three rounds, and then they leave the table. */
export function propose(s, id, o) {
  const t = at(s, id); if (t?.at !== 'talk') return null; const top = most(s, id, o); t.round = (t.round || 0) + 1; t.mine = { ...o };
  if (o.price <= top) { agree(s, id, o); return 'yes'; }
  if (t.round >= X.rounds || o.price > top * 1.45) { t.at = 'no'; t.m = s.month; t.why = o.price > top * 1.45 ? 'The price was so far from ours that there is nothing to talk about' : 'We didn\u2019t agree, and we have found another brand for the shelf'; return 'no'; }
  // Each round they come closer to what they can really pay
  t.offer = { ...o, price: Math.min(five(top * (0.92 + 0.03 * t.round)), five(o.price - 5)) }; return 'counter';
}
/** Shakes hands. The first delivery is this month. */
export function agree(s, id, o) { book(s).list[id] = { at: 'deal', m: s.month, price: five(o.price), units: r(o.units), wait: o.wait, back: !!o.back, only: !!o.only, until: s.month + o.months, months: o.months, short: 0, sold: 0, rev: 0 }; }
export const leave = (s, id) => { const x = at(s, id); if (x?.at === 'talk') Object.assign(x, { at: 'no', m: s.month, why: 'You ended the talks' }); };
/** Notice on a deal: it goes on for two months more. */
export const give = (s, id) => { const x = at(s, id); if (x?.at !== 'deal') return; if (x.out) { x.until = x.out; delete x.out; } else if (x.until > s.month + 2) { x.out = x.until; x.until = s.month + 2; } };

/* ---------- The month ---------- */
const season = (s, m) => Y.shopSeason(m) * (m === s.month ? Y.shopLift(s, s.plan.quality) : 1);
/** The pairs that have been promised for a month, as far as is known. */
export const promised = (s, m = s.month) => sum(deals(s).filter(x => m < x.until && m >= x.m), x => x.units * season(s, m));
/** The same in an average month. */
export const steady = s => sum(deals(s), x => x.units);
/** Shops around the corner don't like that somebody else is alone with the shoe. */
export const alone = s => deals(s).filter(x => x.only).reduce((a, x) => a * (1 - clamp(info(x.id).size / 900, 0.05, 0.35)), 1);
/** What each store calls for this month. */
export const orders = (s, noise) => deals(s).filter(x => s.month < x.until).map(x => { const n = r(x.units * season(s, s.month) * (noise ? 0.94 + rnd(s) * 0.12 : 1)); return { id: x.id, want: n, back: x.back ? r(n * X.returned * (1.5 - clamp(s.fresh, 0.5, 1))) : 0 }; });
/** Books what was delivered to one store. L are the ledger's helpers. */
export function sell(s, o, got, L) {
  const x = at(s, o.id), n = info(o.id).name, back = Math.min(got, o.back), kept = got - back, rev = kept * x.price, miss = o.want - got; if (rev) { L.result('wholesale', rev); if (x.wait) { s.b.receivables += rev; s.due.push({ in: x.wait, amount: rev }); } else L.cash('fromCustomers', rev); }
  if (back) L.spend('other', 'running', r(back * X.freight), 'Freight for pairs that stores sent back'); x.sold += kept; x.rev += rev; s.awareness = clamp(s.awareness + kept / X.seen, 0, 100); const notes = [];
  if (miss > o.want * 0.1) { const fine = r(miss * x.price * X.fine); x.short++; L.spend('other', 'running', fine, 'Stores that got too few pairs'); notes.push(`${n} got ${E.fmt(got)} of ${E.fmt(o.want)} pairs. By the agreement that costs ${kr(fine)}`); } else x.short = Math.max(0, x.short - 0.5);
  return { id: o.id, want: o.want, sold: kept, rev, ...(x.wait && rev ? { owed: rev } : {}), back, miss, notes };
}
/** After the month has closed: answers, deals that end and what the sales manager has done. s.month is the new month. */
export function pass(s) {
  const b = s.stores; if (!b) return []; const notes = [], mail = (id, text, title) => { b.mail = [...(b.mail || []).filter(x => x.m === s.month), { m: s.month, id, title, text }]; };
  for (const [id, x] of Object.entries(b.list)) {
    const i = info(id), name = i.name;
    if (x.at === 'asked') {
      const l = meets(s, i), low = l.slice().sort((a, c) => a[1] - c[1])[0], likes = i.likes.includes(s.plan.quality), luck = 0.93 + rnd(s) * 0.14;
      if (likes && low[1] * luck >= 1) { b.list[id] = { at: 'talk', m: s.month, seen: look(s) }; b.list[id].offer = b.list[id].first = first(s, id); mail(id, 'We have looked at your shoes and would like to talk. Here is what we have in mind.', `${name} wants to talk`); }
      else if (low[1] * luck >= X.polite) { const why = likes ? REASON[low[0]] : `We don\u2019t sell ${E.quality(s).name.toLowerCase()} shoes`; b.list[id] = { at: 'no', m: s.month, why }; mail(id, `Thank you for writing to us. ${why}. You are welcome to try again later.`, `No from ${name}`); }
      else b.list[id] = { at: 'quiet', m: s.month };
    } else if (x.at === 'talk' && s.month - x.m >= X.patience) { b.list[id] = { at: 'no', m: s.month, why: 'They waited for your answer and gave up' }; }
    else if (x.at === 'deal') {
      if (x.short >= X.short) { b.list[id] = { at: 'no', m: s.month, why: 'You couldn\u2019t deliver what you had promised' }; s.brand = clamp(s.brand - 2, 0, 100); mail(id, 'Our customers have met empty shelves too many times. We end the agreement today, and we have told others in the trade why.', `${name} ends the agreement`); }
      else if (s.month >= x.until) {
        if (x.out || E.standing(s) < i.brand * 0.8) { b.list[id] = { at: 'no', m: s.month, why: x.out ? 'You gave notice' : 'The name has lost its shine' }; if (!x.out) mail(id, 'The agreement has ended, and we have chosen another brand for the shelf. Fewer of our customers ask for yours now.', `${name} doesn\u2019t go on`); }
        else { const o = { units: x.units, wait: x.wait, back: x.back, only: x.only, months: x.months }; b.list[id] = { at: 'talk', m: s.month, again: 1, seen: look(s) }; b.list[id].offer = b.list[id].first = { ...o, price: five(Math.min(x.price * 1.02, most(s, id, o) * 0.96)) }; mail(id, `The agreement has ended, and it went well. We would like to go on. Here is what we suggest.`, `${name} wants to go on`); }
      }
    }
  }
  if (b.by && E.has(s, 'sales') && s.managers.sales) notes.push(...work(s));
  return notes;
}
export const hand = s => { book(s).by = true; };
/** The sales manager looks after the stores: answers those who want to talk, and writes to the one that fits best. A better one gets closer to what they can pay. */
export function work(s) {
  const notes = [], skill = clamp(P.skill(s, 'sales'), 0.4, 1.5), pair = E.materialCost(s), name = 'Your sales manager';
  for (const [id, x] of Object.entries(s.stores.list)) if (x.at === 'talk') {
    const i = info(id), spare = Math.max(0, room(s) - E.expected(s, s.month)), units = ten(Math.min(x.offer.units, i.size, spare)), o = { units, wait: i.wait, back: false, only: false, months: 12 }, top = most(s, id, o) * (0.985 - 0.05 * clamp(1.3 - skill, 0, 1));
    if (units < 5 || spare < units * 0.8) { notes.push(`${name} said no to ${i.name}, because you can\u2019t deliver enough pairs`); leave(s, id); } else if (top < pair * X.least) { notes.push(`${name} said no to ${i.name}. They wouldn\u2019t pay more than ${kr(five(top))} a pair`); leave(s, id); } else { agree(s, id, { ...o, price: five(top) - 5 }); notes.push(`${name} agreed with ${i.name} on ${E.fmt(units)} pairs a month for ${kr(five(top) - 5)} each`); }
  }
  const fit = C.stores.filter(x => !stop(s, x.id) && x.likes.includes(s.plan.quality)).map(x => [x, Math.min(...meets(s, x).map(y => y[1]))]).filter(x => x[1] > 0.95 && most(s, x[0].id, { units: x[0].size, wait: x[0].wait, back: false, only: false, months: 12 }) * 0.95 > pair * X.least).sort((a, b) => b[0].size - a[0].size)[0];
  if (fit && room(s) > E.expected(s, s.month) * 1.1) { contact(s, fit[0].id); notes.push(`${name} has written to ${fit[0].name}`); } return notes;
}
/** People it would take on top of those there are, for so many more pairs. The others are paid whatever they make. */
export const takes = (s, units) => { if (E.buys(s) || E.filler(s) || !s.history.length) return 0; const free = Math.max(0, E.makes(s) - E.expected(s, s.month)); return units > free * 1.02 ? Math.ceil((units - free) / E.output(s)) : 0; };
/** What a deal leaves each month: price less goods, before the salespeople. */
export const leaves = (s, x) => r(x.units * (1 - (x.back ? X.returned * 0.6 : 0)) * (x.price - E.materialCost(s)) - takes(s, x.units) * Pay.worker(s));
