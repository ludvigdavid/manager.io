// R&D: a head of department, and projects that cost money every month and give something uncertain at the end. What was learned stays when the department closes.
// s.rd is the person, by the same rules as FP&A. s.lab: { run, done, gains, tries, team, auto, budget }. plan.lab: projects that start when the month closes, plan.rdteam: researchers next month.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as M from './rivals.js';
import * as Rs from './research.js';
import * as Pay from './pay.js';
import * as P from './people.js';
import * as Ld from './lands.js';
import * as Adv from './advice.js';
import * as Dm from './demand.js';
import * as Life from './model.js';
import * as Th from './thesis.js';

const r = Math.round, sum = (l, f) => l.reduce((a, x) => a + f(x), 0), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), kr = n => E.fmt(n) + '\u00a0kr', X = () => C.rd, year = s => { const l = s.history.slice(-12); return l.length ? sum(l, h => h.pl.revenue) / l.length * 12 : 0; };
const own = s => s.lab ||= { run: [], done: [], gains: [], tries: {}, team: 0, auto: true };
export const wage = (s, on = s.rd) => (on ? Pay.wage(s, r(X().wage * (on.h ?? P.hours(s)) * (on.c ? C.hire.interim : 1))) : 0);
export const researcher = s => Pay.wage(s, X().researcher), team = s => (s.rd ? s.lab?.team || 0 : 0), crew = s => team(s) * researcher(s);
/** How many projects there can be at a time, now or from next month. */
export const slots = (s, next = false) => (next ? s.plan.rd : s.rd) ? 1 + (next ? s.plan.rdteam ?? team(s) : team(s)) : 0;
export const running = s => s.lab?.run || [], planned = s => s.plan.lab || [], results = s => s.lab?.done || [];
/** What the projects that run take this month. */
export const fees = s => sum(running(s).filter(x => x.end > s.month), x => x.fee);
/** What is still to be paid for the projects decided on and under way. */
export const booked = s => sum(running(s).filter(x => x.end > s.month), x => x.fee * (x.end - s.month)) + sum(planned(s), k => cost(s, k));
/** Everything a month: the head, the researchers, the projects and following the competitors. */
export const monthly = s => wage(s) + crew(s) + fees(s) + Rs.budget(s);
export const budget = s => s.lab?.budget ?? X().budgets.find((b, i, l) => b >= Math.max(25000, year(s) / 12 * 0.015) || i === l.length - 1);

/* ---------- Projects ---------- */
export const parse = key => { const [kind, land] = key.split('_'); return { kind, land, c: X().kinds[kind] }; };
export const name = key => { const { c, land } = parse(key); return c.name.replace('{land}', land ? Mk.info(land).in : ''); };
const size = s => { const [a, per, top] = X().size; return clamp(a + year(s) / per, a, top); };
export const cost = (s, key) => { const { c } = parse(key); return r(Pay.cost(s, c.cost * (c.hit ? size(s) : 1)) / (c.n * 1000)) * c.n * 1000; };
export const chance = (s, kind) => Math.min(0.9, X().hit + X().learn * (s.lab?.tries?.[kind] || 0));
/** Why it can't be started, or null. */
export function stop(s, key) {
  const { kind, land } = parse(key); if (running(s).some(x => x.key === key)) return 'Running already';
  if (kind === 'theory' && s.history.length < 6) return 'Needs six closed months to have something to go by';
  if (kind === 'making' && E.buys(s)) return 'Only with your own production';
  if (['home', 'rivals'].includes(kind) && !s.history.at(-1)?.market) return 'Needs a closed month';
  if (kind === 'deep' && Mk.past(s, land).length < 3) return 'Needs three months in the country';
  const last = results(s).filter(x => x.key === key).at(-1); if (last && s.month - last.m < (kind === 'theory' ? 3 : 6) && last.ok !== false) return `Done in ${E.dated(last.m)}. Nothing new to find yet`;
  return null;
}
/** Everything that can be worked on, in the order of the groups. */
export const list = s => X().groups.map(([g, title]) => ({ id: g, title, items: Object.entries(X().kinds).filter(([, c]) => c.group === g).flatMap(([k]) => (k === 'land' ? C.markets.filter(x => !Mk.get(s, x.id)).map(x => `land_${x.id}`) : k === 'deep' ? Mk.open(s).map(x => `deep_${x.id}`) : [k])) })).filter(g => g.items.length);
export const room = s => slots(s, true) - running(s).length - planned(s).length;
export function pick(s, key) { const l = (s.plan.lab ||= []); if (l.includes(key)) l.splice(l.indexOf(key), 1); else if (room(s) > 0 && !stop(s, key)) l.push(key); if (!l.length) delete s.plan.lab; }
export function clean(s) {
  const p = s.plan; if (p.place === 'home') p.rd = false; if (!p.rd) { delete p.lab; delete p.rdteam; } if (p.rdteam !== undefined) p.rdteam = clamp(r(p.rdteam), 0, X().most);
  if (p.lab) { p.lab = p.lab.filter(k => X().kinds[parse(k).kind] && !stop(s, k)).slice(0, Math.max(0, slots(s, true))); if (!p.lab.length) delete p.lab; }
}

/* ---------- What the improvements give ---------- */
/** What is left of an improvement, as a share or in points. Others copy it with time. */
export const effect = (s, k) => (s.lab?.gains?.length ? sum(s.lab.gains.filter(x => x.k === k), x => x.v * Math.pow(0.5, (s.month - x.m) / X().half)) : 0);
/** For the launch of a new model: uses up what was found. */
export function launch(s) { const l = s.lab?.gains || [], g = l.find(x => x.k === 'model' && s.month - x.m < X().fresh); if (!g) return null; s.lab.gains = l.filter(x => x !== g); return g.v; }
/** A country that has been studied within two years. */
export const studied = (s, id) => results(s).filter(x => x.key === `land_${id}` && s.month - x.m < X().fresh).at(-1) || null;

/** What a country could give when people know you about as well as they usually do after a couple of years. For the study only, which never shows more than a range. */
export function sight(s, id) {
  const x = Mk.info(id), mk = { ...Mk.enter(s, id), wait: 0, aware: 40, brand: clamp(30 + s.brand * 0.3, 30, 60), agent: true, shops: 14 * x.size }, [lo, hi, step] = Mk.priceRange(s, id), goods = E.materialCost(s) + E.labour(s), base = mk.price; mk.ads = r(40000 * x.size * x.adCost);
  return [0.8, 0.9, 1, 1.1, 1.2].map(k => { const price = clamp(r(base * k / step) * step, lo, hi), m = { ...mk, price }, d = E.demand(Mk.view(s, m), true), at = Mk.inKr(s, mk, price), shop = at * C.wholesaleShare, n = d.online * 0.6 + d.wholesale * 0.6, rev = (d.online * at + d.wholesale * shop) * 0.6; // the others there take their part
    return { price, n, left: rev - n * (goods + x.freight) - rev * x.duty - d.online * 0.6 * x.returns * x.back - d.wholesale * 0.6 * shop * x.agent - mk.ads - Mk.office(s, id) - Ld.wage(s, id, Ld.pick(s, id)) }; }).sort((a, b) => b.left - a.left)[0];
}
const WORDS = { price: ['your price', 'The price'], shoe: ['the kind of shoe', 'The shoe itself'], name: ['your name', 'The name'], known: ['that they know you', 'How many know the brand'], shops: ['that you are in the shops near them', 'How many shops sell it'], service: ['delivery and service', 'Delivery and service'], new: ['that the model is new', 'How new the model is'] }, DO = { price: 'price', shoe: 'quality', name: 'channels', known: 'channels', shops: 'reps', service: 'delivery', new: 'model' };
/** What speaks for and against you, weighed over every competitor by how many they take. */
export function reasons(s) { const v = s.rivals.list.filter(x => !x.closed), t = {}; for (const x of v) { const w = Math.max(1, x.hist.at(-1)?.sold || 1); for (const y of M.reasons(s, x)) t[y.id] = (t[y.id] || 0) - y.n * w; } const all = sum(v, x => Math.max(1, x.hist.at(-1)?.sold || 1)) || 1; return Object.entries(t).map(([id, n]) => ({ id, n: n / all })).sort((a, b) => b.n - a.n); }
const round = (n, to) => r(n / to) * to, span = (s, key, n, half, least) => { const a = Rs.about(s, key, n, half, least); return [a.lo, a.hi]; };

function finish(s, x, rnd) {
  const { kind, land, c } = parse(x.key), out = { key: x.key, kind, m: s.month, paid: x.fee * c.n };
  if (kind === 'land') { const g = sight(s, land), i = Mk.info(land), cur = span(s, 'sight' + land, g.left, 0.35, 60000 * i.size); return { ...out, ok: cur[0] > 0 ? true : cur[1] < 0 ? false : null, left: cur, pairs: span(s, 'pairs' + land, g.n, 0.25, 20), price: span(s, 'cost' + land, g.price, 0.05, i.step), land }; }
  if (kind === 'home' || kind === 'deep') { const t = kind === 'home' ? s : Mk.view(s, Mk.get(s, land)), l = reasons(t); if (kind === 'home') { const k = Dm.KINDS.at(-1); if (!Dm.done(s, k)) (s.demand ||= []).push(Dm.make(s, k)), (s.demand = s.demand.slice(-6)); } return { ...out, land: land || null, good: l.filter(y => y.n > 0.02).slice(0, 3).map(y => y.id), bad: l.filter(y => y.n < -0.02).reverse().slice(0, 3).map(y => y.id) }; }
  if (kind === 'rivals') { const know = s.know ||= {}, l = Rs.followed(s).filter(v => v.hist.length); for (const v of l) { const k = know[v.id] ||= {}, h = v.hist.slice(-3); k.p = clamp((k.p || 0) + 55, 0, 100); k.asked = { m: s.month, brand: v.brand, sat: v.sat }; k.torn = { m: s.month, unit: r(M.pairCost(v)), quality: v.quality }; k.told = { m: s.month, sold: r(sum(h, y => y.sold) / h.length), rev: r(sum(h, y => y.rev) / h.length) }; } return { ...out, n: l.length, ids: l.map(v => v.id) }; }
  if (kind === 'theory') return { ...out, ...Th.report(s) };
  const ok = rnd(s) < chance(s, kind), again = s.lab.gains.filter(g => g.k === kind).length, v = (c.gain[0] + rnd(s) * (c.gain[1] - c.gain[0])) * Math.pow(0.7, again); s.lab.tries[kind] = ok ? 0 : (s.lab.tries[kind] || 0) + 1;
  if (ok) s.lab.gains = [...s.lab.gains, { k: kind, v: r(v * 1000) / 1000, m: s.month }].slice(-12); return { ...out, ok, v: ok ? r(v * 1000) / 1000 : 0 };
}
/** Starts what has been decided. Before the money of the month is paid. */
export function begin(s) { const notes = []; if (s.plan.lab && s.rd) { const l = own(s); for (const key of s.plan.lab) { const { c } = parse(key); if (l.run.length >= slots(s)) break; l.run.push({ key, m: s.month, end: s.month + c.n, fee: r(cost(s, key) / c.n) }); notes.push(`R&D started on \u201c${name(key)}\u201d`); } s.plan.lab = s.plan.lab.filter(k => !l.run.some(x => x.key === k)); if (!s.plan.lab.length) delete s.plan.lab; } return notes; }
/** The month's end: what is finished, and what the head starts next. Runs after s.month has gone up and people have come and gone. */
export function month(s, rnd) {
  const notes = [], l = s.lab; if (!s.rd) { if (l?.run.length) { notes.push(`R&D has closed. ${l.run.length > 1 ? `${l.run.length} projects were` : 'One project was'} never finished`); l.run = []; } if (l) l.team = 0; return notes; }
  const o = own(s); o.team = s.plan.rdteam ?? o.team; delete s.plan.rdteam;
  for (const x of o.run.filter(y => y.end <= s.month)) { const y = finish(s, x, rnd); o.done = [...o.done, y].slice(-40); notes.push(`R&D finished \u201c${name(x.key)}\u201d`); } o.run = o.run.filter(y => y.end > s.month).slice(0, slots(s));
  return notes;
}
/** What the head would work on next, the best first, with the reason in a few words. */
export function ideas(s) {
  const all = list(s).flatMap(g => g.items).filter(k => !stop(s, k) && !planned(s).includes(k)), last = k => results(s).filter(x => x.key === k).at(-1)?.m ?? -99, u = Adv.normal(s), out = [], add = (key, w, why) => { if (all.includes(key)) out.push({ key, w, why }); };
  const pairs = s.history.length > 2 ? sum(s.history.slice(-3), h => h.sold) / 3 : 0, goods = pairs * E.materialCost(s), pay = k => { const c = X().kinds[k], mid = (c.gain[0] + c.gain[1]) / 2 * Math.pow(0.7, s.lab?.gains?.filter(g => g.k === k).length || 0), worth = { material: goods * mid, making: pairs * E.labour(s) * mid, comfort: u ? pairs * Math.max(0, u.left) * mid * 0.007 : 0, model: u ? pairs * Math.max(0, u.left) * mid * 0.35 : 0 }[k]; return worth * (k === 'model' ? 12 : 30) * chance(s, k) / cost(s, k); };
  for (const [k, why] of [['material', 'We buy so many pairs that a little off each one is a lot'], ['making', 'The same people could make more'], ['comfort', 'Happier customers come back'], ['model', 'A better chance that the next model catches on']]) { const w = pay(k); if (w > 1.3 && (k !== 'model' || Life.ripe(s) && !s.lab?.gains?.some(g => g.k === 'model'))) add(k, Math.min(3, w), why); }
  if (s.month - last('theory') >= 12) add('theory', 1.6, 'A cheap way to see what matters most now');
  if (s.month - last('home') >= 24) add('home', 1.5, 'We should know why people choose somebody else');
  for (const mk of Mk.open(s)) if (s.month - last(`deep_${mk.id}`) >= 30) add(`deep_${mk.id}`, 1.2, 'We know less about customers there than at home');
  if (Rs.followed(s).length && sum(Rs.followed(s), v => Rs.level(s, v.id)) / Rs.followed(s).length < 2.5 && s.month - last('rivals') >= 18) add('rivals', 1.7, 'We know too little about the others');
  const part = s.history.slice(-3), you = part.length ? sum(part, h => h.market?.you || 0) / part.length : 0; if (you > 25 && year(s) > 2e7 && s.place !== 'home') { const x = C.markets.filter(y => !Mk.get(s, y.id) && s.month - last(`land_${y.id}`) >= 48).sort((a, b) => b.size * b.taste[s.plan.quality] - a.size * a.taste[s.plan.quality])[0], any = Math.max(...C.markets.map(y => last(`land_${y.id}`))); if (x && s.month - any >= 9) add(`land_${x.id}`, 1.8, 'It gets harder to grow at home'); }
  return out.sort((a, b) => b.w - a.w);
}
/** With the choice left to the head, free places are filled as far as the budget and the account go. */
export function choose(s) {
  const o = s.lab; if (!s.rd || !s.plan.rd || !(o ? o.auto : own(s).auto)) return; let left = budget(s) - fees(s) - sum(planned(s), k => cost(s, k) / parse(k).c.n), spare = Adv.afford(s) - Adv.booked(s);
  for (const x of ideas(s)) { if (room(s) < 1) break; const n = cost(s, x.key), c = parse(x.key).c; if (n / c.n > left || n > spare * 0.4) continue; (s.plan.lab ||= []).push(x.key); left -= n / c.n; spare -= n; }
}

/* ---------- What a result says ---------- */
const pc = v => `${(v * 100).toFixed(1)}%`, cap = t => t[0].toUpperCase() + t.slice(1);
/** In words: a title, one or two sentences and its figures. go: where it can be used. */
export function tell(s, x) {
  const { c, land } = parse(x.key), at = land && Mk.info(land), list_ = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`), both = ([a, b], f = E.fmt) => `${f(a)} to ${f(b)}`;
  if (x.kind === 'land') return { title: x.ok === true ? `${cap(at.in)} looks worth trying` : x.ok === false ? `I would stay out of ${at.in}` : `${cap(at.in)} could go either way`, text: `When people know us there, about ${both(x.pairs)} pairs a month could be sold. ${x.ok === false ? 'That doesn\u2019t carry the costs there.' : 'The first year costs more than it gives. If we start within two years, we are better prepared.'}`, rows: [['Pairs a month', both(x.pairs)], ['A price that fits', both(x.price, v => E.fmt(v)) + ` ${at.cur}`], ['Left a month', both(x.left, v => E.fmt(v).replace('-', '\u2212')) + '\u00a0kr', 'After all costs there']], links: [[`About ${at.in}`, 'country', land]] };
  if ((x.kind === 'home' || x.kind === 'deep') && !x.good.length && !x.bad.length) return { title: 'We are much like the others', text: 'Customers see no clear difference between us and those who are left to choose from. A better name or a new model would give them a reason.', rows: [], links: [['What they would pay', 'demand', '']] };
  if (x.kind === 'home' || x.kind === 'deep') return { title: x.bad.length ? `${WORDS[x.bad[0]][1]} is what holds us back${at ? ` in ${at.in}` : ''}` : `Nothing stands out against us${at ? ` in ${at.in}` : ''}`, text: `${x.good.length ? `People choose us for ${list_(x.good.map(k => WORDS[k][0]))}.` : 'There is nothing that people clearly choose us for.'}${x.bad.length ? ` They choose somebody else for ${list_(x.bad.map(k => WORDS[k][0].replace('your ', 'the ').replace('you ', 'the others ').replace('you are', 'they are').replace('know the others ', 'know them')))}.` : ''}`, rows: [], links: at ? [[`Price and ads in ${at.in}`, 'country', land]] : [...new Set(x.bad.map(k => DO[k]))].map(k => ['', 'edit', k]).concat([['What they would pay', 'demand', '']]) };
  if (x.kind === 'rivals') return { title: x.n === 1 ? 'We know our competitor well now' : `We know ${x.n} competitors well now`, text: 'What they pay for a pair, how customers see them and what they sell. It grows old, and the other managers use it from today.', rows: [], links: [['Competitors', 'watch', '']] };
  if (x.kind === 'theory') return { title: x.title, text: x.end, rows: [], links: [] };
  const won = { material: `Every pair costs ${pc(x.v)} less to get`, making: `Everyone makes ${pc(x.v)} more pairs`, comfort: `About ${r(x.v)} points more in satisfaction and reputation`, model: 'The next model has a better chance to catch on' }[x.kind];
  return x.ok ? { title: `${c.name}: it worked`, text: `${won}${x.kind === 'model' ? ', if it comes within two years' : '. Others catch up with time, and after three years about half of it is left'}.`, rows: x.kind === 'model' ? [] : [['Left of it today', x.kind === 'comfort' ? `${(x.v * Math.pow(0.5, (s.month - x.m) / X().half)).toFixed(1)} points` : pc(x.v * Math.pow(0.5, (s.month - x.m) / X().half))]], links: [] } : { title: `${c.name}: it didn\u2019t work`, text: 'Nothing we tried was good enough to use. We learned something, so the next attempt has a better chance.', rows: [], links: [] };
}
/** The email about what was finished this month, or null. */
export function letter(s) { const l = s.rd ? results(s).filter(x => x.m === s.month) : []; if (!l.length) return null; const t = l.map(x => tell(s, x)); return { title: t[0].title, text: l.length > 1 ? t.map((x, i) => (i ? `${x.title}. ${x.text}` : x.text)) : [t[0].text], links: l.map(x => [l.length > 1 ? name(x.key) : 'See the result', 'found', `${x.key}-${x.m}`]) }; }
export const find = (s, id) => { const [key, m] = id.split('-'); return results(s).find(x => x.key === key && x.m === +m); };
