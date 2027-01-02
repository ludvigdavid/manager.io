import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Cam from './campaigns.js';
import * as Lab from './lab.js';
import * as K from './customers.js';
import * as Stock from './stock.js';
import * as Ads from './ads.js';
import * as Cap from './capital.js';
import * as Price from './pricing.js';
import * as Ceo from './ceo.js';
import * as Pn from './planning.js';
import * as Mk from './markets.js';
import * as Ld from './lands.js';
import * as De from './deals.js';
import * as Sa from './shares.js';
import * as Mn from './mna.js';
import { esc, ic, ck, seg, chart, curves, costPicture, margins, profits, demandOver, monthly, steps, fewBars, band, short, num, roll, setNum, formats } from './parts.js';
import * as R from './reports.js';
import * as B from './budget.js';
import * as S from './strategy.js';
import * as Setup from './setup.js';
import * as M from './rivals.js';
import * as I from './insights.js';
import * as Y from './economy.js';
import * as Voice from './voices.js';
import * as Meet from './meeting.js';
import * as Ord from './orders.js';
import * as Prop from './proposal.js';
import * as Pay from './pay.js';
import * as St from './staff.js';
import * as Bon from './bonus.js';
import * as P from './people.js';
import * as Cash from './cash.js';
import * as Cr from './credit.js';
import * as Gr from './growth.js';
import * as J from './judge.js';
import * as Run from './running.js';
import * as Dl from './delta.js';
import * as Adv from './advice.js';
import * as Eco from './economics.js';
import { TERMS } from './terms.js';
import * as U from './update.js';
import * as W from './watch.js';
import * as T from './theory.js';
import * as An from './annual.js';
import * as Ending from './ending.js';
import * as Pc from './prices.js';
import { prefs as Prefs } from './choice.js';
import * as Cl from './climate.js';
import * as Rv from './reveal.js';
import * as Rs from './research.js';
import * as Dm from './demand.js';
import * as G from './margin.js';
import * as Mail from './mail.js';
import * as Coach from './coach.js';
import * as Hire from './hiring.js';
import * as Guide from './guide.js';
import * as Further from './further.js';
import * as Keep from './keep.js';
import * as Sh from './stores.js';
import * as Up from './upcoming.js';
import * as Ch from './change.js';
import * as Cri from './crisis.js';
import * as Va from './vary.js';
import * as Fp from './fpa.js';
import * as Ah from './ahead.js';
import * as Fa from './analyst.js';

export const VERSION = '0.95.0';
const $ = id => document.getElementById(id), fmt = E.fmt, NB = '\u00a0';
const kr = n => fmt(n) + NB + 'kr', signed = n => (n > 0 ? '+' : '') + fmt(n);

const unit = f => v => `${f(v)}<small>kr</small>`;
formats({ n: fmt, kr, signed, pct: v => E.dec(v) + '%', short: v => short(v) + ' kr', big: unit(fmt), bigSigned: unit(v => signed(Math.round(v))) });
const share = (a, b) => (b ? a / b * 100 : 0);

// Saved on this device. Everything still works if storage is blocked.
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const set = { theme: 'auto', tips: true, toured: false, seen: {}, ...store.get('manager-settings') };
let s, tab = 'home', busy = false, sheet = null;
const ui = { hero: 'profit', report: 'pl', show: 'revenue', long: '12', span: 'month', at: null, budget: 'follow', ahead: 'net', undo: null, page: 'aims', rank: 'share', areas: new Set(), theory: new Set() };
// stored: how the company was found when the page opened. online: the one in the preview's database, when it isn't the one shown
let stored = 'none', online = null, looking = false;
const save = () => { if (!s.begun) return; if (Keep.save(s) || Keep.lost()) Keep.send(s); };

const buys = () => E.buys(s), here = () => E.placeOf(s);
const last = () => s.history[s.history.length - 1];
const mlabel = m => E.monthName(m).slice(0, 3);
const slot = (id, html) => { const e = $(id); if (e) e.innerHTML = html; };

/* ---------- Views ---------- */
const TABS = [['home', 'Home', 'home'], ['plan', 'Plan', 'plan'], ['money', 'Reports', 'doc'], ['strategy', 'Strategy', 'flag']];
const row = (o) => `<${o.a ? 'button' : 'div'} class="row ${o.c || ''}" ${o.a ? `data-a="${o.a}" data-id="${o.id || ''}"` : ''}>${o.icon ? `<span class="tile">${ic(o.icon)}</span>` : ''}<span class="t">${o.t}${o.sub ? `<small>${o.sub}</small>` : ''}</span>${o.v !== undefined ? `<span class="v">${o.v}</span>` : ''}${o.a ? ic('go', 'go') : ''}</${o.a ? 'button' : 'div'}>`;

// A figure in a list. If the name is an economic term, a tap explains it. more is what the figures say right now.
const term = (name, v, text, c = '', sub = '') => `<div class="row exp ${c}"><button data-a="explain" aria-expanded="false"><span class="t">${name}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span>${ic('go', 'go')}</button><p hidden>${text}</p></div>`;
const fig = (name, v, sub = '', more = '', c = '') => TERMS[name] ? term(name, v, TERMS[name] + (more ? ' ' + more : ''), c, sub) : `<div class="row ${c}"><span class="t">${name}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
// A change since an earlier month. The arrow shows the direction, the colour if it is good or bad, and the word says it to screen readers.
const short2 = n => Math.abs(n) >= 9.995e8 ? `${n < 0 ? '\u2212' : ''}${(Math.abs(n) / 1e9).toFixed(Math.abs(n) >= 1e10 ? 1 : 2)}B` : Math.abs(n) >= 1e6 ? `${n < 0 ? '\u2212' : ''}${(Math.abs(n) / 1e6).toFixed(Math.abs(n) >= 1e8 ? 0 : Math.abs(n) >= 1e7 ? 1 : 2)}M` : fmt(n);
const dl = (now, was, o) => dlt(Dl.change(now, was, o)), dlt = c => { return c ? `<span class="dl ${c.state}">${c.dir ? `<i aria-hidden="true">${c.dir > 0 ? '\u25B2' : '\u25BC'}</i>` : ''}${c.text}${c.state ? `<span class="vh"> ${c.state === 'up' ? 'better' : 'worse'}</span>` : ''}</span>` : ''; };
/* The closed month beside the one before, and beside the same month last year when there is one. */
function changeTable(h) {
  const { month, year } = Dl.before(s.history, h); if (!month) return '';
  const cell = (f, y) => `<td>${dl(f.of(h), f.of(y), { ...f, short: true }) || '\u2013'}</td>`, val = f => f.of(h) === null ? '\u2013' : f.unit === 'points' ? pctf(f.of(h)) : f.unit !== 'pairs' && Math.abs(f.of(h)) >= 1e7 ? short2(f.of(h)) : fmt(f.of(h));
  return `<section class="pan inv chg ${year ? 'two' : ''}"><table><thead><tr><th scope="col"></th><th scope="col">${mlabel(h.m)}</th><th scope="col">From ${mlabel(month.m)}</th>${year ? `<th scope="col">From last year</th>` : ''}</tr></thead><tbody>${Dl.FIGURES.map(f => `<tr data-a="figat" data-id="${FIGAT[f.id]}"><th scope="row"><button>${f.name}</button></th><td>${val(f)}</td>${cell(f, month)}${year ? cell(f, year) : ''}</tr>`).join('')}</tbody></table></section>`;
}
const HERO = {
  cash: { name: 'Cash', now: () => s.b.cash, of: h => h.b.cash, type: 'line' },
  profit: { name: 'Profit', now: () => last()?.pl.net ?? 0, of: h => h.pl.net, type: 'bar' },
  value: { name: 'Company value', now: () => last()?.value ?? E.valuation(s), of: h => h.value, type: 'line' },
};
function heroText(i) {
  const H = HERO[ui.hero], h = i === null || i === undefined ? null : s.history.slice(-12)[i];
  const v = h ? H.of(h) : H.now(), l = last();
  setNum($('hero-n'), 'hero', v, 'big', { now: !!h }); $('hero-n')?.classList.toggle('neg', v < 0);
  slot('hero-t', h ? `${E.monthName(h.m)} ${E.calendar(h.m)}` : !l ? 'Opening balance' : ui.hero === 'cash' ? `${signed(l.b.cash - l.open.cash)} kr in ${E.monthName(l.m)}` : ui.hero === 'profit' ? `Net profit in ${E.monthName(l.m)}` : 'Estimate based on profit, reputation and net cash');
  const at = h || l, old = at && Dl.before(s.history, at), y = old?.year; // cash and profit change with the season, so a year back is shown too
  slot('hero-d', old?.month ? `<span>${dl(H.of(at), H.of(old.month))} from ${E.monthName(at.m - 1)}</span>${y ? ` <span>${dl(H.of(at), H.of(y))} from last year</span>` : ''}` : '');
}
const drawHero = () => { const H = HERO[ui.hero], d = s.history.slice(-12).map(h => ({ x: mlabel(h.m), y: H.of(h) })); if (d.length > 1) chart($('hero-c'), { type: H.type, data: d, label: H.name, onPick: heroText }); else heroText(); };

/* What the closed months show. The reasoning is in insights.js, and nothing here looks ahead. */
const findingRows = (n, max, months = 1) => I.findings(s, months).slice(0, max).map(x => `<button class="row" data-a="finding" data-id="${x.id}" data-v="${months}"><span class="t"><b class="fb">${x.title}</b><small>${x.text}</small></span>${ic('go', 'go')}</button>`).join('');
function insightView() {
  if (last() || helped() === 'real') return '';
  return `<h3>Before you start</h3><section class="pan list">${demandRow()}${row({ a: 'goarea', id: 'production', t: buys() ? 'Order your first shoes' : 'Make your first shoes', sub: E.drop(s) === 'all' ? 'The supplier sends them straight to the customers' : s.plan.make ? `${fmt(s.plan.make)} pairs in ${E.monthName(s.month)}` : 'The shelves are empty' })}${s.estimate ? row({ a: 'gobudget', t: 'Your first budget', sub: `${fmt(B.expected(s, 0))} pairs in January, ${fmt(s.estimate.online + s.estimate.shops)} in an average month` }) : row({ a: 'tool', id: 'goal', t: 'Work out your price', sub: 'What covers the costs and leaves enough' })}</section>`;
}
/* The monthly meeting: a point for each manager who is employed. n is how many closed months it covers. */
const staffed = () => [...C.managers.filter(x => E.has(s, x.id)).map(x => E.role(s, x.id).name), ...helpers('now').map(k => HELPER[k].info().name)];
const listed = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0] || '';
const inText = x => /^C[A-Z]O$/.test(x) ? x : x.toLowerCase();
function resultRows(n) {
  const h = s.history.slice(-n), a = h[0].m, z = last().m, x = B.add(h.map(y => B.actual(y.pl))), f = B.follow(s, a, z), plan = f && f.from === a && f.budget.sales ? f.budget : null, cash = last().b.cash - h[0].open.cash;
  const li = (t, v, b) => `<div class="row"><span class="t">${t}${b === undefined ? '' : `<small>Budget ${b}</small>`}</span><span class="a">${v}</span></div>`;
  return `${li('Sales', kr(x.sales), plan ? kr(plan.sales) : undefined)}${li('EBITDA', kr(x.ebitda), plan ? kr(plan.ebitda) : undefined)}${li('EBIT', kr(x.ebit), plan ? kr(plan.ebit) : undefined)}${li('EBT, profit before tax', kr(x.l3), plan ? kr(plan.l3) : undefined)}${li('EBT margin', x.sales ? pctf(B.margin(x.l3, x.sales)) : '\u2013', plan ? pctf(B.margin(plan.l3, plan.sales)) : undefined)}${li('Change in cash', signed(cash) + NB + 'kr')}${(r => r.roe === null ? '' : fig('Return on equity', pctf(r.roe), overMonths(r)))(Eco.returns(s))}`;
}
/* Getting mad: the managers do what they suggested. Shown at once, and reported at the next meeting. */
const MAD = ['You raised your voice. Nobody touched their coffee.', 'You said it louder this time. Somebody closed the window.', 'They had heard the speech before, but they took notes.', 'The speech was shorter. The notes were longer.'];
const REPLY = { ceo: () => { const c = s.orders?.ceo; return c?.no ? `I hear you. I said yes to ${c.yes} and no to ${c.no}.` : 'I hear you. It will be done.'; }, cfo: 'I had the figures ready before you finished.', production: () => buys() ? 'Understood. I am calling the supplier now.' : 'Understood. I am on my way down to the floor.', sales: 'Fair enough. I have already picked up the phone.', marketing: 'Noted. I won\u2019t call it a learning this time.' };
const change = x => { const k = Ord.KEYS[x.key]; return `${k.show(x.from)} \u2192 ${k.show(x.to)}`; };
function madSheet(who = null) {
  const was = s.mad, n = sheet?.meet || 1, o = Ord.mad(s, who); if (!o) return; const first = s.mad !== was, did = o.done.some(x => !who || x.who === who);
  if (first) { save(); changed(); draw(); }
  const one = w => { const l = o.done.filter(x => x.who === w.id), no = o.held.filter(x => x.who === w.id), notes = o.notes.filter(x => x[0] === w.id), say = w.id === 'ceo' && o.done.length + o.held.length ? REPLY.ceo() : l.length ? (f => typeof f === 'function' ? f() : f)(REPLY[w.id]) : no.length ? `I wanted to, but the ${no[0].ceo ? 'CEO' : 'CFO'} shook their head.` : notes.length ? notes.shift()[1] : 'I had nothing to suggest, so I just nodded.';
    return `<section class="pan list point"><div class="row"><span class="tile">${ic(w.icon)}</span><span class="t"><b class="fb">${w.name}</b><small>${say}</small></span></div>${l.map(x => { const k = Ord.KEYS[x.key], v = k.get(s); return `<button class="row" data-a="${k.go || 'edit'}" data-id="${k.edit}"><span class="t">${k.name}<b class="fb chg">${v === x.to ? change(x) : `${k.show(v)}, changed by you`}</b><small>${x.why}${k.later ? ' Starts next month.' : ''}</small></span>${ic('go', 'go')}</button>`; }).join('')}${no.map(x => `<div class="row"><span class="t mut">${Ord.KEYS[x.key].name}: not changed<small>${x.why}</small></span></div>`).join('')}${notes.map(x => `<div class="row"><span class="t mut">${x[1]}</span></div>`).join('')}</section>`; };
  open(`${title(did ? 'They got the message' : who ? 'Nothing changed' : 'Nobody changed anything')}<section class="pan"><p>${MAD[(o.n - 1) % MAD.length]}</p></section>
    ${o.by.filter(w => !who || w.id === who).map(one).join('')}
    <p class="mut sm" style="padding-inline:16px">${did ? 'Tap a change to adjust it before you close the month. They report how it went at the next meeting, and they can be wrong.' : 'They have nothing more to suggest within their own areas.'}</p>
    ${did ? `<button class="sec" data-a="calm" data-id="${who || ''}">Take it all back</button>` : ''}${who ? '' : `<button class="sec" data-a="meeting" data-id="${n}">Back to the meeting</button>`}
    <button class="pri" data-a="shut">Done</button>`);
  if (first && !matchMedia('(prefers-reduced-motion:reduce)').matches) $('sheet-body').animate([0, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: 'ease-out' });
}
function sinceView() {
  const x = Ord.report(s); if (!x || !x.by.length) return '';
  const now = E.monthName(x.month), was = E.monthName(x.month + 11);
  const one = w => `<section class="pan list point"><div class="row"><span class="tile">${ic(w.icon)}</span><span class="t"><b class="fb">${w.name}</b><small>${w.proof ? 'This is what happened the first month. It is too early to say if it was right.' : w.wait ? 'It takes effect from this month, so it doesn\u2019t show yet.' : w.list.length ? 'You changed it yourself, so I have nothing to report.' : 'I wasn\u2019t allowed to do what I suggested.'}</small></span></div>${w.list.map(y => { const k = Ord.KEYS[y.key]; return `<div class="row"><span class="t">${k.name}<b class="fb chg">${change(y)}</b><small>${y.now === undefined ? y.why : `You set it to ${k.show(y.now)} afterwards`}</small></span></div>`; }).join('')}${w.notes.map(y => `<div class="row"><span class="t mut">${Ord.KEYS[y.key].name}: not changed<small>${y.why}</small></span></div>`).join('')}${w.proof ? `<div class="row"><span class="t">${w.proof.name}<b class="fb chg">${w.proof.from} \u2192 ${w.proof.to}</b><small>${was} and ${now}</small></span></div>` : ''}</section>`;
  return `${x.by.map(one).join('').replaceAll('<section class="pan list point">', '').replaceAll('</section>', '')}<div class="row"><span class="t">EBT, profit before tax<b class="fb chg">${fmt(x.ebt[0])} \u2192 ${kr(x.ebt[1])}</b><small>${was} and ${now}. The season and the economy also play a part</small></span></div>`;
}
const chef = () => E.has(s, 'ceo'), person1 = id => esc(who(id)?.name || E.role(s, id).name);
/* A part of a list that opens with a tap, so that the most important comes first. */
const fold = (label, inner, sub = '', icon = '') => inner ? `<details class="fd"><summary class="row">${icon ? `<span class="tile">${ic(icon)}</span>` : ''}<span class="t">${label}${sub ? `<small>${sub}</small>` : ''}</span>${ic('go', 'go')}</summary><div>${inner}</div></details>` : '';
/* The CEO's summary: how it went, the decisions that matter most with a yes or a no, and whose side they take. */
function chefFree(n) {
  const h = Ceo.headline(s, n), o = s.auto?.m === s.month ? s.auto : null, need = Voice.voices(s).filter(v => P.free(s, v.who) && (!v.once || P.runs(s)) && v.link[0] !== 'meeting').slice(0, 3), rows = (o?.done || []).map((x, i) => { const k = Ord.KEYS[x.key], on = !x.back && k.get(s) === x.to; return `<div class="row dec"><span class="t"><small>${esc(E.role(s, x.who).name)}</small>${k.name}<b class="fb chg">${x.back ? 'Taken back' : on ? change(x) : `${k.show(k.get(s))}, changed by you`}</b><small>${x.why}</small></span>${on && !s.over ? `<button class="mini" data-a="autoback" data-id="${i}" data-v="${n}">Take back</button>` : ''}</div>`; });
  return `<section class="pan list point"><div class="row"><span class="tile">${ic('person')}</span><span class="t"><b class="fb">${person1('ceo')}</b><small>CEO</small></span></div><div class="row sumup"><span class="t"><h2>${h.title}</h2><p>${h.text}</p></span></div></section>
    ${need.length ? `<h3>Only you can decide</h3><section class="pan list point">${need.map(v => `<button class="row" data-a="${v.link[0]}" data-id="${v.link[1]}"><span class="t"><b class="fb">${v.title}</b><small>${v.text}</small></span>${ic('go', 'go')}</button>`).join('')}</section>` : ''}
    <h3>What I decided</h3><section class="pan list point">${rows.slice(0, 3).join('') || '<div class="row"><span class="t mut">Nothing had to be changed this month</span></div>'}${fold(`${rows.length - 3} more`, rows.slice(3).join(''))}</section>`;
}
function chefView(n) {
  if (P.free(s, 'ceo')) return chefFree(n);
  const b = Ord.brief(s), h = Ceo.headline(s, n), acted = s.orders?.m === s.month && !s.orders.undone && !s.orders.only;
  const one = (d, i) => { const st = Ord.stands(s, d), on = d.done && st !== 'open';
    return `<div class="row dec"><span class="t"><small>${esc(E.role(s, d.who).name)}</small><b class="fb">${d.title}</b><small>${d.no ? `I would wait. ${d.no}` : d.why}</small></span>${s.over || acted ? '' : on ? `<button class="mini" data-a="chef" data-id="${i}" data-v="${n}">Take back</button>` : st === 'done' ? `<span class="v">Done</span>` : st === 'changed' ? '<span class="v">Changed</span>' : `<button class="mini${d.no ? '' : ' yes'}" data-a="chef" data-id="${i}" data-v="${n}">${d.no ? 'Do it anyway' : 'Do it'}</button>`}</div>`; };
  const rows = b.list.map(one), first = rows.slice(0, Ceo.FOCUS), more = rows.slice(Ceo.FOCUS), other = !rows.length && I.findings(s, n).slice(0, Ceo.FOCUS);
  return `<section class="pan list point"><div class="row"><span class="tile">${ic('person')}</span><span class="t"><b class="fb">${person1('ceo')}</b><small>CEO</small></span></div><div class="row sumup"><span class="t"><h2>${h.title}</h2><p>${h.text}</p></span></div></section>
    <h3>${rows.length > 1 ? `The ${['', '', 'two', 'three'][Math.min(3, rows.length)]} decisions that matter most` : 'What matters most'}</h3><section class="pan list point">${first.join('') || (other.length ? other.map(y => `<button class="row" data-a="finding" data-id="${y.id}" data-v="${n}"><span class="t"><b class="fb">${y.title}</b><small>${y.text}</small></span>${ic('go', 'go')}</button>`).join('') : '<div class="row"><span class="t mut">Nothing that can\u2019t wait. Carry on as you do</span></div>')}${fold(`${more.length} smaller ${more.length > 1 ? 'things' : 'thing'}`, more.join(''))}</section>
    ${b.splits.length ? `<h3>Where they disagree</h3><section class="pan list point">${b.splits.map(d => fold(`<small>${d.title}</small><b class="fb">I side with the ${inText(d.sides[d.side].name)}</b>`, `${d.sides.map(y => `<div class="row"><span class="tile">${ic(y.icon)}</span><span class="t"><small>${y.name}</small>${y.text}</span></div>`).join('')}${d.links.filter(exists).map(k => row(LINK[k]())).join('')}`, d.why)).join('')}</section>` : ''}`;
}
function meetingSheet(n = 1) {
  n = Math.min(+n || 1, s.history.length); const list = Meet.agenda(s, n), ceo = chef() && s.history.length, split = Meet.differ(s); if (!list.length && !ceo && !helpers('now').length) return;
  const a = s.history.slice(-n)[0].m, z = last().m, spans = [[1, E.monthName(z)], [3, '3 months'], [12, '12 months']].filter(y => y[0] <= s.history.length).map(y => [String(y[0]), y[1]]);
  const bad = (y, k) => `<button class="row" data-a="finding" data-id="${y.id}" data-v="${k}"><span class="t"><b class="fb">${y.title}</b><small>${y.text}</small></span>${ic('go', 'go')}</button>`, ask = v => `<button class="row" data-a="${v.link[0]}" data-id="${v.link[1]}"><span class="t"><b class="fb">${v.title}</b><small>${v.text}</small></span>${ic('go', 'go')}</button>`, good = y => `<div class="row ok">${ck('on')}<span class="t">${y[0]}<small>${y[1]}</small></span></div>`;
  const did = y => { const k = Ord.KEYS[y.key]; return `<button class="row" data-a="auto"><span class="t">${k.name}<b class="fb chg">${change(y)}</b><small>${y.why}</small></span>${ic('go', 'go')}</button>`; };
  const points = x => [...x.asks.map(y => x.free ? ask(y) : ''), ...x.did.map(did), ...x.bad.map(y => bad(y, n)), ...x.asks.map(y => x.free ? '' : ask(y)), ...x.good.map(good)].filter(Boolean), money = () => moneyRow(false) + (Eco.dupont(s)?.then ? row({ a: 'dupont', id: s.history.length - 1, t: 'Where the return comes from', sub: dupontWords(Eco.dupont(s)) }) : '');
  // The most important point of each manager stands first, and the rest opens with a tap
  const point = x => { const p = points(x), cfo = x.id === 'cfo', none = `<div class="row"><span class="t mut">${x.free ? 'Nothing had to be changed this month' : 'Nothing you need to decide'}</span></div>`;
    return `<section class="pan list point"><div class="row"><span class="tile">${ic(x.icon)}</span><span class="t"><b class="fb">${x.name}</b><small>${x.state}</small></span></div>${p[0] || none}${fold(`${p.length - 1} more ${p.length > 2 ? 'points' : 'point'}`, p.slice(1).join(''))}${cfo ? fold('The result', resultRows(n), `${kr(B.add(s.history.slice(-n).map(y => B.actual(y.pl))).l3)} before tax`) + fold('Debt, equity and return', money()) : ''}</section>`; };
  // With a CEO the managers' own points are there for whoever wants the details
  const folded = x => { const p = points(x), k = x.bad.length + x.asks.length + x.did.length; return fold(x.name, `<div class="row"><span class="t mut">${x.state}</span></div>${x.id === 'cfo' ? resultRows(n) : ''}${p.join('')}${x.id === 'cfo' ? money() : ''}`, x.free ? [x.did.length ? `Changed ${x.did.length === 1 ? 'one thing' : `${x.did.length} things`}` : 'Changed nothing', x.asks.length ? `${x.asks.length} for you` : ''].filter(Boolean).join(', ') : k ? `${k} ${k > 1 ? 'points' : 'point'}` : 'Nothing to decide', x.icon); };
  const against = d => fold(d.title, `${d.sides.map(y => `<div class="row"><span class="tile">${ic(y.icon)}</span><span class="t"><small>${y.name}</small>${y.text}</span></div>`).join('')}${d.links.filter(exists).map(k => row(LINK[k]())).join('')}`, `${d.sides[0].name} and ${inText(d.sides[1].name)}`);
  const extra = helpers('now').map(k => { const x = latest(k), c = HELPER[k].info(), now = x?.m === s.month; return ceo ? fold(c.name, `<button class="row" data-a="${now ? 'mail' : { mna: 'companies', rd: 'edit' }[k] || 'goahead'}" data-id="${now ? x.id : k === 'rd' ? 'research' : ''}"><span class="t"><b class="fb">${now ? esc(x.s) : { mna: 'Companies and shares', rd: 'Projects and results' }[k] || 'Forecast'}</b><small>${now ? esc(x.b[0]) : 'Nothing new this month'}</small></span>${ic('go', 'go')}</button>`, now ? esc(x.s) : 'Nothing new', c.icon) : `<section class="pan list point"><div class="row"><span class="tile">${ic(c.icon)}</span><span class="t"><b class="fb">${c.name}</b><small>${esc(s[k].name)}</small></span></div>${now ? `<button class="row" data-a="mail" data-id="${x.id}"><span class="t"><b class="fb">${esc(x.s)}</b><small>${esc(x.b[0])}</small></span>${ic('go', 'go')}</button>` : '<div class="row"><span class="t mut">Nothing new this month</span></div>'}</section>`; }).join('');
  const none = C.managers.filter(x => x.id !== 'ceo' && !E.has(s, x.id)).map(x => ({ cfo: 'the result and the money', production: buys() ? 'purchasing' : 'production', sales: 'sales', marketing: 'marketing' })[x.id]), since = sinceView();
  open(`${title(n === 1 ? `${E.monthName(z)} meeting` : `${E.monthName(a)} to ${E.monthName(z)}`)}${spans.length > 1 ? seg('mspan', spans, String(n), 'Period') : ''}
    ${ceo ? chefView(n) : ''}${ceo ? list.length || extra ? `<h3>Your managers</h3><section class="pan list point">${list.map(folded).join('')}${extra}</section>` : say('There are no managers for the CEO to lead yet.') : `<h3>What your managers say</h3>${list.map(point).join('')}${extra}`}
    ${since ? `<section class="pan list point">${fold(`What they changed in ${E.monthName(Ord.report(s).month)}`, since, 'And how it went')}</section>` : ''}
    ${!ceo && split.length ? `<h3>Where they disagree</h3><section class="pan list point">${split.map(against).join('')}</section>` : ''}
    ${none.length ? `<p class="mut sm" style="padding-inline:16px">Nobody here speaks for ${listed(none)}.</p>` : ''}
    ${crisisRow()}
    ${s.over || !list.length ? '' : s.orders?.m === s.month && !s.orders.undone && !s.orders.only ? '<button class="sec" data-a="mad">See what they changed</button>' : s.orders?.m === s.month && s.orders.undone ? '' : `<p class="mut sm" style="padding-inline:16px">${ceo ? 'Get mad, and the CEO makes sure that it gets done, except what they say no to.' : 'Get mad, and they carry out their own suggestions.'} You can still change everything.</p><button class="sec" data-a="mad">Get mad</button>`}
    <button class="pri" data-a="shut">End the meeting</button>`);
  tip('meeting', dlg.querySelector('.top')); Ord.told(s); sheet.meet = n; s.met = s.month; Meet.met(s, split); Voice.heardAll(s, list.flatMap(x => x.heard)); save();
  const left = Voice.voices(s); for (const id of areasNow()) if (!Voice.news(s, id, left).length) $('area-' + id)?.querySelector('.ping')?.remove(); // said here, so the dot is done
}
/* The emergency meeting: what changed, what everybody says and what they suggest together. Called by the managers in a real crisis, and by the owner at any time. */
const crisisRow = (kept = 12) => { const c = s.crisis, no = Cri.ready(s), on = c && s.month - c.m < kept; if (s.over) return ''; return `<section class="pan list icons">${on ? row({ a: 'crisis', icon: 'people', t: 'The emergency meeting', sub: c.m === s.month ? 'What changed, and what we do about it' : `In ${E.dated(c.m)}. See how it has gone since` }) : ''}${on && c.m === s.month ? '' : no ? `<div class="row"><span class="tile">${ic('people')}</span><span class="t">Call an emergency meeting<small>${no}</small></span></div>` : row({ a: 'crisiscall', icon: 'people', t: `Call ${on ? 'a new' : 'an'} emergency meeting`, sub: 'What changed, and what to do about it' })}</section>`; };
function crisisSheet() {
  const c = s.crisis; if (!c) return; const now = c.m === s.month && !s.over, f = Cri.since(s), d = c.now - c.before, role = id => E.role(s, id), less = d < 0;
  const wait = now ? c.rows.filter(x => Cri.stands(s, x) === 'open').length : 0, sign = v => `${v < 0 ? '\u2212' : '+'}${short2(Math.abs(v))}`, all = c.rows.reduce((a, x) => a + x.gain, 0), year = l => l.reduce((a, v) => a + v, 0);
  const act = (x, i) => { const at = Cri.stands(s, x), by = x.by && role(x.by).name; return `<div class="row dec"><span class="t">${x.t}<small>${now && at === 'no' ? '<b>You said no</b>. ' : x.yes ? `<b class="yesd">${by ? `The ${inText(by)} has done it` : 'You said yes'}</b>. ` : now ? '' : '<b>Not done</b>. '}${x.sub}</small></span>${!now ? '' : x.yes ? `<button class="mini no" data-a="crisisno" data-id="${i}">Undo</button>` : at === 'no' ? `<button class="mini no" data-a="crisisyes" data-id="${i}">Undo</button>` : at === 'done' ? '<span class="v">Done</span>' : `<button class="mini no" data-a="crisisno" data-id="${i}">No</button><button class="mini yes" data-a="crisisyes" data-id="${i}">Yes</button>`}</div>`; };
  const talk = y => `<div class="row"><span class="tile">${ic(C.managers.find(m => m.id === y.id)?.icon || 'person')}</span><span class="t"><small>${C.managers.find(m => m.id === y.id)?.name || 'Your managers'}</small>${y.t}${y.no ? `<small>${y.no}</small>` : ''}</span></div>`;
  open(`${title('Emergency meeting')}<section class="pan"><p class="mut sm">${c.who === 'you' ? 'Called by you' : `Called by the ${inText(C.managers.find(m => m.id === c.who).name)}`}, ${E.dated(c.m)}</p><p class="val ${less ? 'neg' : ''}" style="text-align:left">${short2(c.now)}<small style="font-size:16px"> kr a month</small></p><p style="margin-top:4px">${c.broke ? `The last ${c.n > 1 ? `${c.n} months` : 'month'}. Before that it was about ${short2(c.before)}.` : `The last ${months2(c.n)}, against ${short2(c.before)} before that. That is ${less ? 'lower, but not a break from the usual' : 'not a crisis'}.`}</p></section>
    ${f ? `<h3>Since the meeting</h3><section class="pan"><div class="chart" id="cr-c"></div><p class="mut sm" id="cr-c-t"></p><p class="mut sm">Bars: what happened. Line: what we counted on${f.some < f.of ? `, with ${f.some} of ${f.of} done` : ''}.</p></section><section class="pan list">${fig('The result so far', short2(f.real))}${fig('We counted on', `About ${short2(f.plan)}`)}${fig('If nothing had been done', `About ${short2(f.stay)}`)}</section>` : ''}
    <h3>What changed</h3><section class="pan"><div class="insc">${steps({ from: [c.broke ? 'Good months' : 'Before', c.before], rows: c.list.filter(x => x.v).map(x => [x.t, x.v]), to: ['Now', c.now] })}</div></section>
    <section class="pan list">${fold('When it began, and who decided', c.list.filter(x => !x.small).map(x => `<div class="row"><span class="t">${x.t}<small>${x.sub || 'Nobody decided it'}</small></span><span class="a">${sign(x.v)}</span></div>`).join(''), (x => x.length ? `${x.length === 1 ? 'One of them passes' : `${x.length} of them pass`} by themselves`.replace('passes by themselves', 'passes by itself') : 'None of it passes by itself')(c.list.filter(x => !x.small && x.v < 0 && (x.end !== undefined || x.turns))))}${fold('What your managers say', c.say.map(talk).join(''), 'Each from their own area')}${c.no.length ? fold('What they don\u2019t agree on', c.no.map(talk).join(''), c.no.length > 1 ? `${c.no.length} ideas that aren\u2019t in the plan` : 'One idea that isn\u2019t in the plan') : ''}</section>
    <h3>${now ? 'What we suggest' : 'What we suggested'}</h3>${c.rows.length ? `<section class="pan list point">${c.rows.map(act).join('')}</section>${wait > 1 ? `<button class="pri" data-a="crisisall">Yes to ${wait === c.rows.length ? 'all of it' : 'the rest'}</button>` : ''}` : say('We have gone through price, ads, staff, lines and countries, and found nothing that clearly helps. The best is to carry on as now.')}
    ${f ? '' : `<h3>The coming year</h3><section class="pan"><div class="chart" id="cr-c"></div><p class="mut sm" id="cr-c-t"></p><p class="mut sm">Bars: with the plan. Line: if nothing is done.</p></section><section class="pan list">${fig('If nothing is done', `${short2(year(c.stay))}`, c.over ? 'The company runs out of money' : c.cash < 0 ? `The account goes down to ${short2(c.cash)}` : 'Profit before tax in twelve months')}${c.rows.length ? fig('With the plan', `${short2(year(c.path))}`, `About ${short2(year(c.low))} if ${Math.round(C.crisis.fewer * 100)}% fewer buy`) : ''}</section>`}
    <button class="${wait > 1 ? 'sec' : 'pri'}" data-a="shut">${now ? 'End the meeting' : 'Done'}</button>`);
  if (f) planBars('cr-c', c.m, f.want.slice(0, f.n), null, f.l); else planBars('cr-c', c.m, c.path, c.stay);
}
const crisisCall = () => { const b = dlg.querySelector('[data-a=crisiscall] .t'); if (b) b.innerHTML = 'Calling everybody in\u2026<small>They go through the books</small>'; setTimeout(() => { if (!up() || !Cri.call(s)) return; save(); fromInbox(crisisSheet); }, 60); };
/* A page opened from the inbox has a way back to it. */
const fromInbox = f => { const was = up() && dlg.querySelector('h1,h2')?.textContent === 'Inbox'; f(); if (was) backTo(inboxSheet); };
/* A meeting with the manager who wrote an email: how it stands now, and what they would do about it. Closing it leads back to the email. */
function aboutSheet(x, who) {
  const a = Meet.agenda(s, 1, true).find(y => y.id === who); if (!a) return meetingSheet(1);
  const v = x.v && Voice.voices(s, true, true).find(y => y.id === x.v), acted = s.orders?.m === s.month && !s.orders.undone && (!s.orders.only || s.orders.only.includes(who)), o = acted ? { done: [], held: [], notes: [] } : Ord.wants(s, who);
  const todo = o.done.filter(y => y.who === who).map(y => { const k = Ord.KEYS[y.key]; return `<button class="row" data-a="${k.go || 'edit'}" data-id="${k.edit}"><span class="t">${k.name}<b class="fb chg">${change(y)}</b><small>${y.why}</small></span>${ic('go', 'go')}</button>`; }), no = [...o.held.map(y => `${Ord.KEYS[y.key].name}: ${y.why}`), ...o.notes.filter(y => y[0] === who).map(y => y[1])];
  const rest = [...a.bad.map(y => [y.title, y.text, 'finding', y.id, 1]), ...a.heard.filter(y => y.id !== x.v).map(y => [y.title, y.text, ...y.link])].filter((y, i, l) => y[0] !== v?.title && y[2] !== 'meeting' && l.findIndex(z => z[0] === y[0]) === i).map(y => `<button class="row" data-a="${y[2]}" data-id="${y[3]}" data-v="${y[4] ?? ''}"><span class="t"><b class="fb">${y[0]}</b><small>${y[1]}</small></span>${ic('go', 'go')}</button>`);
  open(`${title(`Meeting with the ${inText(a.name)}`)}<section class="pan list point"><div class="row"><span class="tile">${ic(a.icon)}</span><span class="t"><b class="fb">${mailFrom(x)}</b><small>${a.state}</small></span></div><div class="row"><span class="t"><small>About</small><b class="fb">${esc(x.s)}</b><small>${v ? v.text : x.v ? 'It is no longer so.' : esc(x.b[0])}</small></span></div></section>
    ${acted ? '' : `<h3>What I suggest</h3><section class="pan list point">${todo.join('') || `<div class="row"><span class="t mut">${no.length ? esc(no.shift()) : 'Nothing that I can change in my own area'}</span></div>`}${no.length ? fold('What I leave as it is', no.map(y => `<div class="row"><span class="t mut">${y}</span></div>`).join('')) : ''}</section>`}
    ${rest.length ? `<section class="pan list point">${fold(rest.length > 1 ? `${rest.length} other points` : 'One other point', rest.join(''))}</section>` : ''}
    <button class="sec" data-a="meeting" data-id="1">Call in everybody</button>${acted ? `<button class="sec" data-a="madat" data-id="${who}">See what they changed</button>` : `<button class="sec" data-a="madat" data-id="${who}">Get mad</button>`}
    <button class="pri" data-a="shut">End the meeting</button>`);
  save();
}
/* The quiet row under an email from somebody who works here. Both ways lead back to the email when they are closed. */
const callIn = x => { const who = Mail.sender(s, x); if (!who) return ''; const one = who !== 'all' && who !== 'ceo';
  return `<section class="pan list icons">${fold('Call a meeting', row({ a: 'mailmeet', id: x.id, t: one ? `Meet the ${inText(E.role(s, who).name)}` : 'Meet everybody', sub: one ? 'About what the email says' : 'Everyone goes through their own area' }) + (who === 'all' || !Meet.agenda(s, 1, true).length ? '' : row({ a: 'mailmad', id: x.id, t: 'Get mad', sub: one ? 'They carry out their own suggestions' : 'The managers carry out their suggestions' })), '', 'people')}</section>`; };
const fromMail = (id, go) => { const x = Mail.find(s, id); if (!x) return; go(x, Mail.sender(s, x)); if (sheet) sheet.after = () => { mailSheet(id); mailSeen(); }; };
function findingSheet(id, months) {
  const x = I.findings(s, +months).find(y => y.id === id), meet = sheet?.meet; if (!x) return;
  open(`${title(x.title)}<section class="pan"><p>${x.text}</p></section>
    ${x.figures.length ? `<h3>The figures</h3><section class="pan list">${x.figures.map(f => fig(f[0], f[1])).join('')}</section>` : ''}
    <h3>Decisions behind it</h3>${links(x.links)}${meet ? `<button class="sec" data-a="meeting" data-id="${meet}">Back to the meeting</button>` : ''}`);
}
/* A manager's view of the offer on Home, with the sums behind it. Without the right manager you work it out yourself. */
/* Who says it: an employed manager, or the advisor in Learning. */
const by = id => (id === 'advisor' || Coach.coached(s).coach?.[id] ? { name: 'Advisor', icon: 'info' } : E.role(s, id)), helped = () => Coach.help(s);
/* What the lines that are for sale bring in, against what they are worth in the books. */
const saleText = () => { const x = E.sale(s); return `You are selling ${x.n > 1 ? `${x.n} lines` : 'one line'} for ${kr(x.price)}. The book value is ${kr(x.book)}, so the ${x.gain < 0 ? 'loss' : 'gain'} is ${kr(Math.abs(x.gain))}`; };
/* The CFO's list of what money that isn't needed could do, the best first. */
const USE = { good: ['Worth it', 'met'], low: ['Less than required', 'close'], soft: ['Can\u2019t be counted', ''] };
function cashSheet() {
  const x = Cash.advice(s); if (!x) return;
  const top = Math.max(0, x.spare), use = y => `<button class="row" data-a="${y.link[0]}" data-id="${y.link[1]}"><span class="t"><b class="fb">${y.title}</b><span class="usech"><span class="chip ${USE[y.state][1]}">${USE[y.state][0]}</span></span><small>${y.text}</small><small>${kr(y.cost)}${['ads', 'production', 'sales', 'marketing', 'sat', 'grow'].includes(y.id) ? ' with the first three months' : ''}${y.back === null ? '' : `, gives about ${y.back < 0.1 ? pctf(y.back * 100) : Math.round(Math.min(9.99, y.back) * 100) + '%'} a year`}${y.fits === false ? '. More than the spare cash' : ''}</small></span>${ic('go', 'go')}</button>`;
  open(`${title('Spare cash')}<section class="pan"><p class="mut sm">Your CFO counts on</p><p class="val" style="text-align:left">${fmt(top)}<small>kr</small></p><p class="mut sm">${top ? 'that the company doesn\u2019t need right now' : `Nothing is spare. The account is ${kr(x.keep - x.cash)} short of the buffer`}</p>${top && x.roe > 0 && x.lean > x.roe + 1 ? `<p style="margin-top:8px">Return on equity is ${pctf(x.roe)}. Without the idle cash it would be ${pctf(x.lean)}.</p>` : ''}</section>
    <h3>How it is counted</h3><section class="pan list">${fig('Cash', kr(x.cash))}${fig('Bills and tax to pay', kr(-x.due))}${x.chosen ? fig('What you have already decided', kr(-x.chosen)) : ''}${fig('Buffer', kr(-x.months * x.fixed), `${x.months} months of fixed costs${x.why ? `, because ${x.why}` : ''}`)}${fig('Spare', kr(x.spare), '', '', 'sum')}</section>
    ${x.uses.length ? `<h3>What it could do</h3><section class="pan list">${x.uses.map(use).join('')}</section>` : ''}
    ${top ? `<h3>${x.uses.some(y => y.state === 'good') ? 'The rest' : 'My advice'}</h3><section class="pan"><p>${x.uses.some(y => y.state === 'good') ? '' : `Nothing in the company gives the ${pctf(x.need * 100)} a year that your own money should earn. `}${x.out ? `I would pay ${kr(x.out)} to you as a dividend. You can probably use it better than the bank account does.` : x.left ? `${kr(x.left)} is left over. It can\u2019t be paid out now. ${s.b.retained > x.free ? 'Only profits from earlier years can, and this year\u2019s can go out in January.' : 'Only profits can, and earlier losses have to be earned back first.'}` : 'All of it has something better to do.'}</p></section>` : ''}
    ${say(`Worth it means more than the ${pctf(x.need * 100)} a year that your own money should earn. The figures come from the last closed months, and I can be wrong.`)}<h3>Decisions</h3>${linkRows([LINK.payout(), LINK.dividend(), LINK.loan()])}`);
}
/* The register of fixed assets. */
function assetsSheet() {
  const l = s.lineAssets, sum = f => l.reduce((a, x) => a + f(x), 0), cost = sum(E.paidFor), v = Adv.lines(s), y = s.history.slice(-12), bought = -y.reduce((a, h) => a + h.cf.equipment, 0), worn = -y.reduce((a, h) => a + h.pl.depreciation, 0), out = s.plan.lines < 0 ? E.sale(s).list : [];
  if (!l.length) return open(`${title('Fixed assets')}<section class="pan"><p>You own no equipment. The supplier makes the shoes.</p></section><button class="pri" data-a="shut">Done</button>`);
  open(`${title('Fixed assets')}<section class="pan list">${fig('Purchase cost', kr(cost))}${fig('Accumulated depreciation', kr(sum(x => x.left) - cost))}${fig('Book value', kr(sum(x => x.left)), 'As in the balance sheet', '', 'sum')}${fig('Second-hand value', kr(sum(x => E.usedPrice(s, x))), 'What a buyer pays today')}</section>
    ${v ? `<section class="pan"><p class="mut sm">CFO</p><p style="margin-top:4px">${v.text}</p>${v.idle && E.has(s, 'production') ? `<p class="mut sm" style="margin-top:12px">Production manager</p><p style="margin-top:4px">${v.over ? 'I would rather keep it for the busy months, but we can build stock.' : 'I can do without it.'}</p>` : ''}</section>` : ''}
    ${l.map((x, i) => { const left = Math.ceil(x.left / x.monthly); return `<h3>Production line ${i + 1}${out.includes(i) ? ', for sale' : ''}</h3><section class="pan list">${fig('Bought for', kr(E.paidFor(x)))}${fig('Depreciated so far', kr(E.paidFor(x) - x.left))}${fig('Book value', kr(x.left))}${fig('Depreciation a month', x.left ? kr(Math.min(x.left, x.monthly)) : 'None', x.left ? `${left} ${left > 1 ? 'months' : 'month'} left` : 'Fully depreciated, but still in use')}${x.left ? '' : fig('Repairs a month', kr(E.repair(s, x)), 'They grow as it gets older')}${fig('A buyer pays', kr(E.usedPrice(s, x)))}</section>`; }).join('')}
    ${v ? `<h3>Make or buy, ${fmt(v.q)} pairs a month</h3><section class="pan list">${fig('Making them yourself', kr(v.make), 'Material, staff, lines, depreciation and premises')}${fig('Buying from the supplier', kr(v.buy), `Finished pairs and a ${v.place.name.toLowerCase()}`)}${fig(v.make > v.buy ? 'Buying saves' : 'Making saves', kr(Math.abs(v.make - v.buy)), 'A month, before what you get for the lines', '', 'sum')}</section>` : ''}
    ${y.length ? `<h3>The last ${y.length > 1 ? `${y.length} months` : 'month'}</h3><section class="pan list">${fig('Invested', kr(bought), 'Bought minus sold')}${fig('Depreciation', kr(worn))}</section>` : ''}
    <p class="mut sm" style="padding-inline:16px">The book value falls by the same amount each month. The price a buyer pays falls fastest at first, and follows the economy. The oldest line is sold first.</p><h3>Decisions</h3>${linkRows([...(s.plan.place === 'factory' ? [LINK.lines()] : []), LINK.place()])}`);
}
/* When the limit is reached: what the next step would cost and leave, from closed months, and whether the money is there. */
function growSheet() {
  const g = Adv.growth(Coach.coached(s)), boss = g && by(g.who).name; if (!g) return open(`${title('Capacity')}<section class="pan"><p>There is room for the orders you have.</p></section><button class="pri" data-a="shut">Done</button>`);
  open(`${title(g.title)}<section class="pan"><p class="mut sm">${boss}</p><p style="margin-top:4px">${g.why}</p></section>
    ${g.figures.length ? `<h3>The figures</h3><section class="pan list">${g.figures.map(f => fig(f[0], f[1], '', '', f[2] ? 'sum' : '')).join('')}</section>` : ''}
    ${g.cfo ? `<section class="pan"><p class="mut sm">CFO</p><p style="margin-top:4px">${g.cfo}</p></section>` : ''}${g.kind === 'grow' ? `<button class="pri" data-a="growdo">${g.next.key === 'workers' ? 'Hire them' : g.next.key === 'place' ? 'Make the move' : 'Order this step'}</button>` : ''}
    ${say('From the last three closed months, moved to an ordinary month. Your manager doesn\u2019t know how many will order later.')}<h3>Decisions</h3>${links(g.links)}`);
}
/* The economy: only what anyone can read. It never says what comes next. */
const moodText = () => { const y = s.eco.hist.at(-1).mood; return y > 109 ? 'Households are spending freely' : y > 103 ? 'Households are a little more confident than usual' : y >= 97 ? 'Households feel about as usual' : y >= 91 ? 'Households are more careful than usual' : 'Households hold on to their money'; };
function economySheet() {
  const h = s.eco.hist.slice(-12), l = h.at(-1), was = h[Math.max(0, h.length - 4)], dir = k => l[k] === was[k] ? `Unchanged since ${E.monthName(was.m + 120)}` : `${l[k] > was[k] ? 'Up' : 'Down'} from ${was[k]}${k === 'rate' ? '%' : ''} in ${E.monthName(was.m + 120)}`;
  open(`${title('The economy')}<section class="pan"><p class="mut sm" id="ec-t"></p><p class="val" id="ec-n" style="text-align:left"></p><div class="chart" id="ec-c"></div></section>
    <section class="pan list">${fig('Household confidence', l.mood, dir('mood'))}${fig('Policy rate', l.rate.toFixed(1) + '%', dir('rate'))}${fig('Price of goods', l.cost, dir('cost'))}${fig('Shops that close', l.fails, dir('fails'))}${l.fine === undefined ? '' : fig('Interest in premium shoes', l.fine, was.fine === undefined ? '100 is usual' : dir('fine'))}</section>
    <h3>How it reaches you</h3><section class="pan"><p>In bad times people buy less and compare prices more. Premium shoes usually lose most, and basic ones least. Shops order less, and some can\u2019t pay. Loans and goods get cheaper, but later. In good times it is the other way round.</p></section>
    ${say('The economy goes up and down over some years, but never on schedule. These figures are for months that have passed.')}<section class="pan list icons">${row({ a: 'detail', id: 'volume', icon: 'bars', t: 'Your demand and the economy' })}</section><h3>Decisions</h3>${links(['make', 'price', 'terms', 'loan'])}`);
  chart($('ec-c'), { type: 'line', data: h.map(x => ({ x: mlabel(x.m + 120), y: x.mood })), label: 'Household confidence', axis: v => Math.round(v), onPick: i => { const x = h[i ?? h.length - 1]; slot('ec-n', x.mood); slot('ec-t', `Household confidence, ${E.monthName(x.m + 120)}`); } });
}
/* Before the first manager: what went lost that somebody could have looked after. It says nothing about whether a wage would be worth it. */
function aloneSheet() {
  const x = Hire.alone(s); if (!x) return; const who = { production: buys() ? 'Purchasing' : 'Production', sales: 'Sales', marketing: 'Marketing' };
  open(`${title('What nobody looked after')}<section class="pan list">${x.parts.map(p => fig(p[0], kr(p[1]), who[p[2]])).join('')}${fig('In all, a month', kr(x.sum), '', '', 'sum')}</section>
    ${say('An average of the last three closed months, as far as it can be counted. What a manager costs is under Managers.')}<h3>Decisions</h3>${links(['managers', 'make', 'channels'])}`);
}
function adviceSheet() {
  const x = Adv.advise(Coach.coached(s)), o = E.offerInfo(s); if (!x) return;
  open(`${title(o.title)}<section class="pan"><p class="mut sm">${by(x.who).name}</p><p class="val" style="text-align:left">${x.yes ? 'Yes' : 'No'}</p><p style="margin-top:4px">${x.why}</p>${x.todo ? `<p style="margin-top:8px">${x.todo}</p>` : ''}</section>
    <h3>The offer</h3><section class="pan"><p>${o.body}</p></section>
    <h3>The sums behind it</h3><section class="pan list">${x.figures.map(f => fig(f[0], f[1], '', '', f[2] ? 'sum' : '')).join('')}</section>
    ${say('Usual orders are the average of the last three closed months, with today\u2019s prices. Your manager can\u2019t know how the coming months go, and you decide.')}<button class="pri" data-a="shut">Done</button>`);
}
/* What only this file knows how to say, for the inbox. */
const mailMore = () => {
  // A new place in the matrix counts when it has lasted half a year, and is told once
  const at = Rs.market(s) && s.month > 12 ? M.position(s) : null, lasts = at && [1, 2, 3, 4, 5].every(k => M.position(s, s.month - k)?.id === at.id), moved = lasts && s.bcg && s.bcg !== at.id, auto = autoDone().filter(x => !x.back); if (lasts) s.bcg = at.id;
  return [moved && { id: 'star', f: 'trade', s: `${s.name} is now a ${BCG[at.id].name.toLowerCase()}`, b: BCG[at.id].say, l: [['See the market', 'gomarket', '']] },
    ...(s.stores?.mail || []).filter(x => x.m === s.month).map(x => { const i = Sh.info(x.id); return { id: `store-${x.id}`, from: { n: i.name, as: i.kind, i: i.icon }, s: x.title, b: x.text, l: [['See the store', 'store', x.id]], ask: Sh.at(s, x.id)?.at === 'talk' && !(s.stores.by && E.has(s, 'sales')), log: s.stores.by && E.has(s, 'sales') }; }),
    Cri.letter(s),
    auto.length && { id: 'auto', f: s.auto.ceo ? 'ceo' : Ord.KEYS[auto[0].key].who || auto[0].who, log: 1, s: `${Ord.KEYS[auto[0].key].name}: ${change(auto[0])}${auto.length > 1 ? `, and ${auto.length - 1} more` : ''}`, b: [...auto.map(x => `${Ord.KEYS[x.key].name}: ${change(x)}. ${x.why}`), 'You can take it back.'], l: [['See the changes', 'auto', '']] }];
};
/* ---------- Another shoe is one decision with many parts. The managers work them out together ---------- */
const shoeName = q => C.qualities.find(x => x.id === q).name, madeNow = () => last()?.quality || s.plan.quality;
/* With an advisor, in Learning, the advisor does the sums for whoever isn't hired. */
const shoePlan = (q, price) => price === undefined && wrote(q) || Ch.plan(Coach.coached(s), q, price), plannedBy = x => E.has(s, x.who) ? E.role(s, x.who) : { name: 'Your advisor', icon: 'info' };
/* What a pair costs against last month, and what moved it: the market, yearly prices, an offer or the volume. */
const costDiff = () => { const was = last()?.unit, now = E.costParts(s); if (!was || was.q !== now.q) return null; const d = now.cost - was.cost; if (Math.abs(d) < Math.max(2, was.cost * 0.004)) return null; const why = Object.entries({ market: 'the market price', prices: 'the yearly price rise', bulk: 'the volume discount', offer: 'an offer or shortage' }).map(([k, t]) => [t, Math.log(now[k] / was[k])]).sort((a, b) => (b[1] - a[1]) * Math.sign(d))[0][0]; return { d, why }; };
const costMove = lead => (x => x ? `${lead}${x.d > 0 ? 'up' : 'down'} ${kr(Math.abs(x.d))}` : '')(costDiff()), costWhy = () => (x => x ? `${kr(Math.abs(x.d))} ${x.d > 0 ? 'more' : 'less'} than in ${E.monthName(last().m)}, mostly because of ${x.why}` : '')(costDiff());
const shoeRow = () => { const q = s.plan.quality, x = q !== madeNow() && shoePlan(q); if (!x) return ''; const own = ui.shoe?.m === s.month && ui.shoe.own; return `<section class="pan list icons">${row({ a: 'shoe', id: q, icon: plannedBy(x).icon, t: 'The plan for the change', sub: own?.length ? `Your managers have already changed the ${own.join(' and the ')}` : 'Price, pairs and staff to go with the new shoe' })}</section>`; };
/* Choosing another shoe: managers with free rein see to their own areas at once. */
function pickShoe(v) {
  if (ui.shoe?.m === s.month) { Object.assign(s.plan, structuredClone(ui.shoe.keep)); delete ui.shoe; } if (v === s.plan.quality) return; const keep = structuredClone(s.plan); s.plan.quality = v;
  const x = v !== madeNow() && shoePlan(v), done = x ? Ch.apply(s, x, true) : []; ui.shoe = { m: s.month, keep, own: done.map(y => ({ price: 'price', workers: 'staff', follow: 'pairs', make: 'pairs' })[y.key]) };
}
/* What they wrote in an email is what they stand for the whole month, and it can still be read afterwards. */
const wrote = q => (s.mail || []).find(x => x.m === s.month && x.plan?.quality === q)?.plan;
const months2 = n => `${n} ${n > 1 ? 'months' : 'month'}`, kk = v => kr(Math.round(v / 10000) * 10000), putOver = (m, l) => l.map((y, i) => ({ x: mlabel(m + i), y }));
const planBars = (id, m, path, stay, real) => { const shown = real || path, line = real ? path : stay, tell = i => slot(`${id}-t`, `${E.monthName(m + i)}: ${real ? '' : 'about '}${kk(shown[i])}. ${real ? path.why || 'The plan said' : 'As it is now'}: about ${kk(line[i])}`); monthly($(id), { data: shown.map((y, i) => ({ x: mlabel(m + i), y, avg: line[i] ?? 0 })), onPick: tell, label: `${real ? 'The result' : 'The plan'} month by month: ${shown.map((y, i) => `${E.monthName(m + i)} ${fmt(y)}`).join(', ')}` }); };
/* Another shoe: what they count on, what it costs first and everything it sets. old: the plan as it was in an email from an earlier month. */
function shoeSheet(q, old = null) {
  const x = old?.x || shoePlan(q); if (!x) return; const at = old ? old.m : s.month, n = shoeName(q).toLowerCase(), same = !old && q === madeNow(), list = old ? [] : Ch.steps(s, x), set = !old && list.every(y => y.key === 'follow' ? s.plan.follow : y.key.startsWith('price_') ? Mk.get(s, y.key.slice(6))?.price === y.to : s.plan[y.key] === y.to), name = i => E.monthName(at + i), w = x.why, far = (x.lands || []).filter(y => Mk.get(s, y[0]));
  open(`${title(same ? 'A new price' : `Change to ${n}`)}
    <section class="pan"><p class="mut sm">${plannedBy(x).name}${old ? `, ${E.dated(at)}` : ''}</p><p class="val" style="text-align:left">${x.yes ? 'Do it' : 'I would wait'}</p><p style="margin-top:4px">${x.over ? 'By my sums the company runs out of money on the way.' : x.gain <= 0 ? `It would leave about ${kk(-x.gain)} less a month than today, also when people have got used to it.` : x.yes ? `It gives about ${kk(x.gain)} more a month once people believe in it, also if somewhat fewer buy than I think.` : x.poor?.v !== undefined && x.back !== null && x.back <= C.change.back ? `It could give about ${kk(x.gain)} more a month in the end, but if somewhat fewer buy than I think, we lose on it.` : `It could give about ${kk(x.gain)} more a month in the end, but it takes too long to pay for itself.`}</p></section>
    <h3>Profit each month</h3><section class="pan"><div class="chart" id="sh-c"></div><p class="mut sm" id="sh-c-t"></p><p class="mut sm">Bars: with the change. Line: as it is now.</p></section>
    <h3>What it costs first</h3><section class="pan list">${fig('The worst month', `${kk(x.deep.v)}`, `${name(x.deep.i)}. ${x.poor.low < x.deep.v - 50000 ? `About ${kk(x.poor.low)} if ${Math.round(C.change.half * 100)}% fewer buy` : `Now a month gives about ${kk(x.stay[0])}`}`)}${fig('Better than today from', x.turns === null ? 'Not within 18 months' : name(x.turns))}${fig('Less profit on the way', x.cost > 1000 ? kk(x.cost) : 'Nothing', 'Added up, against going on as now')}${fig('Has paid for itself', x.back === null ? 'Not within 18 months' : x.cost > 1000 ? `After ${months2(x.back)}` : 'Nothing to pay back')}
      ${fold('Where the money goes', `<div class="insc">${steps({ from: ['Half a year as now', x.stay.slice(0, 6).reduce((a, v) => a + v, 0)], rows: [['Sales', w.rev], ['Material', w.goods], ['Hours without work', w.idle], ['Everything else', w.rest]], to: ['With the change', x.path.slice(0, 6).reduce((a, v) => a + v, 0)] })}</div>`, 'The first six months')}</section>
    <h3>${old ? 'What it would set' : 'What a yes sets'}</h3><section class="pan list">${fig('Price', kr(x.price), x.price === x.was ? 'As now' : `${kr(x.was)} now`)}${list.some(y => y.key === 'promo') ? fig('Promotion', 'Ends') : ''}${far.length ? fig('Prices abroad', `${far.length > 1 ? `${far.length} countries` : Mk.info(far[0][0]).name}`, far.map(y => `${Mk.info(y[0]).name} ${Mk.money(y[0], y[2])}`).join(', ')) : ''}${x.staff === null ? '' : fig('Production staff', x.staff, `${x.workers} now. ${x.staff < x.workers ? 'Those who leave are paid until their notice ends, and that is counted' : x.staff > x.workers ? 'New ones start next month' : 'No change'}`)}${fig('Pairs', 'Follow the orders', x.units > 20 ? `${fmt(x.units)} in stock already` : '')}${list.some(y => y.key === 'model') ? fig('The new model', 'Waits', 'One change at a time') : ''}
      ${fold('What it counts on', `${fig('Orders at home now', `About ${fmt(Math.round(x.orders.now / 10) * 10)}`)}${fig('First three months', pairsIn(x.orders.first))}${x.over ? '' : fig('After half a year', pairsIn(x.orders.later), 'With the season then')}${fig(buys() ? 'A pair costs' : 'Material for a pair', kr(x.unit))}${x.need === null ? '' : fig('Production lines needed', x.need, x.need > x.lines ? `You have ${x.lines}, so buy more when the orders come` : x.need < x.lines ? `You have ${x.lines}. They are kept, and their rent is counted` : 'As now')}${x.deals.map(d => fig(d.name, `${kr(d.left)} a pair`, `What is left at the ${kr(d.price)} you agreed on`)).join('')}`, 'Orders, material and lines')}</section>
    ${set ? say(`All of it is set. It starts when you close the month, and the managers keep to it for ${months2(C.change.calm)}.`) : ''}${old ? '<button class="pri" data-a="shut">Done</button>' : `<button class="${set ? 'sec' : 'pri'}" data-a="${set ? 'shoeback' : 'shoedo'}" data-id="${q}">${set ? 'Take it back' : 'Do all of it'}</button><button class="${set ? 'pri' : 'sec'}" ${set ? '' : 'style="margin-top:10px"'} data-a="shut">${set ? 'Done' : 'Not now'}</button>`}`);
  planBars('sh-c', at, x.path, x.stay);
}
/* A change that is under way: what was promised, how it goes and what is left to do. */
const shiftRow = () => { const n = Ch.age(s); return n === null || n >= 12 ? '' : `<section class="pan list icons">${row({ a: 'shift', icon: 'layers', t: `The change to ${shoeName(s.shift.to).toLowerCase()}`, sub: `${months2(n)} so far. ${Ch.rest(s) ? 'Something is left to do' : 'See how it goes against the plan'}` })}</section>`; };
function shiftSheet() {
  const f = s.shift, n = Ch.age(s); if (n === null) return; const real = s.history.filter(h => h.m >= f.m).map(h => h.pl.pretax), r = Ch.rest(s), sum = l => l.reduce((a, v) => a + v, 0), was = f.path && sum(f.path.slice(0, n)), on = s.workers - St.staying(s, 'workers'), word = y => y.key === 'workers' ? `Production staff ${s.plan.workers} \u2192 ${y.to}${on && y.to > s.plan.workers ? `, ${Math.min(on, y.to - s.plan.workers)} of them on notice now` : ''}` : y.key === 'promo' ? 'End the promotion' : y.key === 'follow' ? 'Let the pairs follow the orders' : y.key === 'model' ? 'Let the new model wait' : `${Ord.KEYS[y.key].name} ${Ord.KEYS[y.key].show(y.to)}`;
  open(`${title(`The change to ${shoeName(f.to).toLowerCase()}`)}<section class="pan"><p class="mut sm">Since ${E.dated(f.m)}</p><p class="val ${sum(real) < 0 ? 'neg' : ''}" style="text-align:left">${kk(sum(real))}</p><p style="margin-top:4px">${f.path ? `The plan said about ${kk(was)} for these ${months2(n)}.` : `Before the change a month gave about ${kk(f.before)}.`}</p></section>
    <section class="pan"><div class="chart" id="sf-c"></div><p class="mut sm" id="sf-c-t"></p><p class="mut sm">Bars: what happened. Line: ${f.path ? 'what the plan said' : 'before the change'}.</p></section>
    ${r ? `<h3>Left to do</h3><section class="pan list">${r.list.map(y => `<div class="row"><span class="t">${word(y)}${y.key === 'workers' ? '<small>What the orders take, with every country counted</small>' : ''}</span></div>`).join('')}</section><button class="pri" data-a="shiftdo">Do all of it</button><button class="sec" style="margin-top:10px" data-a="shut">Not now</button>` : `${say(ui.shifted === s.month ? 'All of it is set. It starts when you close the month.' : `Everything in the plan is done. The price, the staff and the model are kept as planned until ${E.monthName(f.m + C.change.calm)}.`)}<button class="pri" data-a="shut">Done</button>`}`);
  planBars('sf-c', f.m, f.path || Object.assign(real.map(() => f.before), { why: 'Before the change' }), null, real);
}
/* ---------- The inbox: one row on Home, and everything else a tap away ---------- */
const mailFrom = x => esc(x.f.n), mailWhen = x => (x.m === s.month ? E.monthName(x.m).slice(0, 3) : `${mlabel(x.m)} ${String(E.calendar(x.m)).slice(2)}`);
const inboxRow = () => { const l = Mail.list(s), n = Mail.unread(s), o = (s.mail || []).find(x => Mail.open(s, x)), top = l.find(x => !x.r); return `<section class="pan list icons">${row({ a: 'inbox', c: 'one', icon: 'mail', t: 'Inbox', sub: o && !o.by ? s.accepted ? 'You said yes to an offer' : o.said?.offer ? 'You said no to an offer' : 'An offer waits for your answer' : top ? esc(top.s) : s.took?.m === s.month ? `${E.role(s, s.took.who).name} said ${s.accepted ? 'yes' : 'no'} to an offer` : 'Nothing new', v: n ? `<span class="cntb" aria-label="${n} unread">${n}</span>` : '' })}</section>`; };
/* An offer a manager has answered goes straight to the archive, but while the month is open it is also first in the inbox, with what was agreed. */
const dealMail = () => (s.mail || []).find(x => Mail.open(s, x) && x.by);
const dealWords = o => ({ prepay: () => `${Math.round(o.cut * 100)}% off for ${o.months} months${E.least(s) ? `. ${pcsOf(E.least(s))} at least, ${kr(E.least(s) * E.materialCost(E.bought(s)))}` : ''}`, surplus: () => `${pcsOf(o.units)}, ${kr(o.units * o.price)}`, machine: () => `A line for ${kr(o.cost)}`, fair: () => kr(o.cost), factoring: () => `${kr(o.fee)} in fees`, bulk: () => `${pcsOf(o.units)} at ${kr(o.price)}` }[o.id]?.() || '');
const saidRow = () => { const x = dealMail(); return x?.a ? `<section class="pan list icons">${row({ a: 'mail', id: x.id, icon: x.f.i, t: `${E.role(s, x.by).name} said ${s.accepted ? 'yes' : 'no'} to an offer`, sub: s.accepted ? dealWords(s.offer) : esc(x.s) })}</section>` : ''; };
const mailLine = x => `<button class="row mail" data-a="mail" data-id="${x.id}"><i class="un${x.r ? '' : ' on'}" ${x.r ? '' : 'role="img" aria-label="Unread"'}></i><span class="t"><b>${mailFrom(x)}${x.f.as && x.f.as !== x.f.n ? `<i>${esc(x.f.as)}</i>` : ''}</b><span>${esc(x.s)}</span><small>${esc(Mail.open(s, x) ? s.accepted ? 'You said yes' : x.said?.offer ? 'You said no' : 'Waits for your answer' : x.b[0])}</small></span><span class="when">${mailWhen(x)}</span></button>`;
function inboxSheet() {
  const l = Mail.list(s), box = Mail.archive(s), now = l.filter(x => x.m === s.month), old = l.filter(x => x.m !== s.month), can = l.some(x => !Mail.waits(s, x)), undo = ui.mail?.m === s.month && ui.mail;
  open(`${title('Inbox')}${saidRow()}${crisisRow(Infinity)}${undo ? `<section class="pan list"><button class="row act" data-a="mailback"><span class="t">Undo<small>${undo.ids.length > 1 ? `${undo.ids.length} emails were archived` : 'One email was archived'}</small></span></button></section>` : l.length ? `<div class="two" style="margin:0 0 14px"><button class="sec" data-a="mailread" ${Mail.unread(s) ? '' : 'disabled'}>Read all</button><button class="sec" data-a="mailaway" ${can ? '' : 'disabled'}>Archive all</button></div>` : ''}${now.length ? `<section class="pan list">${now.map(mailLine).join('')}</section>` : say(l.length ? 'Nothing new this month.' : saidRow() ? 'No other emails.' : 'The inbox is empty.')}${old.length ? `<h3>Earlier</h3><section class="pan list">${old.map(mailLine).join('')}</section>` : ''}
    <section class="pan list icons">${row({ a: 'archive', icon: 'archive', t: 'Archive', v: box.length || 'Empty' })}</section>`);
}
function archiveSheet() {
  const l = Mail.archive(s);
  open(`<div class="top"><button class="round" data-a="inbox" aria-label="Back to the inbox">${ic('back')}</button><button class="round" data-a="shut" aria-label="Close">${ic('x')}</button></div><h2 id="sheet-title" class="subj" tabindex="-1">Archive</h2>${l.length ? `<section class="pan list">${l.map(mailLine).join('')}</section>` : say('Emails you archive end up here.')}`);
}
/* What an email asks for, each with its own yes. t: what happens, sub: what it costs. yes() gives back what undo needs, and go opens a page instead, for what has to be confirmed with its price. */
const ROUGH = { workers: 1, reps: 1, service: 1, ads: 1, watch: 1, delivery: 1 }, firstMonths = x => (x.list.some(y => ['lines', 'place'].includes(y.key)) ? ' with the first three months' : x.list.some(y => ROUGH[y.key] || y.key.startsWith('ads_')) ? ' for three months' : '');
function asksOf(x) {
  if (x.m !== s.month || s.over) return (x.rows || []).map(y => ({ ...y, old: 1 })); const l = liveAsks(x); if (!x.rows) return l;
  return x.rows.map(y => { const z = l.find(v => v.k === y.k); return z ? { ...z, t: y.t, sub: y.sub } : { ...y, old: 2 }; });
}
/* An email stays as it was written. What it asks for, the plan it builds on and the advice on an offer are kept with it, and after that only the answer changes. */
function freeze(x) {
  x.to = s.owner || ''; const l = x.l?.[0], q = l?.[1] === 'shoe' && l[2], who = Mail.sender(s, x); if (q && q !== madeNow()) { const p = Ch.plan(Coach.coached(s), q); if (p) x.plan = p; }
  if (x.k === 'offer') { const a = Adv.advise(Coach.coached(s)), j = id => (n => (/^C[A-Z]O/.test(n) ? n : n.toLowerCase()))(by(id).name); if (x.by && s.took) x.took = { n: j(x.by), yes: s.took.yes, why: s.took.why }; else if (a) x.adv = { n: j(a.who), yes: a.yes, why: a.why }; }
  if (l && who && who !== 'all' && !['proposal', 'auto', 'deal', 'land', 'boss', 'shoe'].includes(l[1]) && !(l[1] === 'markets' && l[2])) { const y = Ord.request(s, who, [l[1], l[2]]); if (y) x.req = y; }
  x.rows = liveAsks(x).map(y => ({ k: y.k, t: y.t, sub: y.sub }));
}
const deliver = () => { if (!Mail.collect(s, mailMore)) return false; for (const x of s.mail) if (x.m === s.month && !x.rows) freeze(x); save(); return true; };
function liveAsks(x) {
  const said = x.said || {}, out = [], l = x.l?.[0], who = Mail.sender(s, x) || (x.k === 'bye' ? 'bye' : null), add = (k, t, sub, yes, no, undo, more = {}) => out.push({ k, t, sub, yes, no, undo, ...more }); if (x.m !== s.month || s.over || x.k === 'sum' || x.k === 'an') return out;
  if (Mail.open(s, x)) { const o = s.offer; add('offer', E.offerInfo(s).yes, o.cost ? kr(o.cost) : o.units && o.price ? `${fmt(o.units)} pairs at ${kr(o.price)}` : '', () => (s.accepted ? { list: [] } : Ord.track(s, () => Ord.KEYS.offer.put(s, true))), () => { if (s.accepted) Ord.track(s, () => Ord.KEYS.offer.put(s, false)); }, () => { if (s.accepted) Ord.track(s, () => Ord.KEYS.offer.put(s, false)); }); }
  if (/-store-/.test(x.id) && l) { const id = l[2], a = Sh.at(s, id), o = a?.at === 'talk' && a.offer, was = o && structuredClone(a), back = u => { s.stores.list[id] = u.was; }; if (o) add('store', `Sell ${fmt(Math.round(o.units))} pairs a month`, `${kr(o.price)} a pair for ${o.months} months`, () => { Sh.agree(s, id, o); return { was }; }, () => { Sh.leave(s, id); return { was }; }, back); else if (said.store) add('store', said.store.t, said.store.sub, null, null, back); }
  for (const id of x.k === 'land' ? x.lands : l?.[1] === 'land' ? [l[2]] : []) { const k = 'land' + id, p = said[k] ? null : Ld.empty(s).some(m => m.id === id) && Ld.pick(s, id); if (p || said[k]) add(k, said[k]?.t || `Hire ${p.name}${x.k === 'land' ? ` for ${Mk.info(id).name}` : ''}`, said[k]?.sub || `${kr(Ld.wage(s, id, p))} a month`, () => { Ld.hire(s, id, p); return {}; }, () => {}, () => Ld.hire(s, id, null)); }
  if (l && who && who !== 'all') {
    const [, go, id] = l, key = x.v?.match(/-ask-(.+)$/)?.[1];
    if (go === 'proposal') { if (said.budget || Prop.invite(s)) { const t = !said.budget && Prop.propose(s, notesNow())?.total; if (t || said.budget) add('budget', 'Approve the budget', t ? `Sales ${short2(t.sales)}, ${t.l3 < 0 ? 'loss' : 'profit'} ${short2(Math.abs(t.l3))}` : said.budget.sub, () => { const u = { b: structuredClone(s.budgets), a: s.agreed ?? null, q: s.asked ?? null }; Prop.answer(s, 'yes', notesNow()); s.asked = null; return u; }, () => {}, u => { s.budgets = u.b; if (u.a) s.agreed = u.a; else delete s.agreed; s.asked = u.q; }, { nogo: () => refuseSheet() }); } }
    else if (go === 'auto' && key) { const i = s.auto?.m === s.month ? s.auto.held.findIndex(y => y.ask && y.who === who && y.key === key) : -1, h = s.auto?.held[i]; if (h) add('ask', h.name, h.cost ? kr(h.cost) : '', () => { const held = structuredClone(s.auto.held), done = structuredClone(s.auto.done); return { ...Ord.track(s, () => Ord.yes(s, i)), held, done }; }, () => Ord.refuse(s, who, { list: [h] }), u => { Ord.untrack(s, u); s.auto.held = u.held; s.auto.done = u.done; }, { raise: { who, n: Ord.wider(h) } }); else if (said.ask) add('ask', said.ask.t, said.ask.sub, null, null, u => { Ord.untrack(s, u); s.auto.held = u.held; s.auto.done = u.done; }); }
    else if (go === 'deal') add('deal', 'Look at the price and buy', '', null, () => {}, () => {}, { go: () => A.deal(id) });
    else if (go === 'land' || x.k === 'land') { /* seen to above */ }
    else if (go === 'markets' && id && !s.plan.enter) add('enter', `Start selling in ${Mk.info(id).in}`, kr(Mk.entry(s, id)), () => Ord.accept(s, { list: [{ key: 'enter', to: id }], cost: Mk.entry(s, id) }), () => {}, u => Ord.untrack(s, u));
    else if (go === 'boss' && /-(retire|hire)-/.test(x.v || '')) { const p = said.boss ? null : P.pick(s, id), heir = /-retire-/.test(x.v); if (p || said.boss) add('boss', said.boss?.t || (heir ? `${p.name} takes over` : `Hire ${p.name}`), said.boss?.sub || `${kr(E.role({ ...s, people: { ...s.people, list: { ...s.people.list, [id]: p } } }, id).wage)} a month, with six months\u2019 notice`, () => { if (heir) P.succeed(s, id, p); else { s.people.picks[id] = p; s.plan.managers[id] = true; } E.cleanPlan(s); return {}; }, () => {}, () => { if (heir) P.succeed(s, id, null); else { delete s.people.picks[id]; s.plan.managers[id] = false; } E.cleanPlan(s); }); }
    else if (go === 'shoe') { if (id === madeNow()) { const r = Ch.rest(s); if (r || said.shoe) add('shoe', 'Finish the change', said.shoe?.sub || r.list.map(z => z.key === 'workers' ? `Production staff ${s.plan.workers} \u2192 ${z.to}` : Ord.KEYS[z.key].name).join(', '), () => Ord.track(s, () => Ch.apply(s, r.x)), () => {}, u => Ord.untrack(s, u)); } else { const y = said.shoe ? null : shoePlan(id); if (y || said.shoe) add('shoe', `Change to a ${shoeName(id).toLowerCase()} shoe`, y ? `At ${kr(y.price)}. The worst month about ${short2(y.deep.v)}, paid back ${y.back === null ? 'after more than 18 months' : `after ${months2(y.back)}`}` : said.shoe.sub, () => { A.shoeplan(id); return {}; }, () => {}, () => A.shoeundo()); } }
    else { const y = said.do ? null : x.req ? (x.req.list.every(z => Ord.KEYS[z.key].get(s) === z.to) ? null : x.req) : Ord.request(s, who, [go, id]); if (y || said.do) add('do', said.do?.t || y.list.filter((z, i, a) => a.length < 3 || i < 2).map(z => `${Ord.KEYS[z.key].name} ${change(z)}`).join(', ') + (y.list.length > 2 ? ` and ${y.list.length - 2} more` : ''), said.do?.sub || (y.cost ? `${kr(y.cost)}${firstMonths(y)}` : ''), () => Ord.accept(s, y), () => Ord.refuse(s, who, y), u => u.list && Ord.untrack(s, u)); }
  }
  return out.filter(y => said[y.k] || y.yes || y.go);
}
/* One request on its row: the text opens the details, and yes and no are right there. */
const askRow = (x, y, from, head, sub) => { const a = x.said?.[y.k], stay = y.old && !a, at = `data-id="${x.id}" data-v="${y.k}" data-from="${from}"`, open_ = from === x.id ? x.l[0] ? `data-a="mailgo" data-id="${x.id}" data-v="0"` : '' : `data-a="mail" data-id="${x.id}"`, word = [head && y.t, y.sub].filter(Boolean).join('. ');
  return `<div class="row dec">${open_ ? `<button class="t" ${open_}>` : '<span class="t">'}${esc(head || y.t)}<small>${a ? `<b class="${a.y ? 'yesd' : ''}">${a.y ? 'You said yes' : 'You said no'}</b>${word ? '. ' : ''}` : stay ? `<b>${y.old === 2 ? 'Already seen to' : 'Not answered'}</b>${word ? '. ' : ''}` : ''}${esc(word)}</small>${open_ ? '</button>' : '</span>'}${stay || a && x.m !== s.month ? '' : a ? `<button class="mini no" data-a="askundo" ${at}>Undo</button>` : `${y.no ? `<button class="mini no" data-a="askno" ${at}>No</button>` : ''}<button class="mini yes" data-a="askyes" ${at} aria-label="Yes: ${esc(y.t)}">Yes</button>`}</div>`; };
function answerMail(id, k, from, how) {
  const x = Mail.find(s, id), y = x && asksOf(x).find(z => z.k === k); if (!y) return; if (how === 'yes' && y.go) { y.go(); if (sheet) sheet.after = () => mailSheet(from); return; }
  if (how === 'no' && y.nogo) { y.nogo(); if (sheet) sheet.after = () => mailSheet(from); return; }
  if (how === 'undo') { const a = x.said[k]; if (a.y || a.u) y.undo(a.u || {}); delete x.said[k]; } else { const u = how === 'yes' ? y.yes() : y.no(); (x.said ||= {})[k] = { y: how === 'yes' ? 1 : 0, t: y.t, sub: y.sub, u: u || null }; }
  if (!Object.keys(x.said).length) delete x.said; stay(() => mailSheet(from)); save();
}
/* One tap for a yes and a higher limit, so that the same kind of question doesn't come back. x: the email, or the one that holds several. */
const overs = x => (x.parts ? Mail.about(s, x) : [x]).flatMap(y => asksOf(y).filter(z => z.raise && !y.said?.[z.k]).map(z => ({ y, z })));
const raiseBtn = x => { const l = overs(x); return l.length ? `<button class="sec" data-a="raise" data-id="${x.id}">${l.length > 1 ? 'Yes to all, and raise the limits' : `Yes, and raise the limit to ${kr(l[0].z.raise.n)}`}</button>` : ''; };
function raiseAll(id) { const x = Mail.find(s, id); if (!x) return; for (const { y, z } of overs(x)) { const { who, n } = z.raise; P.allow(s, who, Math.max(P.limit(s, who) || 0, n)); answerMail(y.id, z.k, id, 'yes'); } }
/* Several decisions over the limits, in one email. */
function limitSheet(x) {
  const l = Mail.about(s, x).slice().reverse();
  open(`<div class="top"><button class="round" data-a="${x.a ? 'archive' : 'inbox'}" aria-label="Back to the ${x.a ? 'archive' : 'inbox'}">${ic('back')}</button><button class="round" data-a="shut" aria-label="Close">${ic('x')}</button></div>
    <h2 id="sheet-title" class="subj" tabindex="-1">${esc(x.s)}</h2>${say(x.b[0])}
    <section class="pan list">${l.map(y => asksOf(y).map(z => askRow(y, z, x.id)).join('') || row({ a: 'mail', id: y.id, t: esc(y.s) })).join('')}</section>${x.m === s.month ? raiseBtn(x) : ''}${x.a ? '' : `<button class="sec" data-a="mailput" data-id="${x.id}" data-v="1">Archive</button>`}`);
}
/* The month from the CEO: every email they got can be opened from here. */
function sumSheet(x) {
  const l = Mail.about(s, x), ask = l.slice(0, x.ask), know = l.slice(x.ask, x.ask + x.know), rest = l.slice(x.ask + x.know), now = x.m === s.month, an = x.an && Mail.find(s, x.an);
  const line = y => asksOf(y).map(z => askRow(y, z, x.id, y.k === 'land' ? '' : y.s)).join('') || `<button class="row" data-a="mail" data-id="${y.id}"><span class="t">${esc(y.s)}<small>${esc(Mail.open(s, y) && s.accepted ? 'You said yes' : `${/-store-/.test(y.id) || !y.f.as ? y.f.n : y.f.as}. ${y.b[0].split(/(?<=\.) /)[0]}`)}</small></span>${ic('go', 'go')}</button>`;
  open(`<div class="top"><button class="round" data-a="${x.a ? 'archive' : 'inbox'}" aria-label="Back to the ${x.a ? 'archive' : 'inbox'}">${ic('back')}</button><button class="round" data-a="shut" aria-label="Close">${ic('x')}</button></div>
    <h2 id="sheet-title" class="subj" tabindex="-1">${esc(x.s)}</h2>
    <div class="row from"><span class="tile">${ic(x.f.i)}</span><span class="t"><b class="fb">${mailFrom(x)}</b><small>${esc(x.f.as)}, to ${esc(s.owner || s.name)}</small></span><span class="when">${E.dated(x.m)}</span></div>
    ${ask.length ? `<h3>Needs your answer</h3><section class="pan list">${ask.map(line).join('')}</section>${now ? raiseBtn(x) : ''}` : ''}${know.length ? `<h3>Worth knowing</h3><section class="pan list">${know.map(line).join('')}</section>` : ''}${an ? `<h3>From FP&A</h3><section class="pan list">${(an.list.length ? an.list.map(y => y.t) : [an.s]).map(t => `<button class="row" data-a="mail" data-id="${an.id}"><span class="t">${esc(t)}</span>${ic('go', 'go')}</button>`).join('')}</section>` : ''}${l.length || an ? '' : say(x.b[0])}
    ${x.lands ? `<h3>Other countries</h3><section class="pan list">${x.lands.map(y => `<button class="row" data-a="country" data-id="${y.id}"><span class="t">${y.name}</span><span class="v">${y.left < 0 ? '\u2212' : '+'}${short2(Math.abs(y.left))}${NB}kr in 3 months</span>${ic('go', 'go')}</button>`).join('')}</section>` : ''}
    ${rest.length ? `<section class="pan list">${fold(`${rest.length > 1 ? `${rest.length} more emails` : 'One more email'}`, rest.map(line).join(''), 'Less important')}</section>` : ''}
    ${now ? callIn(x) : ''}
    ${x.a ? `<button class="sec" data-a="mailput" data-id="${x.id}">Move to the inbox</button>` : Mail.waits(s, x) ? '' : `<button class="sec" data-a="mailput" data-id="${x.id}" data-v="1">Archive</button>`}`);
}
/* One thing the analyst found: what and why, the figures a tap down, and the page that shows it. */
const stepf = l => v => (Math.max(...l.map(Math.abs)) >= 1e6 && Math.abs(v) < 1e6 ? short(v) : short2(v));
const drawing = c => `${c.t ? `<p class="mut sm">${esc(c.t)}</p>` : ''}${c.k === 'steps' ? steps(c, stepf([c.from[1], c.to[1]])) : fewBars(c, c.k === 'pairs' ? fmt : short2)}`;
const insight = (x, y, i) => `<section class="pan list ins"><div class="row"><span class="t"><b class="fb">${esc(y.t)}</b><p>${esc(y.b)}</p></span></div>${y.c ? `<div class="insc">${drawing(y.c)}</div>` : ''}${fold('The figures', y.rows.map(f => fig(f[0], f[1])).join(''))}${x.m === s.month ? `<button class="row" data-a="mailsee" data-id="${x.id}" data-v="${i}"><span class="t">${esc(y.l[0])}</span>${ic('go', 'go')}</button>` : ''}</section>`;
function mailSheet(id) {
  const x = Mail.read(s, id); if (!x) return inboxSheet(); if (x.k === 'sum') { save(); return sumSheet(x); } if (x.k === 'limits') { save(); return limitSheet(x); } const from = x.c && s.mail.find(y => y.parts?.includes(x.id) || y.an === x.id); const live = Mail.open(s, x), asks = asksOf(x), box = x.a && x !== dealMail() ? 'archive' : 'inbox'; save();
  open(`<div class="top"><button class="round" ${from ? `data-a="mail" data-id="${from.id}" aria-label="Back to the summary"` : `data-a="${box}" aria-label="Back to the ${box}"`}>${ic('back')}</button><button class="round" data-a="shut" aria-label="Close">${ic('x')}</button></div>
    <h2 id="sheet-title" class="subj" tabindex="-1">${esc(x.s)}</h2>
    <div class="row from"><span class="tile">${ic(x.f.i)}</span><span class="t"><b class="fb">${mailFrom(x)}</b><small>${x.f.as && x.f.as !== x.f.n ? `${esc(x.f.as)}, to` : 'To'} ${esc(s.owner || s.name)}</small></span><span class="when">${E.dated(x.m)}</span></div>
    ${x.k === 'an' && x.list.length ? `<p class="mut" style="padding-inline:4px;margin:4px 0 14px">${esc(x.b[0])}</p>${x.list.map((y, i) => insight(x, y, i)).join('')}` : `<section class="pan letter"><p>Hi${(x.to ?? s.owner) ? ` ${esc(x.to ?? s.owner)}` : ''},</p>${x.b.map((p, i) => `${x.nums?.length && i === x.b.length - 1 ? `<div class="nums">${x.nums.filter(y => y[0] !== 'Went the right way').map(y => `<div><span>${esc(y[0])}</span><b>${esc(y[1])}</b></div>`).join('')}${x.nums.some(y => y[0] === 'Decisions that paid off') ? '<p class="mut sm">Paid off: more profit than in the same months worked out without the decision.</p>' : ''}</div>` : ''}<p>${esc(p)}</p>`).join('')}<p>Best regards<br>${mailFrom(x)}</p></section>`}
    ${x.took ? say(`Your ${x.took.n} said ${x.took.yes ? 'yes' : 'no'}. ${x.took.why}${(live ? !!s.accepted : !!x.yes) === x.took.yes ? '' : ' You changed it.'}`) : x.adv ? `<section class="pan" style="padding-block:4px">${live ? '<button class="row adv" data-a="advice">' : '<div class="row adv">'}<span class="t"><b class="fb">Your ${x.adv.n} recommends: ${x.adv.yes ? 'Yes' : 'No'}</b><small>${esc(x.adv.why)}</small></span>${live ? `${ic('go', 'go')}</button>` : '</div>'}</section>` : ''}${asks.length ? `<section class="pan list">${asks.map(y => askRow(x, y, x.id)).join('')}</section>${raiseBtn(x)}` : ''}${live ? '' : x.k === 'offer' && !x.rows?.length ? say(x.yes ? 'You said yes.' : 'You didn\u2019t take the offer.') : ''}
    ${x.l.length > (asks.length && !x.plan ? 1 : 0) ? `<section class="pan list">${x.l.map((y, i) => !i && asks.length && !x.plan ? '' : x.m === s.month || x.plan ? `<button class="row" data-a="mailgo" data-id="${x.id}" data-v="${i}"><span class="t">${x.plan ? 'See the plan' : esc(y[0])}</span>${ic('go', 'go')}</button>` : `<div class="row"><span class="t mut">${esc(y[0])}<small>Only in ${E.monthName(x.m)}</small></span></div>`).join('')}</section>` : ''}${callIn(x)}
    ${x.a ? `<button class="sec" data-a="mailput" data-id="${x.id}">Move to the inbox</button>` : from || Mail.waits(s, x) ? '' : `<button class="sec" data-a="mailput" data-id="${x.id}" data-v="1">Archive</button>`}`);
}
const inJob = id => (n => (/^C[A-Z]O/.test(n) ? n : n.toLowerCase()))(E.role(s, id).name);
const mailSeen = () => { if (tab === 'home') { const y = scrollY; draw(); scrollTo(0, y); } };
/* ---------- The bank account ---------- */
const account = () => { let h = 7; for (const c of Keep.idOf(s) + s.name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const d = String(h).padStart(10, '4').slice(-10); return `${d.slice(0, 4)}\u00a0\u00a0${d.slice(4, 7)}\u00a0${d.slice(7)}`; };
const flows = h => { const l = E.CF.map(k => h.cf[k]); return [l.reduce((a, v) => a + Math.max(0, v), 0), l.reduce((a, v) => a + Math.min(0, v), 0)]; };
const bankWarn = () => s.over ? '' : s.grace === s.month && s.b.cash < 0 ? `The limit is ${kr(E.overdraft(s))} below zero, and this is your last month to get above it` : s.under ? `The company owes more than it owns. ${underText()}` : '';
function bankCard() {
  const l = last(), [a, b] = l ? flows(l) : [];
  return `<button class="bank" data-a="account"><span class="bk"><b>Business account</b><span>${account()}</span></span><span class="big">${num('acc', s.b.cash, 'big')}</span><span class="bk sm"><span>${l ? l.cf.loan > 0 ? `+${fmt(a - l.cf.loan)}, loan +${fmt(l.cf.loan)}, ${fmt(b)} out` : `+${fmt(a)} in, ${fmt(b)} out in ${E.monthName(l.m)}` : `Available with overdraft ${kr(Math.max(0, s.b.cash + E.overdraft(s)))}`}</span>${ic('go')}</span></button>${bankWarn() ? `<p class="warn" role="alert">${bankWarn()}</p>` : ''}`;
}
const PAID = { fromCustomers: ['Payments from customers', 'bag'], toSuppliers: ['Suppliers', 'truck'], staff: ['Salaries', 'people'], marketing: ['Ads', 'horn'], running: ['Rent, freight and office', 'store'], interest: ['Interest', 'percent'], tax: ['Tax Agency', 'doc'], equipment: ['Equipment', 'factory'], loan: ['Bank loan', 'bank'], dividend: ['Dividend to you', 'person'], deals: ['Companies and shares bought', 'copy'] };
const heroBox = (now, all) => `<section class="pan hero">${all ? seg('hero', all, ui.hero, 'Figure') : ''}<p class="big" id="hero-n"></p><p class="mut sm" id="hero-t"></p><p class="sm hd" id="hero-d"></p><div class="chart" id="hero-c"></div></section>`;
function accountSheet() {
  const coming = [['Suppliers', -s.b.payables, 'truck'], ['Tax Agency', -(s.taxDue || 0), 'doc'], ['Bonuses for last year', -(s.bonus?.due || 0), 'people'], ['Invoices to shops', s.due.filter(x => x.in <= 1).reduce((a, x) => a + x.amount, 0), 'store']].filter(x => x[1]), line = (t, v, icon) => `<div class="row"><span class="tile">${ic(icon)}</span><span class="t">${t}</span><span class="a ${v > 0 ? 'plus' : ''}">${signed(v)}</span></div>`;
  ui.hero = 'cash'; open(`${title('Business account')}${heroBox()}<section class="pan list">${fig('Account number', account())}${fig('Overdraft limit', kr(E.overdraft(s)), s.b.cash < 0 ? 'You are using it, and pay interest on it' : 'How far below zero the account can go')}${fig('Bank loan', kr(s.b.loan), `Interest ${pctf(E.rate(s) * 100)} a year`)}</section>
    ${coming.length ? `<h3>Coming in ${E.monthName(s.month)}</h3><section class="pan list icons">${coming.map(x => line(...x)).join('')}</section>` : ''}
    ${s.history.slice(-6).reverse().map(h => `<h3 class="stm">${E.dated(h.m)}<span>${kr(h.b.cash)}</span></h3><section class="pan list icons">${E.CF.filter(k => h.cf[k]).map(k => line(PAID[k][0], h.cf[k], PAID[k][1])).join('')}</section>`).join('') || `<h3 class="stm">1 ${E.dated(0)}<span>${kr(s.b.cash)}</span></h3><section class="pan list icons">${line('Money to start with', s.b.cash, 'bank')}</section>`}`);
  drawHero();
}
function worthSheet() { ui.hero = 'profit'; open(`${title('Profit and value')}${heroBox(0, [['profit', 'Profit'], ['value', 'Value']])}${say('The value is an estimate: some years of profit, plus cash and less debts.')}`); drawHero(); }
/* ---------- The product: what a pair costs and leaves, with the choices as they stand ---------- */
function pairNow(price = E.shelfPrice(s)) {
  const p = s.plan, all = E.drop(s) === 'all', goods = all ? E.dropPrice(s) : E.materialCost(s), ship = all ? E.dropSend(s) : S.choice(s, 'delivery').cost;
  const fixed = Math.round(Up.settled(s) - Price.help(s)), adds = price - goods - ship, shop = Math.round(p.price * C.wholesaleShare);
  return { price, goods, ship, left: adds, adds, shop, shopAdds: shop - goods, fixed, even: adds > 0 ? Math.ceil(fixed / adds) : null };
}
/* The sums on Home, for the month that is about to be closed: everything that will be booked whatever you sell, what the pairs you order or make cost, and how many must be sold to cover both. It follows the plan at once. */
const sumUp = () => { const x = Price.plan(s), need = x.need === null ? 'None' : pcsOf(x.need); return { x, v: { gets: kr(x.gets), each: kr(x.each), left: kr(x.left), cover: short2(x.cover), need, note: coverNote(x), sum: need } }; };
const coverNote = x => x.need === null ? 'A pair costs more than you get for it, so no number is enough' : x.have !== null && x.need > x.have ? `You only have ${pcsOf(x.have)} to sell this month` : '';
/* The same month with the reasons: what was paid once, and beside it what the month that comes needs with the choices as they are now. */
const pcsOf = n => `${fmt(n)}${NB}pairs`;
const missRows = h => { const x = Va.missed(h); return x ? `<h3>Why it wasn\u2019t ${pcsOf(x.said)}</h3><section class="pan list">${x.rows.map(([t, k, w]) => fig(t, `${k > 0 ? '+' : '\u2212'}${kr(Math.abs(k))}`, w)).join('')}</section>${say(`Before you closed ${E.monthName(h.m)}, ${pcsOf(x.said)} looked like enough. ${x.took === null ? 'No number was' : `It took ${pcsOf(x.took)}`}.`)}` : ''; };
const evenPart = () => {
  const h = last(), a = h && Va.even(h), y = Price.even(s), m = E.monthName(s.month), need = n => (n === null ? 'None' : pcsOf(n)), res = h && h.pl.pretax; if (!a) return '';
  return `<h3>Break-even in ${E.monthName(h.m)}</h3><section class="pan list">${fig('Break-even', need(a.need), a.need === null ? 'The price didn\u2019t cover the variable cost' : `${kr(a.fixed)} in fixed costs, ${kr(Math.round(a.left))} left from each pair`)}${fig('Sold', pcsOf(a.n), a.need !== null && a.n ? `${pcsOf(Math.abs(a.n - a.need))} ${a.n >= a.need ? 'more' : 'fewer'} than it took` : '')}${fig(res >= 0 ? 'Profit before tax' : 'Loss before tax', kr(Math.abs(res)), '', '', 'sum')}</section>
    ${a.once.length && !Va.missed(h) ? `<section class="pan list">${fold('Paid once', a.once.map(([t, v]) => wline(t, kr(v))).join('') + wline('Together', kr(a.extra), '', 'sum'), `${kr(a.extra)}. Without it, break-even was ${need(a.calm)}`)}</section>` : ''}
    ${missRows(h)}<h3>Coming in ${m}</h3><section class="pan list">${fig('Break-even', need(y.need), 'With your choices now and the usual mix of customers')}${y.need === null ? '' : fig('Break-even revenue', kr(y.cover))}</section>`;
};
/* The last close and an ordinary month, in the same terms as the sums above. */
const pastRow = (name, x) => `<tr><th scope="row">${name}</th><td>${fmt(x.orders)}</td><td class="wide">${x.pair === null ? '\u2013' : kr(Math.round(x.pair))}</td><td>${short2(x.sales)}</td><td>${short2(x.books)}</td></tr>`;
const pastHead = t => `<thead><tr><th scope="col">${t}</th><th scope="col">Orders</th><th scope="col" class="wide">Per pair</th><th scope="col">Sales</th><th scope="col">Costs</th></tr></thead>`;
const pastRows = o => `<button class="past" data-a="closes" aria-label="Earlier closes"><table>${pastHead(`Closed${ic('go', 'go')}`)}<tbody>${pastRow(mlabel(o.list[0].m), o.list[0])}${o.list.length > 1 ? pastRow('Average', o.mean) : ''}</tbody></table></button>`;
function closesSheet() {
  const o = Va.before(s, 24), x = o.list[0], year = Va.before(s), m = E.monthName(x.m), sign = v => `${v < 0 ? '\u2212' : ''}${kr(Math.abs(v))}`;
  open(`${title('Earlier closes')}<section class="pan inv avg past"><table>${pastHead('Month')}<tbody>${year.list.length > 1 ? pastRow('Average', year.mean).replace('<tr>', '<tr class="sum">') : ''}${o.list.map(y => pastRow(mlabel(y.m), y)).join('')}</tbody></table></section>${say(`The average is for the last ${year.list.length > 1 ? `${year.list.length} months` : 'month'}. Orders are what the customers wanted. Costs are all costs before tax, as in the income statement.`)}
    <h3>Orders in ${m}</h3><section class="pan list">${wline('Customers wanted', pcsOf(x.orders))}${x.orders > x.sold ? wline('Not delivered', `\u2212${pcsOf(x.orders - x.sold)}`) : ''}${wline('Sold', pcsOf(x.sold), '', 'sum')}</section>
    <h3>For a pair in ${m}</h3><section class="pan list">${wline('Sales', kr(x.sales), 'As in the income statement')}${wline(x.goods ? 'The shoes and delivery' : 'Delivery', `\u2212${kr(x.sent + x.goods)}`)}${wline('Left', kr(x.got), x.pair === null ? '' : `${kr(Math.round(x.pair))} for each of ${pcsOf(x.sold)}`, 'sum')}</section>
    <h3>Result in ${m}</h3><section class="pan list">${wline('Sales', kr(x.sales))}${wline('Costs', `\u2212${kr(x.books)}`, 'With the shoes that were sold, not those left in stock')}${x.odd ? wline('Equipment and shares sold', sign(x.odd)) : ''}${wline('Result before tax', sign(x.sales - x.books + x.odd), '', 'sum')}</section>
    <section class="pan list icons">${row({ a: 'costpart', id: 'all', icon: 'bars', t: `All costs in ${m}`, sub: 'Fixed and variable, month by month' })}</section><button class="pri" data-a="shut">Done</button>`);
}
const prodCard = () => { const { v } = sumUp(), o = Va.before(s), on = !set.costs, b = (k, id, t, c = '') => `<button ${c}data-a="planpart" data-id="${id}">${t}${ic('go', 'go')}<b id="pd-${k}">${v[k]}</b></button>`;
  return `<section class="pan prod${on ? ' on' : ''}"><button class="chead" data-a="foldcosts" aria-expanded="${on}"><span class="t">Break-even in ${E.monthName(s.month)}<small>Pairs to sell to avoid a loss</small></span><b id="pd-sum">${v.sum}</b>${ic('go', 'go')}</button><div class="fold"><div><div class="sumr">${b('gets', 'gets', 'A pair brings in')}<i>\u2212</i>${b('each', 'pair', 'It costs')}<i>=</i>${b('left', 'all', 'Left')}</div><div class="pg act">${b('cover', 'fixed', 'Fixed costs')}${b('need', 'all', 'Sell to avoid a loss', 'class="pt0" ')}</div><span class="pn sm" id="pd-note" ${v.note ? '' : 'hidden'}>${v.note}</span>${o ? pastRows(o) : ''}</div></div></section>`; };
const paintProd = () => { if (!document.querySelector('.prod')) return; const { v } = sumUp(); for (const k in v) slot('pd-' + k, v[k]); $('pd-note').hidden = !v.note; };
/* What is behind the sums: each fixed cost, the pairs, or both with how the number to sell is worked out. */
function planPart(kind) {
  const x = Price.plan(s), m = E.monthName(s.month), sum = l => l.reduce((a, y) => a + y.v, 0), rows = l => l.map(y => wline(esc(y.name), kr(y.v), esc(y.sub))).join(''), less = v => `\u2212${kr(v)}`, signs = v => `${v < 0 ? '\u2212' : ''}${kr(Math.abs(v))}`, direct = E.drop(s) === 'all', was = kind === 'pair' ? 'vary' : kind === 'gets' ? 'all' : kind;
  const lastOne = last() ? `<section class="pan list icons">${row({ a: 'costpart', id: was, icon: 'bars', t: `${was === 'fixed' ? 'Fixed cost' : was === 'vary' ? 'Variable cost' : 'All costs'} in ${E.monthName(last().m)}`, sub: 'What was booked, month by month' })}</section>` : '', done = '<button class="pri" data-a="shut">Done</button>', head = (t, v, sub) => `${title(t)}<section class="pan"><p class="mut sm">${E.dated(s.month)}, with your plan as it is now</p><p class="val" style="text-align:left">${v}</p><p class="mut sm">${sub}</p></section>`;
  if (kind === 'fixed') return open(`${head('Fixed cost', kr(x.cover), `What the pairs you sell have to cover in ${m}, however many they are`)}${Object.entries(Up.GROUPS).map(([g, name]) => { const l = x.list.filter(y => y.group === g); return l.length ? `<h3>${name}</h3><section class="pan list">${rows(l)}${l.length > 1 ? wline('Together', kr(sum(l)), '', 'sum') : ''}</section>` : ''; }).join('')}<h3>All of it</h3><section class="pan list">${wline(`All ${x.list.length} costs above`, kr(x.fixed), '', x.bonus || x.work ? '' : 'sum')}${x.bonus ? wline('Bonuses', kr(x.bonus), 'About as much as lately') : ''}${x.work ? wline('Staff time in the shoes', less(x.work), `${pcsOf(x.made.rows[0]?.[1] || 0)} made. Counted in what a pair costs instead`) : ''}${x.bonus || x.work ? wline('Fixed costs', kr(x.cover), '', 'sum') : ''}</section>${x.work ? say('The production staff are paid the same whatever they make. The more they make, the more of their wages is in the shoes, and the less is left here.') : ''}
    <h3>Known only when ${m} is closed</h3><section class="pan list">${Up.later(s).map(([t, w]) => `<div class="row"><span class="t">${t}<small>${w}</small></span></div>`).join('')}</section>${lastOne}${done}`);
  const change = direct ? '' : `<section class="pan list">${row({ a: 'edit', id: 'make', t: buys() ? 'Change the order' : 'Change the number of pairs', v: pcsOf(s.plan.make) })}</section>`;
  if (kind === 'vary') return open(`${head('This month\u2019s pairs', kr(x.vary), `What you spend on the pairs you ${buys() ? 'order' : 'make'} in ${m}, sold or not. In the result a pair is a cost when it is sold`)}<section class="pan list">${x.made.rows.map(([t, n, p]) => wline(esc(t), kr(Math.round(n * p)), `${pcsOf(n)} at ${kr(p)}`)).join('') || wline(direct ? 'The supplier sends each pair' : buys() ? 'Nothing ordered' : 'Nothing to make', '0 kr', direct ? 'You pay when it is sold' : '')}</section>${byOffer() ? say(byOffer()) : ''}${change}${buys() ? '' : say('The production staff have the same wages however many pairs they make, so they aren\u2019t counted here.')}${lastOne}${done}`);
  if (kind === 'pair') { const old = s.units ? wline('In stock already', kr(s.b.inventory), `${pcsOf(s.units)} at ${kr(Math.round(s.b.inventory / s.units))}`) : '', now = x.now[0] ? wline(`${buys() ? 'Ordered' : 'Material'} this month`, kr(Math.round(x.now[1])), pcsOf(x.now[0])) : '', all = s.b.inventory + Math.round(x.now[1]) + x.work;
    return open(`${head('What a pair costs', kr(x.each), direct ? 'What the supplier takes for a pair, without sending it' : 'The average for the pairs you can sell this month. It is a cost when a pair is sold')}${direct || !x.have ? '' : `<section class="pan list">${old}${now}${x.work ? wline('Staff time in them', kr(x.work), 'The wages for the time it takes to make them') : ''}${wline('All the pairs', kr(all), pcsOf(x.have), 'sum')}${wline('For a pair', kr(x.each), `${kr(all)} \u00f7 ${fmt(x.have)}`, 'sum')}</section>`}${direct ? '' : `<section class="pan list">${row({ a: 'planpart', id: 'vary', t: 'This month\u2019s pairs', sub: 'What you spend on them, sold or not', v: kr(x.vary) })}</section>`}${change}${lastOne}${done}`); }
  const y = Price.even(s), sent = Math.round(y.price) - x.gets, each = `<h3>For each pair</h3><section class="pan list">${wline('Average price', kr(Math.round(y.price)), last() ? 'As you have sold lately: online, to shops and in other countries' : 'If you sell online')}${sent ? wline('Delivery', less(sent)) : ''}${wline('A pair brings in', kr(x.gets), '', 'sum')}${row({ a: 'planpart', id: 'pair', t: 'It costs', v: less(x.each) })}${wline('Left', signs(x.left), '', 'sum')}</section>`, rest = x.cover - x.gives;
  if (kind === 'gets') return open(`${head('What a pair brings in', kr(x.gets), 'The average price, when the pair has been sent')}${each}${lastOne}${done}`);
  open(`${head('How many to sell', x.need === null ? 'None' : pcsOf(x.need), x.need === null ? 'A pair costs more than it brings in, so each one you sell makes the loss larger' : 'Sell this many and the month doesn\u2019t run at a loss')}${each}
    <h3>How many it takes</h3><section class="pan list">${row({ a: 'planpart', id: 'fixed', t: 'Fixed costs', v: kr(x.cover) })}${x.big ? wline('Left from the large order', `${x.gives < 0 ? '+' : '\u2212'}${kr(Math.abs(x.gives))}`, `${pcsOf(x.big)} at ${kr(x.bigPrice)}, and they cost ${kr(x.each)}`) : ''}${x.need === null ? '' : `${wline('Divided by what is left for a pair', kr(x.left), x.big ? `${kr(rest)} \u00f7 ${kr(x.left)}, and the ${pcsOf(x.big)} in the large order` : '')}${wline('Sell at least', pcsOf(x.need), `Then the result is ${kr((x.need - x.big) * x.left - rest)} before tax, and each pair more adds ${kr(x.left)}`, 'sum')}`}</section>
    ${last() ? `<h3>To compare with</h3><section class="pan list">${row({ a: 'closes', t: 'Earlier closes', sub: 'Orders, sales and costs', v: `${fmt(Va.closed(last()).orders)} orders in ${mlabel(last().m)}` })}</section>` : ''}
    <section class="pan list">${row({ a: 'tool', id: 'costs', t: 'Break-even and costs for a pair', sub: 'In the pricing tools' })}</section>${lastOne}${done}`);
}
/* Everything needed to do the sums by hand: per pair, per month, capacity, season and what has happened so far. */
function numbersSheet() {
  const line = (t, v, sub) => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`, h = s.history.slice(-12).reverse();
  open(`${title('Your numbers')}
    <h3>Price and variable costs per pair</h3><section class="pan list">${line('Price online', kr(E.shelfPrice(s)), s.plan.promo === 'none' ? '' : E.promo(s).back ? `${kr(E.againPrice(s))} for those who have bought before` : 'With the promotion')}${line('Price to shops', kr(Math.round(s.plan.price * C.wholesaleShare)))}${line(buys() ? 'From the supplier' : 'Material', kr(E.materialCost(s)), `${buys() ? 'Freight and customs included. ' : ''}${E.bulkCut(s) >= 0.005 ? `${Math.round(E.bulkCut(s) * 100)}% cheaper, as you ${buys() ? 'buy' : 'make'} ${fmt(Math.round(E.volume(s)))} a month` : `Gets cheaper above ${fmt(C.volume.from)} pairs a month, most for a basic shoe`}`)}${line('Delivery', kr(S.choice(s, 'delivery').cost), 'Only pairs sold online')}</section>
    <h3>Fixed costs a month</h3><section class="pan list">${upcoming()}<div class="row sum"><span class="t">Together</span><span class="a">${kr(Up.settled(s))}</span></div></section>
    <h3>Capacity</h3><section class="pan list">${line('Storage', fmt(E.storage(s)), `Pairs. Room for ${fmt(E.space(s))} more now`)}${buys() ? '' : line('Staff can make', fmt(s.workers * E.output(s)), `${s.workers} people, ${E.output(s)} pairs each`)}${buys() ? '' : line('Lines have room for', fmt(s.lines * C.line.capacity))}${line('In stock', fmt(s.units))}${line('Shops that sell your shoes', Math.round(s.retailers))}</section>
    <h3>The season for ${C.product}</h3><section class="pan"><p class="mut sm" id="sn-t"></p><div class="chart" id="sn-c"></div></section>${say('100 is an average month in the trade. It is how the year usually looks, whatever you do. Shops order about a month ahead. Ads cost most in November and December, when everyone advertises, and least in January.')}<section class="pan list icons">${row({ a: 'economy', icon: 'bars', t: 'The economy', v: s.eco.hist.at(-1).mood })}</section>
    ${h.length ? `<h3>So far</h3><div class="cols bcols"><span></span><span>Ordered</span><span>Sold</span></div><section class="pan list">${h.map(x => `<div class="row"><span class="t">${E.monthName(x.m)}<small>${kr(x.price)}${x.promo && x.promo !== 'none' ? ', promotion' : ''}</small></span><span class="a">${fmt(x.want)}</span><span class="bd">${fmt(x.sold)}</span></div>`).join('')}</section>` : ''}
    ${s.estimate && s.month <= 12 ? `<h3>Your first budget</h3><section class="pan list">${row({ a: 'estimate', t: 'Your estimate', sub: 'The calculation behind your price, and how it went', v: `${fmt(s.estimate.online + s.estimate.shops)} pairs` })}</section>` : ''}
    <h3>Useful sums</h3><section class="pan"><p>Contribution per pair = price \u2212 variable costs (${buys() ? 'the supplier\u2019s price' : 'material'} and delivery)</p><p style="margin-top:8px">Break-even in pairs = fixed costs \u00f7 contribution per pair</p></section><section class="pan list">${row({ a: 'tool', id: 'goal', t: 'Break-even and price', sub: 'In the pricing tools' })}</section>`);
  const top = C.season.reduce((a, x) => a + x, 0) / 12;
  chart($('sn-c'), { type: 'bar', data: C.season.map((y, i) => ({ x: mlabel(i), y: y / top * 100 })), label: 'Season', axis: v => Math.round(v), onPick: i => { const k = i ?? s.month % 12; slot('sn-t', `${E.monthName(k)}: ${Math.round(C.season[k] / top * 100)}`); } });
}

/* ---------- Areas on Home: one bar for each part of the company. It opens in place, with the decisions inside ---------- */
/* The number that was chosen, while less than that fits. */
const putOff = () => s.plan.wish ? ` Goes up to ${fmt(s.plan.wish)} when there is room.` : '';
const lowest = () => E.least(s) ? `${fmt(E.least(s))} at least` : '0';
const makeStep = () => E.capacity(s) < 200 || E.capacity(s) % 10 ? 1 : 10;
// People and lines belong together: every line has places for so many
const leaving = () => (s.plan.cut ? Math.max(0, Math.min(s.plan.cut, s.workers) - s.plan.workers) : 0), some = n => (n > 1 ? `${n} people` : 'one person'), lineCount = () => s.lines + s.plan.lines, lineWord = () => `${lineCount()} ${lineCount() === 1 ? 'line' : 'lines'}`;
const placesText = () => { const n = E.seats(s), v = s.plan.workers; return v > n ? `${v} people on ${lineWord()} with ${n} places. They can stay, but nobody more fits` : v === n ? `${v} people fill all ${lineWord()}. More people take another line` : `${v === 1 ? 'One person runs' : `${v} people run`} ${Math.ceil(v / C.line.seats)} of ${lineWord()}. It takes ${n} to run all`; };
const canMake = () => Math.min(lineCount() * C.line.capacity, s.plan.workers * E.output(s));
const leaveText = () => leaving() ? ` ${leaving() > 1 ? `${leaving()} people no longer have` : 'One person no longer has'} a place and ${leaving() > 1 ? 'get' : 'gets'} notice. ${E.goWhen(St.outlook(s, 'workers').fresh)}` : '';
/* After buying a line: the people for it in the same step, with what it all costs. */
const fillRow = () => { const n = E.crew(s) - s.plan.workers; if (s.plan.place !== 'factory' || s.plan.lines <= 0 || n <= 0) return ''; const now = E.linesCost(s, s.plan.lines), month = n * Pay.worker(s);
  return `<button class="row fillup" data-a="fill"><span class="tile">${ic('people')}</span><span class="t">Hire ${some(n)} to run ${s.plan.lines > 1 ? 'them' : 'it'}<small>${kr(month)} a month. With the ${s.plan.lines > 1 ? 'lines' : 'line'}: ${kr(now)} now and ${kr(month + s.plan.lines * E.lineRent(s))} a month</small></span>${ic('plus')}</button>`; };
const paintCrew = () => {
  document.querySelectorAll('[data-fill]').forEach(e => { const t = fillRow(); if (e._t !== t) { e._t = t; e.innerHTML = t; } e.hidden = !t; });
  document.querySelectorAll('[data-go]').forEach(e => { const t = goRows(e.dataset.go); if (e._t !== t) { e._t = t; e.innerHTML = t; } });
  const off = { 'workers1': s.plan.workers >= E.seats(s), 'workers-1': s.plan.workers <= 0, 'lines1': s.plan.lines >= Math.min(10, E.MOST_LINES - s.lines), 'lines-1': lineCount() <= 1 };
  document.querySelectorAll('[data-a=nudge]').forEach(e => { const v = off[e.dataset.id + e.dataset.v]; if (v !== undefined) e.disabled = v; });
};
// Why no more lines can be bought right now
const lineStop = () => s.lines + Math.max(0, s.plan.lines) >= E.MOST_LINES ? ` ${E.MOST_LINES} lines is the most one company can run, ${C.hall.most} buildings with ${C.hall.lines} in each` : s.plan.lines >= 10 ? ' The supplier delivers 10 lines a month at most' : '';
const onTemp = k => { const n = St.temps(s, k); return n ? `, ${n} on contract for ${kr(Pay.temp(St.one(s, k)))}` : ''; };
// Who gets notice, who is on notice already, and who starts
const goText = (k, none = 'Changes start next month') => { const o = St.outlook(s, k), n = l => l.reduce((a, g) => a + g.n, 0), f = n(o.fresh), b = n(o.before);
  return [f && `${f > 1 ? `${f} get` : 'One gets'} notice when you close ${E.monthName(s.month)}. ${E.goWhen(o.fresh)}`, b && `${b} on notice already. ${E.goWhen(o.before)}`, o.back && `${o.back} on notice ${o.back > 1 ? 'stay' : 'stays'} after all`, o.ended && `${o.ended} on contract ${o.ended > 1 ? 'leave' : 'leaves'} when you close ${E.monthName(s.month)}`, o.temps && `${o.temps} on contract ${o.temps > 1 ? 'start' : 'starts'} ${k === 'service' ? 'now' : `in ${E.monthName(s.month + 1)}`}`, o.hired && `${o.hired} ${o.hired > 1 ? 'start' : 'starts'} ${k === 'service' ? 'now' : `in ${E.monthName(s.month + 1)}`}`].filter(Boolean).join('. ') || none; };
const team0 = k => { const o = St.outlook(s, k); return o.fresh.length + o.before.length; };
/* In the sheet for a team: how many are left, month by month, while anyone is on notice */
const goRows = k => { const now = St.heads(s, k, 0), want = St.target(s, k); if (now <= want && St.staying(s, k) === now || !team0(k)) return ''; const l = [0, 1, 2, 3, 4].map(i => St.heads(s, k, i)), end = l.findIndex((n, i) => l.slice(i).every(x => x === n));
  return `<h3>Month by month</h3><section class="pan list">${l.slice(0, end + 1).map((n, i) => fig(E.monthName(s.month + i), people(n), i && n < l[i - 1] ? `${l[i - 1] - n} fewer after ${E.monthName(s.month + i - 1)}` : i ? '' : 'Working and paid now')).join('')}</section>`; };
const goSay = k => goRows(k) ? '' : ` ${goText(k)}.`;
const goList = k => `<div data-go="${k}"></div>`;
// Where the shoes come from: a supplier, or the company's own lines. Premises for storage belong to the inventory
const ownNext = () => s.plan.place === 'factory', from = () => E.supplier(s), noRoom = () => `The smallest order is ${fmt(from().min)} pairs, and the inventory has room for ${fmt(E.space(s))}`;
const sources = () => { const q = C.qualities.find(x => x.id === s.plan.quality), at = (place, id) => E.pairPrice({ ...s, place, plan: { ...s.plan, supplier: id } }, q);
  return [...C.suppliers.map(x => ({ ...x, cost: at(buys() ? s.place : 'depot', x.id) })), { id: 'own', name: 'Own production', note: `You buy lines at ${kr(E.lineCost(s))} each and hire people to run them. The price is the material for a pair`, cost: at('factory') }]; };
const sourcePicks = () => picks('source', sources(), x => x.id === (ownNext() ? 'own' : s.plan.supplier || 'agent'), x => kr(x.cost));
/* Finished pairs next to the own lines, so that sales go on while the lines and the people are on their way. */
const fillPicks = () => picks('fill', [{ id: 'no', name: 'Only make them yourself', note: 'What the lines and the staff manage' }, ...C.suppliers.map(x => ({ id: x.id, name: x.name, note: `${x.fill}. ${x.min ? `At least ${fmt(x.min)} pairs` : 'Any number of pairs'}, to sell ${x.lead ? 'next month' : 'this month'}` }))], x => x.id === (s.plan.fill || 'no'), x => (x.id === 'no' ? '' : kr(E.fillPrice(s, x.id))));
/* Why fewer are bought than there is room for: the last pairs would cost more than they bring in. */
const fillWhy = () => { if (!E.filler(s) || E.worthwhile(s) === Infinity) return ''; const g = E.gains(s), bad = g.stores.find(x => x.each <= 0); return g.web <= 0 ? `A bought pair costs ${kr(g.cost)} and leaves ${kr(g.web)}, so ${E.worthwhile(s) ? 'you only buy what a store pays enough for' : 'none are bought'}` : g.sells && g.shops <= 0 ? `A bought pair leaves ${kr(g.web)} online but ${kr(g.shops)} in shops, so you only buy for online` : bad ? `A bought pair leaves ${kr(bad.each)} at ${Sh.info(bad.id).name}, so none are bought for them` : ''; };
const fillNote = () => { const f = E.filler(s), n = f ? E.split(s, s.plan.make)[1] : 0, w = fillWhy(); if (w) return w; return buys() ? `This month you order as before. From ${E.monthName(s.month + 1)} this covers what you can\u2019t make` : !f ? `You can make ${fmt(E.makes(s))} pairs this month` : n ? `${fmt(E.split(s, s.plan.make)[0])} made and ${fmt(n)} bought this month` : `You make all of them this month`; };
// Why there are more pairs than the slider can take away: the offer that was accepted this month, and who said yes
const byOffer = () => { const o = s.accepted && s.offer || {}, w = s.took?.m === s.month && s.took.yes ? `your ${E.role(s, s.took.who).name.toLowerCase()}` : 'you'; return E.least(s) ? `At least ${pcsOf(E.least(s))} this month, because ${w} took a supplier discount with a smallest order. ` : o.id === 'surplus' ? `${pcsOf(o.units)} more come from the leftover lot ${w} said yes to, ${kr(o.units * o.price)} paid now. ` : ''; };
const makeCost = () => { const f = E.filler(s), n = f ? E.split(s, s.plan.make)[1] : 0; return n ? `${fmt(s.plan.make - n)} made and ${fmt(n)} bought.${f.lead ? ` The bought ones can be sold from ${E.monthName(s.month + 1)}.` : ''}` : ''; };
const spendSub = () => { const w = makeCost(), t = `${w || (buys() ? 'To the supplier' : 'Material')}${w ? ' ' : ', '}${w ? payWhen()[0].toUpperCase() + payWhen().slice(1) : payWhen()}.${w ? '' : comes()}`; return t; };
const pairsWord = () => (buys() ? 'Pairs to order' : E.filler(s) ? 'Pairs to make and buy' : 'Pairs to make');
const sourceNote = () => ownNext() && buys() ? 'Own production from next month' : !ownNext() && !buys() ? `From next month a supplier makes the shoes. ${saleText()}. ${goText('workers', 'Nobody works in production')}` : buys() ? 'Price for a pair, freight and customs included' : 'Your own lines and staff';
const payWhen = () => E.bought(s).materials.prepay ? 'paid now as part of the discount' : buys() && !from().credit ? 'paid when you order' : `paid in ${E.monthName(s.month + 1)}`, comes = () => buys() && from().lead ? ` The pairs can be sold from ${E.monthName(s.month + 1)}.${s.units ? '' : ` There is nothing in stock to sell in ${E.monthName(s.month)}.`}` : '';
const hall = x => x.id === 'factory' ? 'Factory building' : x.name;
const dropPicks = () => picks('drop', C.drops, x => x.id === (s.plan.drop || 'none'), x => (x.id === 'none' ? '' : kr(E.dropPrice(s) + E.dropSend(s))));
const dropNote = () => 'The price is for a pair sent to the customer, postage included';
const rentWord = x => x.rent ? kr(x.rent) : 'Free';
const homes = () => E.places(s).filter(x => x.id !== 'factory' || ownNext()).map(x => ({ ...x, name: hall(x) }));
// One decision in an open bar: v is the figure, n the note under the name, c the control. Only v and n are painted again while you change it.
const CTL = {
  make: { t: () => pairsWord(), v: () => fmt(s.plan.make), n: () => byOffer() + (!E.space(s) ? s.plan.wish ? `Nothing more fits.${putOff()}` : 'Nothing more fits. Sell some pairs, or change premises under Inventory' : !E.capacity(s) && buys() ? noRoom() : `The inventory has room for ${fmt(E.space(s))}.${putOff()}`),
    c: () => slider('make', E.least(s), E.capacity(s), makeStep(), s.plan.make, lowest(), `${fmt(E.capacity(s))} at most`) + (E.drop(s) === 'all' ? '' : `<button class="row flw" data-a="planpart" data-id="vary"><span class="t">What these pairs cost<small id="mk-when">${spendSub()}</small></span><span class="a" id="mk-cost">${kr(Up.pairs(s).v)}</span>${ic('go', 'go')}</button>`) + (byOffer() && s.mail?.some(x => Mail.open(s, x)) ? row({ a: 'mail', id: s.mail.find(x => Mail.open(s, x)).id, c: 'flw', t: 'The offer', sub: 'What was agreed. You can still say no' }) : '') + (E.has(s, 'production') ? pairsBy('h-follow', 'row flw') : '') },
  source: { t: () => 'Where the shoes come from', v: () => '', n: () => sourceNote(), c: () => sourcePicks() },
  fill: { t: () => 'Buy what you can\u2019t make', v: () => '', n: () => fillNote(), c: () => fillPicks() },
  drop: { t: () => 'How online orders are sent', v: () => '', n: () => dropNote(), c: () => dropPicks() },
  workers: { t: () => 'Production staff', v: () => '', n: () => `${placesText()}. ${kr(Pay.worker(s))} a month each, with fees${onTemp('workers')}${goText('workers', '') && `. ${goText('workers')}`}`, side: () => count2('workers', s.plan.workers, 'production staff') },
  lines: { t: () => 'Production lines', v: () => '', n: () => s.plan.lines < 0 ? `${saleText()}${leaveText() && `.${leaveText()}`}` : s.plan.lines ? `You are buying ${s.plan.lines} for ${kr(E.linesCost(s, s.plan.lines))}${lineStop() && `.${lineStop()}`}` : `${lineWord()} ${lineCount() === 1 ? 'takes' : 'take'} ${E.seats(s)} people, ${C.line.seats} each. ${C.line.capacity} pairs a month each.${lineStop() || ` A new one costs ${kr(E.lineCost(s))}`}`, c: () => '<div data-fill hidden></div>', side: () => count2('lines', s.lines + s.plan.lines, 'production lines') },
  place: { t: () => 'Premises', v: () => '', n: () => s.plan.place === s.place ? `Rent a month, and ${kr(here().admin)} for bookkeeping` : `${E.placeOf(s.plan).name} from next month. ${s.plan.place === 'factory' ? `A production line costs ${kr(E.lineCost(s))}` : !buys() ? `${saleText()}. ${goText('workers', 'Nobody works in production')}` : C.move[s.plan.place] ? `Moving costs ${kr(C.move[s.plan.place])}` : 'No place for staff'}`, c: () => picks('place', homes(), x => x.id === s.plan.place, x => rentWord(x)) },
  quality: { t: () => buys() ? 'Quality' : 'Material', v: () => '', n: () => `${costWhy() || 'Price a pair'}. Customers believe in a better one after some months`, c: () => picks('quality', C.qualities, x => x.id === s.plan.quality, x => kr(E.pairPrice(s, x))) },
  model: { t: () => '', v: () => '', n: () => '', c: () => `<button class="row flw" role="checkbox" aria-checked="${s.plan.model || !!s.model}" data-a="model" ${s.model ? 'disabled' : ''}>${ck()}<span class="t">${s.model ? `New model ready in ${s.model} ${s.model > 1 ? 'months' : 'month'}` : buys() ? 'Pick a new model' : 'Design a new model'}<small>${C.model.months} months, ${kr(E.modelCost(s) / C.model.months)} a month. Interest in the current one is ${Math.round(s.fresh * 100)}, where 100 is ordinary</small></span></button>` },
  price: { t: () => 'Price', v: () => kr(s.plan.price), n: () => `${s.place === 'home' ? '' : `Shops pay ${kr(s.plan.price * C.wholesaleShare)}. `}${usualText() || 'Applies when you close the month'}`, c: () => slider('price', C.price.min, E.topPrice(s), C.price.step, s.plan.price, C.price.min + ' kr', fmt(E.topPrice(s)) + ' kr') },
  promo: { t: () => 'Promotion', v: () => '', n: () => s.plan.promo === 'none' ? 'Lowers the online price this month' : E.promo(s).back ? `Those who have bought before pay ${kr(E.againPrice(s))}` : `The online price is ${kr(E.shelfPrice(s))} this month`, c: () => seg('h-promo', C.promos.map((x, i) => [x.id, ['None', '\u221210%', '\u221225%'][i]]), s.plan.promo, 'Promotion') },
  reps: { t: () => 'Sales team', v: () => '', n: () => `${kr(Pay.rep(s))} a month each${onTemp('reps')}. ${goText('reps')}`, side: () => count2('reps', s.plan.reps, 'sales team') },
  channels: { t: () => 'Ad spend', v: () => kr(adsCost()), n: () => `${last() ? last().aware : Math.round(s.awareness)} of 100 people in your market know the brand${last()?.wholesale ? '. The more who do, the more the shops sell, and that isn\u2019t in the orders from clicks' : ''}`, c: () => adRows(E.has(s, 'marketing')) },
  loan: { t: () => 'Bank loan in all', v: () => kr(s.b.loan + s.plan.loan), n: () => `${loanWord()} Interest about ${kr((s.b.loan + s.plan.loan) * E.rate(s) / 12)} a month`, c: () => { const top = Math.max(s.b.loan, E.loanLimit(s)); return slider('loan', 0, top, 10000, s.b.loan + s.plan.loan, '0', kr(top)); } },
};
const bosses = () => C.managers.map(x => E.role(s, x.id));
// Who sets the number of pairs. The production manager does it from last month's orders, until you take over. Without one you do it yourself.
const pairsWhy = () => { const h = last(), e = E.expected(s), all = h && Math.round(e * (1 + E.extra(s) / 100)) - s.units; return h ? `${Dm.told(s) ? `The demand report points to about ${fmt(e)} orders in ${E.monthName(s.month)}` : `${fmt(h.want)} ordered in ${E.monthName(h.m)}. With the usual season${Math.abs(Pn.shifts(s).all - 1) >= 0.01 ? ' and your plans' : ''} that makes about ${fmt(e)} in ${E.monthName(s.month)}`}, plus ${E.extra(s)}% safety stock, less ${fmt(s.units)} in stock${all > E.capacity(s) ? `. ${buys() ? 'There is only room for' : 'You can only make'} ${fmt(E.capacity(s))}` : ''}` : 'From last month\u2019s orders'; };
const LIMITED = { storage: 'the storage is full then', staff: 'the staff can\u2019t make more', lines: 'the lines can\u2019t make more' };
// The safety stock as it turns out this month: all of it, or what the limit leaves
const safety = () => { if (!E.has(s, 'production')) return 'Needs a manager'; if (!s.plan.follow) return 'Not used, you set the pairs'; if (!last()) return 'Starts when the first month is closed'; const o = Pn.order(s); return !o.limit ? `${fmt(o.need - Math.round(o.want))} pairs on top of the orders expected in ${E.monthName(s.month)}` : `${o.kept >= 0 ? `Only ${o.kept}% fits` : 'Nothing is left of it'} in ${E.monthName(s.month)}: ${LIMITED[o.limit]}`; };
const planned = () => { const x = Pn.shifts(s), p = v => `${Math.abs(Math.round(v * 100))}% ${v > 0 ? 'more' : 'fewer'}`, l = [['shoe', 'the new shoe'], ['ads', 'the ads you plan'], ['price', 'the new price'], ['promo', 'the promotion'], ['trend', 'the growth']].filter(([k]) => Math.abs(x[k]) >= 0.01).map(([k, n]) => `${p(x[k])} for ${k === 'promo' && s.plan.promo === 'none' ? 'the end of the promotion' : n}`); return l.length ? ` It counts on ${listed(l)}.` : ''; };
const pairsNote = () => E.has(s, 'production') ? s.plan.follow ? pairsWhy() : 'You set the number yourself' : s.plan.managers.production ? 'Starts next month and then sets the number of pairs' : `You set the number yourself each month. A manager can do it from last month\u2019s orders${s.plan.place === 'home' ? ', but needs a small warehouse' : ''}`;
const pairsBy = (id, c) => {
  const x = E.role(s, 'production'), t = n => `<span class="t">${n}<small id="${id}-n">${pairsNote()}</small></span>`;
  return E.has(s, 'production') ? `<button class="${c}" role="checkbox" id="${id}" aria-checked="${!!s.plan.follow}" data-a="follow">${ck()}${t(`${x.name} decides`)}</button>`
    : `<button class="${c}" id="${id}" data-a="boss" data-id="production">${t(x.name)}${ic('go', 'go')}</button>`;
};
const costNow = () => { const x = E.equity(s) > 0 && Cap.at(s, s.b.loan); return x ? pctf(x.total * 100) : '\u2013'; };
const slider = (key, min, max, step, val, a, b) => `<input type="range" id="h-r-${key}" data-k="${key}" aria-label="${CTL[key].t()}" min="${min}" max="${max}" step="${step}" value="${val}"><div class="ends"><span>${a}</span><span>${b}</span></div>`;
const count2 = (k, v, name) => `<span class="cnt"><button class="round" data-a="nudge" data-id="${k}" data-v="-1" aria-label="Fewer, ${name}">${ic('minus')}</button><b id="h-c-${k}" aria-live="polite">${v}</b><button class="round" data-a="nudge" data-id="${k}" data-v="1" aria-label="More, ${name}">${ic('plus')}</button></span>`;
const adsCost = () => Ads.total(s.plan.ads);
/* Ad spend: a slider for each channel. Under it is what the channel gave in the last closed month. */
const perKr = v => (v === null ? '\u2013' : v.toFixed(v < 9.95 ? 1 : 0) + NB + 'kr');
// Averages are weighed: all sales divided by all spend, so a small month doesn't count as much as a large one
const adMonths = n => s.history.slice(-n).filter(x => x.ads), adSpan = n => (n === 1 ? E.monthName(last().m) : `Last ${n} months`);
const adNote = c => { const l = adMonths(3), h = Ads.sum(l, c.id), own = l.flatMap(x => x.ads.filter(y => y.id === c.id && y.more !== undefined)); if (own.length) return `${adSpan(l.length)}: about ${fmt(Math.round(own.reduce((a, y) => a + y.more, 0) / l.length))} more pairs a month`; return h.clicks ? `${adSpan(l.length)}: ${perKr(h.roas)} in sales per krona, ${fmt(h.orders / l.length)} orders a month` : c.note; };
const adTop = () => Math.min(950000, Math.max(400000, Math.ceil(Math.max(s.plan.adTotal || 0, Ads.total(s.plan.ads)) * 1.5 / 50000) * 50000));
const adsWho = () => E.has(s, 'marketing') ? s.plan.adsBy ? 'Puts the money where the next krona gives the most, judged by the last three months' : 'You divide the money yourself' : s.plan.managers.marketing ? 'Starts next month and then divides the budget' : `You divide the money yourself. A manager can do it from past results${s.plan.place === 'home' ? ', but needs a small warehouse' : ''}`;
const adsBy = () => { const t = n => `<span class="t">${n}<small>${adsWho()}</small></span>`;
  return E.has(s, 'marketing') ? `<button class="row posts" role="checkbox" aria-checked="${!!s.plan.adsBy}" data-a="adsby">${ck()}${t('Marketing manager decides')}</button>` : `<button class="row posts" data-a="boss" data-id="marketing">${t('Marketing manager')}${ic('go', 'go')}</button>`; };
// With the manager in charge you set one figure, and see how it is divided
const adTotalRow = () => `<div class="adr"><div class="ch"><span class="t">Budget a month<small>The manager divides it</small></span><b data-adt></b></div><input type="range" data-adtotal aria-label="Ad budget a month" min="0" max="${adTop()}" step="5000" value="${s.plan.adTotal}"><div class="ends"><span>0</span><span>${kr(adTop())}</span></div></div>${E.channelsFor(s).filter(c => c.cost && s.plan.ads[c.id]).map(c => `<div class="adr thin"><div class="ch"><span class="t">${c.name}<small>${adNote(c)}</small></span><b data-adv="${c.id}"></b></div></div>`).join('')}${adMore()}`;
/* Only what is used has a slider. The rest waits behind one tap, by what it does. */
const GROUPS = [['sell', 'Sells now'], ['known', 'Makes you known'], ['again', 'Those who already buy'], ['shops', 'In the shops']], adOpen = new Set();
const adStop = c => c.of === 'shops' && !Math.round(s.retailers) ? 'No other shops sell your shoes yet' : c.of === 'base' && K.size(s.customers) < 50 ? 'You have too few customers to write to yet' : '';
const adMore = () => { const l = E.channelsFor(s).filter(c => c.cost && !s.plan.ads[c.id] && !adOpen.has(c.id)); return fold(s.plan.adsBy ? 'Not used now' : 'More ways to reach people', GROUPS.map(([g, name]) => { const x = l.filter(c => c.group === g); return x.length ? `<div class="row gh"><span class="t"><small>${name}</small></span></div>${x.map(c => { const no = adStop(c), t = `<span class="t">${c.name}<small>${no || c.note}</small></span>`; return no || s.plan.adsBy ? `<div class="row">${t}</div>` : `<button class="row" data-a="adadd" data-id="${c.id}">${t}<span class="v blue">Add</span></button>`; }).join('')}` : ''; }).join(''), s.plan.adsBy ? 'The manager thinks the money does more elsewhere' : ''); };
const adRows = (by = true) => (by ? adsBy() : '') + (s.plan.adsBy ? adTotalRow() : adSliders());
const adSliders = () => E.channelsFor(s).filter(c => !c.cost || s.plan.ads[c.id] || adOpen.has(c.id)).map(c => c.cost ? `<div class="adr"><div class="ch"><span class="t">${c.name}<small>${adNote(c)}</small></span><b data-adv="${c.id}"></b></div><input type="range" data-ad="${c.id}" aria-label="${c.name}, ad spend a month" min="0" max="${Ads.top(c, s)}" step="${c.step}" value="${s.plan.ads[c.id] || 0}"><div class="ends"><span>0</span><span>${kr(Ads.top(c, s))}</span></div></div>`
  : `<button class="row posts" role="checkbox" aria-checked="${!!s.plan.ads[c.id]}" data-a="ownposts">${ck()}<span class="t">${c.name}<small>${c.note}</small></span></button>`).join('') + adMore();
/* The large campaigns: decided once, and then they work by themselves. */
const campWord = () => { const on = Cam.list(s).filter(x => Cam.now(s, x.id)), p = Object.keys(s.plan.camps || {}); return p.length ? `${p.map(id => Cam.of(id).name).join(', ')} when the month ends` : on.length ? on.map(x => Cam.of(x.id).name).join(', ') : C.campaigns.every(c => Cam.stop(s, c.id)) ? 'For larger companies' : 'TV, a sponsorship or a shoe made together'; };
const campV = () => (Cam.planned(s) ? kr(Cam.planned(s)) : Cam.fees(s) ? kr(Cam.fees(s)) : '');
const campSheet = () => { const then = Cam.list(s).filter(x => x.start <= s.month).slice(-4).reverse(), at = m => s.history.find(h => h.m === m);
  return `<section class="pan list" style="--in:54px">${C.campaigns.map(c => { const on = Cam.now(s, c.id), no = !on && Cam.stop(s, c.id), yes = !!s.plan.camps?.[c.id], cost = `${kr(Cam.cost(s, c.id))}${c.monthly ? ` a month for ${c.n} months` : ''}`; return on ? `<div class="row"><span class="t">${c.name}<small>${on.start > s.month ? `Being prepared. People see it from ${E.dated(on.start)}` : `Runs until ${E.dated(on.start + on.n - 1)}${c.monthly ? `, ${kr(on.fee)} a month` : ''}`}</small></span><span class="v blue">${on.start > s.month ? 'Soon' : 'On'}</span></div>` : `<button class="row" role="checkbox" aria-checked="${yes}" data-a="camp" data-id="${c.id}" ${no ? 'disabled' : ''}>${ck()}<span class="t">${c.name}<small>${no || `${c.note}. ${cost}`}</small></span></button>`; }).join('')}</section>
    ${then.length ? `<h3>What happened</h3><section class="pan list">${then.map(x => { const a = at(x.start - 1), b = at(Math.min(x.start + x.n - 1, s.month - 1)); return `<div class="row"><span class="t">${Cam.of(x.id).name}, ${E.dated(x.start)}<small>${a && b ? `${a.aware} of 100 knew the brand before, and ${b.aware} ${s.month >= x.start + x.n ? 'when it ended' : 'now'}. Reputation ${a.brand} then and ${b.brand} ${s.month >= x.start + x.n ? 'after' : 'now'}` : 'Too early to say'}</small></span></div>`; }).join('')}</section>` : ''}
    <section class="pan list">${fold('How they work', `<div class="row"><span class="t">TV and streaming<small>Seen the month after, by nearly everyone at once. It fades a little every month and is mostly gone after nine.</small></span></div><div class="row"><span class="t">Sponsor an athlete<small>A contract you can\u2019t leave. If they win you win, and if they end up in the papers for something else, your name is there too.</small></span></div><div class="row"><span class="t">A shoe made together<small>Takes three months to make and is talked about for a couple of months. About one in four gets no attention at all.</small></span></div>`)}</section>${say('Most of what they give comes later, and as people who know the brand. Nobody can count it in clicks.')}`; };
const paintAds = () => {
  document.querySelectorAll('[data-ad]').forEach(e => { const v = s.plan.ads[e.dataset.ad] || 0; if (+e.value !== v) e.value = v; e.style.setProperty('--p', v / e.max * 100 + '%'); e.setAttribute('aria-valuetext', kr(v)); });
  document.querySelectorAll('[data-adv]').forEach(e => { const v = s.plan.ads[e.dataset.adv] || 0, t = kr(v); if (e.textContent === t) return; e.textContent = t; const end = e.closest('.adr')?.querySelector('.ends span:last-child'), top = Ads.top(Ads.find(e.dataset.adv), s); if (end) end.textContent = v >= top ? 'The most. More would reach the same people' : kr(top); });
  document.querySelectorAll('[data-adtotal]').forEach(e => { const v = s.plan.adTotal || 0; if (+e.value !== v) e.value = v; e.style.setProperty('--p', v / e.max * 100 + '%'); e.setAttribute('aria-valuetext', kr(v)); });
  document.querySelectorAll('[data-adt]').forEach(e => { const t = kr(s.plan.adTotal || 0); if (e.textContent !== t) e.textContent = t; });
  slot('ad-sum', kr(adsCost()));
};
/* More than a fourth of the orders couldn't be delivered. */
const ranOut = h => !!h && Mk.all(h).missed > Math.max(5, Mk.all(h).want * 0.25);
// v is the key figure on the closed bar. rows are figures that open their history.
const AREAS = {
  production: { get name() { return buys() ? 'Purchasing' : 'Production'; }, get icon() { return buys() ? 'truck' : 'factory'; }, v: () => E.drop(s) === 'all' && !s.plan.make ? 'Direct' : `${fmt(s.plan.make)} pairs`, sub: () => s.notice === 'follow' ? 'You set the number again' : E.drop(s) === 'all' ? 'Sent by the supplier' : buys() ? from().lead && s.plan.make ? `To sell from ${E.monthName(s.month + 1)}` : from().name : E.filler(s) && s.plan.make > E.makes(s) ? `${fmt(E.split(s, s.plan.make)[1])} of them bought` : `Can make ${fmt(E.makes(s))}`,
    ctl: () => ['make', 'source', ...(buys() ? ['drop'] : []), ...(ownNext() ? ['fill'] : []), ...(ownNext() ? ['lines', 'workers'] : [])], rows: () => [['use', buys() ? 'Ordered last month' : 'Made last month', last() ? fmt(last().made) : '\u2013', last() ? last().bought ? `${fmt(last().bought)} of them bought` : `In ${E.monthName(last().m)}` : 'After the first month']] },
  product: { name: 'Product', icon: 'layers', v: () => E.quality(s).name, sub: () => s.model ? Ch.rest(s) ? 'The change is half done' : `New one in ${s.model} ${s.model > 1 ? 'months' : 'month'}` : Ch.rest(s) ? 'The change is half done' : s.plan.model ? 'New one on its way' : `${kr(E.materialCost(s))} a pair${costMove(', ')}`, ctl: () => ['quality', 'model'], rows: () => { const n = Ch.age(s); return n === null || n >= 12 ? [] : [['change', `The change to ${shoeName(s.shift.to).toLowerCase()}`, '', Ch.rest(s) ? 'Something is left to do' : 'How it goes against the plan', 'shift']]; } },
  sales: { name: 'Sales', icon: 'bag', v: () => last() ? `${short2(last().pl.revenue)} kr<small>${(x => (x?.pl.revenue && last().sold ? `${dl(last().pl.revenue, x.pl.revenue)}<span class="wide"> on ${x.m === last().m - 12 ? 'last year' : E.monthName(x.m)}</span>` : `in ${E.monthName(last().m)}`))((b => b.year || b.month)(Dl.before(s.history, last())))}</small>` : 'None yet', sub: () => ranOut(last()) ? `${fmt(Mk.all(last()).missed)} missed` : `${kr(s.plan.price)}${s.plan.promo === 'none' ? ' a pair' : `, ${['', '\u221210%', '\u221225%'][C.promos.findIndex(x => x.id === s.plan.promo)]}`}`,
    ctl: () => ['price', 'promo', ...(s.plan.place === 'home' ? [] : ['reps'])], rows: () => [['sold', 'Pairs sold', last() ? fmt(last().sold) : '\u2013', last() ? `${fmt(last().online)} online, ${fmt(last().sold - last().online)} to shops` : 'After the first month'], ['supply', 'Supply and demand', marketState(), last() ? `${fmt(Eco.balance(last()).demand)} ordered, ${fmt(Eco.balance(last()).supply)} to sell` : 'After the first month'], ['', 'Stores', storesV(), storesWord(), 'stores'], ['volume', 'Demand over time', '', s.history.length > 2 ? `${fmt(avg3(demandLine(), Math.min(60, s.history.length) - 1))} pairs a month on average, 3 months` : 'Month by month, with the economy'], ['price', 'Pricing tools', '', last() ? priceWord() : 'Demand, costs and what is left', 'tool'], ['customers', 'Customer base', fmt(K.size(s.customers)), last()?.base === undefined ? 'People who may come back' : `${fmt(last().again)} came back in ${E.monthName(last().m)}`]] },
  marketing: { name: 'Marketing', icon: 'horn', v: () => kr(adsCost()), sub: () => { const h = last()?.ads && Ads.sum([last()]); return ranOut(last()) && !h?.orders ? `Nothing to sell` : h?.clicks ? `${fmt(h.orders)} ${h.orders === 1 ? 'order' : 'orders'} from clicks` : s.history.length ? `Reputation ${Math.round(s.brand)}` : 'Not known yet'; }, ctl: () => ['channels'], rows: () => [...(last() ? [['ads', 'Results from the ads', perKr(Ads.sum(adMonths(3)).roas), `Sales for each krona of ads${adMonths(3).length > 1 ? `, average of ${adMonths(3).length} months` : ''}`]] : []), ...(E.has(s, 'marketing') && last() ? [['adtips', 'Your marketing manager\u2019s view', '', Adv.adBudget(s)?.title || tipsNow()[0]?.t || 'Nothing stands out']] : []), ...(C.campaigns.some(c => Cam.now(s, c.id) || !Cam.stop(s, c.id)) ? [['camps', 'Large campaigns', campV(), campWord(), 'edit']] : []), ['brand', 'Reputation', Math.round(s.brand), 'Out of 100'], ...(s.rd ? [] : [['research', 'R&D', Lab.monthly(s) ? kr(Lab.monthly(s)) : '', 'Customers, competitors and improvements', 'edit']])] },
  management: { name: 'Management', icon: 'people', v: () => `${count(s.plan.managers) + helpers('plan').length} hired`, sub: () => (l => (l.length > 1 ? `${l[0]} and ${l.length - 1} more` : l[0] || 'You run it yourself'))([...C.managers.filter(x => s.plan.managers[x.id]).map(x => E.role(s, x.id).name), ...helpers('plan').map(k => HELPER[k].info().name)]), ctl: () => [], rows: () => [...C.managers.filter(x => employed(x.id)).map(x => [x.id, E.role(s, x.id).name, '', E.has(s, x.id) && who(x.id) ? `${esc(who(x.id).name)}. ${bossState(x.id)}` : bossState(x.id), 'boss']), ...helpers().map(k => [k, HELPER[k].info().name, '', s[k] && s.plan[k] ? `${esc(s[k].name)}. Employed` : helperWord(k), 'helper']), ['raise', 'Pay review', raiseWord(), january() ? `Salaries go up by ${pctf(Pay.raise(s))} from February` : 'Every January', 'edit'], ['bonus', 'Bonus', bonusWord(), bonusNow() ? `${kr(bonusNow())} so far this year` : 'By results, paid in January', 'edit']] },
  money: { name: 'Financing', icon: 'bank', v: () => kr(s.b.loan + s.plan.loan), sub: () => s.plan.loan ? s.plan.loan > 0 ? `${kr(s.plan.loan)} is new` : `${kr(-s.plan.loan)} paid back` : `Limit ${E.loanLimit(s) >= 1e6 ? short(E.loanLimit(s)) + NB + 'kr' : kr(E.loanLimit(s))}`, ctl: () => ['loan'], rows: () => (E.has(s, 'cfo') ? [['capital', 'Debt and equity', costNow(), 'What your money costs. Your CFO\u2019s advice'], ...(last() ? [['cash', 'Spare cash', (x => x.spare > 0 ? kr(x.spare) : 'None')(Cash.advice(s)), 'What your CFO would use it for']] : [])] : []).concat([...(s.plan.place !== 'home' && s.b.receivables > C.credit.small ? [['insure', 'Credit insurance', Cr.insured(s) ? 'Insured' : 'None', `Shops owe you ${kr(s.b.receivables)}`, 'edit']] : []), buyRow()]) },
};
AREAS.abroad = { name: 'Other countries', icon: 'globe', get v() { return () => last()?.abroad ? kr(last().pl.abroad) : ''; }, sub: () => lands().length > 2 ? (n => `${lands().length - n} countries${n ? `, and ${n} on the way` : ''}`)(lands().filter(x => x.wait).length) : lands().map(x => x.wait ? `${Mk.info(x.id).name} opens in ${opensIn(x)}` : Mk.info(x.id).name).join(', ') || `Preparing for ${Mk.info(s.plan.enter).in}`, ctl: () => [],
  rows: () => [...lands().map(x => { const h = last()?.abroad?.find(y => y.id === x.id); return [x.id, Mk.info(x.id).name, h ? kr(h.rev) : '', x.wait ? `Opens in ${opensIn(x)}` : h ? `${fmt(h.sold)} pairs, and ${kr(h.left)} left after its own costs` : 'Open from this month', 'country']; }), ['', 'All countries', '', 'Open another, or compare them', 'markets']] };
// Buying a competitor: planned, done, or open to look at
const stakeWord = () => { const x = s.plan.stake, v = x && De.find(s, x.id); if (!v) return ''; const n = x.to - De.held(s, x.id); return `${n > 0 ? 'Buy' : 'Sell'} ${Math.abs(n)}% of ${M.about(v).name}`; };
const buyWord = () => s.plan.buy ? `You buy ${M.about({ id: s.plan.buy }).name} when the month ends` : s.plan.stake ? `${stakeWord()} when the month ends` : Sa.list(s).length ? Sa.list(s).map(x => `${x.own}% of ${x.name}`).join(', ') : s.deals.length ? `${s.deals.length > 1 ? `You have bought ${s.deals.length}` : `You have bought ${M.about(s.deals[0]).name}`}` : s.plan.place === 'home' ? 'Needs a small warehouse' : 'What their owners want';
const buyCost = () => { const n = De.planned(s) + Sa.planned(s); return n ? kr(Math.abs(n)) : s.b.shares ? kr(s.b.shares) : ''; };
const buyRow = () => ['', 'Companies and shares', buyCost(), buyWord(), 'companies'];
const soldTo = f => `${fmt(f.online)} online, ${fmt(f.shops)} to shops${f.abroad ? `, ${fmt(f.abroad)} abroad` : ''}`;
const itemsOf = () => Stock.items(s), cameIn = f => f.own ? 'Made' : 'Bought';
AREAS.stock = { name: 'Inventory', icon: 'box', v: () => `${fmt(s.units)} ${s.units === 1 ? 'pair' : 'pairs'}`, sub: () => !s.units && ranOut(last()) ? `Ran out in ${E.monthName(last().m)}` : E.space(s) ? `Room for ${fmt(E.space(s))}` : 'Full', ctl: () => ['place'],
  rows: () => itemsOf().flatMap(x => { const f = x.months[x.months.length - 1]; return [...(f ? [['', `In stock when ${E.monthName(f.m)} began`, fmt(f.open)], ['', cameIn(f), '+' + fmt(f.made)], ['', 'Sold', '\u2212' + fmt(f.sold), soldTo(f)], ...(f.missed > 0 ? [['', 'Orders missed', fmt(f.missed), 'There were no pairs left']] : [])] : []), ['stock', x.name, fmt(x.units), f ? 'In stock now. See month by month' : 'In stock now']]; }) };
const lands = () => Mk.list(s), opensIn = x => E.monthName(s.month + x.wait), abroadOn = () => lands().length > 0 || !!s.plan.enter;
/* FP&A and M&A have a bar of their own from the month they start: what they have found, and the pages they look after. */
const labWord = () => { const r = Lab.running(s), p = Lab.planned(s); return r.length ? `${Lab.name(r[0].key)}${r.length > 1 ? ` and ${r.length - 1} more` : ''}` : p.length ? `${Lab.name(p[0])}, next month` : s.rd ? 'No project now' : s.plan.rd ? 'Starts next month' : 'Customers, competitors and improvements'; };
const helpers = of => ['analyst', 'mna', 'rd'].filter(k => of === 'plan' ? s.plan[k] : of === 'now' ? s[k] : s[k] || s.plan[k]), latest = k => (s.mail || []).find(x => (k === 'analyst' ? x.k === 'an' : x.id.endsWith('-' + k)) && x.m >= s[k].start), post = k => { const x = latest(k); return x ? [[x.id, 'The latest email', '', esc(x.s), 'mail']] : []; }, page = k => [k, esc(s[k].name), '', `Your ${HELPER[k].info().name.replace(/^Head/, 'head')}`, 'helper'];
const yearGap = () => { const z = last(); return z ? Fp.gap(s, z.m - z.m % 12, z.m) : null; }, gapWord = () => { const x = yearGap(); return !x ? 'No sales budget yet' : Math.abs(x.d) < Math.max(1000, Math.abs(x.budget) * 0.02) ? 'In line with the budget' : `${short2(Math.abs(Math.round(x.d)))} ${x.d < 0 ? 'below' : 'above'} budget`; };
const netAhead = () => { const x = Fp.ahead(s); return x ? about2(x.y.net) : ''; };
AREAS.fpa = { name: 'FP&A', icon: 'bars', v: () => (x => (x ? `${x} kr<small>12-month profit, likely</small>` : ''))(netAhead()), sub: gapWord, ctl: () => [], rows: () => [['', 'Forecast', '', 'Revenue, profit and cash, 12 months ahead', 'goahead'], ['', 'What if', '', 'Try a price, ads or a weak year', 'whatif'], ...(yearGap() ? [['', 'Budget in steps', '', 'What made the difference this year', 'togap']] : []), ...post('analyst'), page('analyst')] };
let ideas = {}; const dealIdea = () => { const key = [s.month, s.b.cash, s.plan.loan, JSON.stringify(s.shares || 0), s.name].join(); if (ideas.key !== key) { const l = Mn.all(s), x = l.find(y => y.best && y.left >= 0) || l.find(y => y.go === 'sell'); ideas = { key, x: x && { id: x.v.id, name: M.about(x.v).name, word: x.go === 'sell' ? 'Sell' : x.go === 'join' ? 'Buy all of' : `Buy ${x.best.to}% of`, price: x.go === 'sell' ? x.sell.price : x.best.price } }; } return ideas.x; };
AREAS.mna = { name: 'M&A', get icon() { return C.mna.icon; }, v: () => s.b.shares ? `${short2(s.b.shares)} kr<small>in shares</small>` : '', sub: () => (x => (x ? `${x.word} ${x.name}` : 'Nothing worth its price now'))(dealIdea()), ctl: () => [], rows: () => [...(x => (x ? [[x.id, `${x.word} ${x.name}`, `${short2(Math.round(x.price))} kr`, 'What your M&A manager would do', 'deal']] : []))(dealIdea()), ['', 'Companies and shares', '', 'How they compare', 'companies'], ...post('mna'), page('mna')] };
AREAS.rd = { name: 'R&D', icon: 'pen', v: () => `${short2(Lab.monthly(s))} kr<small>a month</small>`, sub: labWord, ctl: () => [], rows: () => [...Lab.running(s).map(x => ['research', Lab.name(x.key), '', left2(x), 'edit']), ...Lab.results(s).slice(-1).map(x => [foundId(x), 'The latest result', '', Lab.tell(s, x).title, 'found']), ['research', 'Projects and results', '', 'What they work on, and what you know', 'edit'], page('rd')] };
const areasNow = () => ['production', 'stock', 'product', 'sales', 'abroad', 'marketing', 'rd', 'management', 'money', 'fpa', 'mna'].filter(k => k !== 'rd' || s.rd).filter(k => k !== 'fpa' || s.analyst).filter(k => k !== 'mna' || s.mna).filter(k => k !== 'abroad' || abroadOn()).filter(k => k !== 'management' || count(s.plan.managers) + count(s.managers) + helpers().length);
/** What is inside a bar. Only worked out when it is open, so that Home is quick to show. */
function areaBody(id, says) {
  const x = AREAS[id];
  const one = k => { const c = CTL[k], t = c.t(); return `<div class="ctl">${t ? `<div class="ch"><span class="t">${t}<small id="h-n-${k}">${c.n()}</small></span>${c.side ? c.side() : `<b id="h-v-${k}">${c.v()}</b>`}</div>` : ''}${c.c?.() || ''}</div>`; };
  return `${says.map(v => `<button class="row adv said" data-a="${v.link[0]}" data-id="${v.link[1]}"><span class="tile">${ic(by(v.who).icon)}</span><span class="t"><small>${by(v.who).name}</small><b class="fb">${v.title}</b><small>${v.text}</small></span>${ic('go', 'go')}</button>`).join('')}${x.ctl().map(one).join('')}${x.rows().map(r => !r[0] && !r[4] ? `<div class="row"><span class="t">${r[1]}${r[3] ? `<small>${r[3]}</small>` : ''}</span><span class="a">${r[2]}</span></div>` : `<button class="row" data-a="${r[4] || 'detail'}" data-id="${r[0]}"><span class="t">${r[1]}<small>${r[3]}</small></span><span class="v">${r[2]}</span>${ic('go', 'go')}</button>`).join('')}`;
}
function areaBar(id, all) {
  const x = AREAS[id], on = ui.areas.has(id), says = Voice.shown(s, id, all), dot = Voice.news(s, id, all).length > 0;
  return `<section class="pan area${on ? ' on' : ''}" id="area-${id}"><button class="row" data-a="area" data-id="${id}" aria-expanded="${on}" aria-controls="ab-${id}"><span class="tile">${ic(x.icon)}${dot ? `<i class="ping" role="img" aria-label="New from your ${by(says[0].who).name}"></i>` : ''}</span><span class="t"><b>${x.name}</b><small id="h-s-${id}">${x.sub()}</small></span><span class="k" id="h-k-${id}">${x.v()}</span>${ic('go', 'go')}</button>
    <div class="fold" id="ab-${id}" ${on ? '' : 'inert'}><div>${on ? areaBody(id, says) : ''}</div></div></section>`;
}
/** Paints figures and notes after a change, and leaves the controls alone so a slider can be dragged. */
function paintAreas() {
  if (tab !== 'home') return; paintCrew(); paintProd(); if ($('mk-cost')) { slot('mk-cost', kr(Up.pairs(s).v)); slot('mk-when', spendSub()); }
  for (const id of areasNow()) {
    const x = AREAS[id]; slot('h-k-' + id, x.v()); slot('h-s-' + id, x.sub());
    for (const k of x.ctl()) { slot('h-v-' + k, CTL[k].v()); slot('h-n-' + k, CTL[k].n()); }
  }
  for (const [k, v] of [['workers', s.plan.workers], ['lines', s.lines + s.plan.lines], ['reps', s.plan.reps]]) slot('h-c-' + k, v);
  for (const [k, v] of [['make', s.plan.make], ['price', s.plan.price], ['loan', s.b.loan + s.plan.loan]]) { const r = $('h-r-' + k); if (!r) continue; if (k === 'make' && (+r.max !== E.capacity(s) || +r.min !== E.least(s))) { r.max = E.capacity(s); r.min = E.least(s); r.step = makeStep(); r.nextElementSibling.firstElementChild.textContent = lowest(); r.nextElementSibling.lastElementChild.textContent = `${fmt(E.capacity(s))} at most`; } if (+r.value !== v) r.value = v; r.style.setProperty('--p', (r.value - r.min) / Math.max(1, r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', CTL[k].v()); }
  if (E.has(s, 'production')) $('h-follow')?.setAttribute('aria-checked', !!s.plan.follow);
  slot('h-follow-n', pairsNote());
}
function openArea(id, on = !ui.areas.has(id)) {
  ui.areas[on ? 'add' : 'delete'](id); const e = $('area-' + id); if (!e) return;
  const all = Voice.voices(s), in_ = $('ab-' + id).firstElementChild; if (on && !in_.childElementCount) { in_.innerHTML = areaBody(id, Voice.shown(s, id, all)); roll(in_); paintAreas(); paintAds(); in_.offsetHeight; }
  Voice.hear(s, id, all); Mail.heard(s); save(); e.querySelector(".ping")?.remove(); // read
  e.classList.toggle('on', on); e.querySelector('[aria-expanded]').setAttribute('aria-expanded', on); $('ab-' + id).inert = !on;
}

const V = {
  home() {
    Mail.heard(s); const all = Voice.voices(s); return `<h1>${E.dated(s.month)}</h1>
    ${bankCard()}${prodCard()}${inboxRow()}${insightView()}
    ${last() || helped() === 'real' ? '' : '<h3>Decisions</h3>'}<div class="areas">${areasNow().map(id => areaBar(id, all)).join('')}</div>
    <p class="mut sm" style="text-align:center" id="kept">${keptText()}</p>`;
  },
  plan() { return planView(); },
  money() { return ui.report === 'budget' ? budgetView() : reportView(); },
  strategy() { return `<h1>Strategy</h1><div class="segs">${seg('org', [['aims', 'Targets'], ['market', 'Market'], ['org', 'Organisation'], ['theory', 'Theory']], ui.page, 'View')}</div>${ui.page === 'theory' ? theoryView() : ui.page === 'org' ? orgView() : ui.page === 'market' ? marketView() : aimsView()}`; },
};
function period(point) {
  const n = s.history.length, at = ui.at ?? n - 1, m = s.history[at].m, year = ui.span === 'year';
  return `<section class="pan" style="padding:6px"><div class="top"><button class="round" data-a="at" data-id="-1" aria-label="Previous month" ${at ? '' : 'disabled'}>${ic('back')}</button>
      <div style="text-align:center"><b>${point ? 'End of ' : year && m % 12 ? 'January to ' : ''}${E.monthName(m)}</b><p class="mut sm">${E.fy(E.yearOf(m))}</p></div>
      <button class="round" data-a="at" data-id="1" aria-label="Next month" ${at < n - 1 ? '' : 'disabled'}>${ic('go')}</button></div></section>
      ${point ? '' : seg('span', [['month', 'Month'], ['year', 'Year to date']], ui.span, 'Period')}`;
}
/* ---------- Reports: one sheet for each, laid out like a page in an annual report ---------- */
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const REPORT = { bs: ['Balance sheet', R.balanceRows, R.balanceNames], pl: ['Income statement', R.PLRows, R.PLNames], cf: ['Cash flow statement', R.cashRows, R.cashNames] };
const upTo = at => s.history.slice(at - s.history[at].m % 12, at + 1);
/* With control over another company there are two sets of reports: your company's, and the group's, where the two are added together. */
const inGroup = () => ui.books === 'group' && Sa.hasGroup(s);
let grouped = {}; const ledger = () => { if (!inGroup()) return s.history; const l = s.history.at(-1); if (grouped.l !== l) grouped = { l, h: Sa.grouped(s.history) }; return grouped.h; };
/** What the sheet shows: the figures, and the column beside them. */
function reportData() {
  const H = ledger(), upTo = at => H.slice(at - H[at].m % 12, at + 1), k = ui.report, n = s.history.length, none = Object.fromEntries([...E.PL, 'revenue', 'gross', 'contribution', 'ebitda', 'ebit', 'pretax', 'net'].map(x => [x, 0]));
  if (!n) return { h: { b: s.b, open: s.b, pl: none, cf: Object.fromEntries(E.CF.map(x => [x, 0])) }, when: k === 'bs' ? 'Opening balance, 1 January' : 'Not closed yet', head: k === 'bs' ? '1 Jan' : E.monthName(0), empty: k !== 'bs' };
  const at = ui.at ?? n - 1, m = s.history[at].m, y = E.yearOf(m), name = E.monthName(m), year = ui.span === 'year';
  if (k === 'bs') { const first = H[at - m % 12]; return { h: R.withYear(H[at], H), old: first && { b: first.open, open: first.open, pl: none, cf: {} }, when: `${DAYS[m % 12]} ${name} ${E.calendar(m)}`, head: `${DAYS[m % 12]} ${mlabel(m)}`, oldHead: '1 Jan', at }; }
  const h = year ? E.sum(upTo(at)) : H[at], before = year ? at - 12 : at - 1;
  return { h, old: k === 'cf' && before >= 0 ? (year ? E.sum(upTo(before)) : H[before]) : null, when: `${year && m % 12 ? 'January to ' : ''}${name} ${E.calendar(m)}`, head: year ? `${E.fy(y)}` : name, oldHead: year ? `${E.fy(y - 1)}` : E.monthName(before), at };
}
/* A link to Reports from somewhere else can be followed back: to the same page, at the same place. */
const leave = () => { if (tab !== 'money') ui.from = { tab, y: scrollY }; }, FROM = { home: 'Home', plan: 'Plan', strategy: 'Strategy' };
const reportTop = () => `${ui.from ? `<button class="bkto" data-a="backto">${ic('back')}${FROM[ui.from.tab]}</button>` : ''}<h1>Reports</h1><div class="segs">${seg('report', [['bs', 'Balance'], ['pl', 'Income'], ['cf', 'Cash flow'], ['budget', 'Budget']], ui.report, 'Report')}</div>`;
/* The rows of a statement. hit: the line that was asked for. */
const reportTable = (d, pl, two, hit) => { const val = (id, v) => (v ? num(id, v) : '\u2013'); return (list, titles, tag = '') => list.map((g, i) => {
    const rows = g.filter(k => d.empty || R.PLSums.has(k) || R.always.has(k) || R.valueOf(d.h, k) || (d.old && R.valueOf(d.old, k)));
    return `<div class="rg">${titles?.[i] ? `<h3>${titles[i]}</h3>` : ''}${rows.map(k => { const v = R.valueOf(d.h, k), sum = R.PLSums.has(k); return `<button class="rl${sum ? ' sum' : ''}${R.grand.has(k) ? ' grand' : ''}${k === hit ? ' hit' : ''}" data-a="line" data-id="${k}"><span>${R.nameOf(k)}</span><b class="${v < 0 && sum ? 'neg' : ''}">${val('r-' + tag + k, v)}</b>${two ? `<i>${pl ? (d.h.pl.revenue ? num('pc-' + k, share(v, d.h.pl.revenue), 'pct') : '\u2013') : val('o-' + tag + k, R.valueOf(d.old, k))}</i>` : ''}</button>`; }).join('')}</div>`; }).join(''); };
function reportView() {
  const [name, groups, names] = REPORT[ui.report], d = reportData(), n = s.history.length, pl = ui.report === 'pl', two = pl || !!d.old;
  const table = reportTable(d, pl, two);
  return `${reportTop()}${Sa.hasGroup(s) ? seg('books', [['own', 'Your company'], ['group', 'The group']], inGroup() ? 'group' : 'own', 'Whose books') : ''}${pl ? trendBox() : ''}
    ${n && ui.report !== 'bs' ? seg('span', [['month', 'Month'], ['year', 'Year to date']], ui.span, 'Period') : ''}
    <section class="rep${two ? ' cmp2' : ''}"><div class="rh"><p>${esc(s.name)}${inGroup() ? ', the group' : ''}</p><h2>${name}</h2><div class="rw"><span>${d.when}</span>${n > 1 ? `<button class="round" data-a="at" data-id="-1" aria-label="Previous month" ${d.at ? '' : 'disabled'}>${ic('back')}</button><button class="round" data-a="at" data-id="1" aria-label="Next month" ${d.at < n - 1 ? '' : 'disabled'}>${ic('go')}</button>` : ''}</div></div>
      <div class="rc"><span>Amounts in kr</span><b>${d.head}</b>${two ? `<i>${pl ? '% of sales' : d.oldHead}</i>` : ''}</div>
      ${table(groups, names)}${ui.report === 'cf' ? `<div class="rn"><h2>Note: operating activities by payment</h2></div>${table(R.paidRows, null, 'n-')}` : ''}
      <p class="rf">${d.empty ? `The figures are filled in when you close ${E.monthName(s.month)}.` : ui.report === 'bs' ? `${s.under && d.at === n - 1 ? `Equity is negative. ${underText()} ` : ''}Total assets equal total equity and liabilities.` : ui.report === 'cf' ? 'Cash at the end is the same figure as in the balance sheet.' : 'Net profit is carried to equity in the balance sheet.'} ${inGroup() ? 'The companies you control are added line by line. ' : ''}Tap a line for an explanation.</p></section>${d.empty || !n || inGroup() ? '' : (ui.report === 'pl' ? marketRows(ui.span === 'year' ? upTo(d.at) : [s.history[d.at]]) : '') + keyFigures(d.at)}`;
}
/* The company month by month, on top of the income statement: what came in, what was left, and how it has grown. */
const SPANS = n => [['12', '12 months'], ...(n > 12 ? [['36', '3 years']] : []), ...(n > 36 ? [['all', 'All']] : [])];
const trendBox = () => { const n = s.history.length; if (!n) return ''; const long = SPANS(n).some(x => x[0] === ui.long) ? ui.long : '12';
  const open_ = !set.chart || ui.peek; return `<section class="pan trend${open_ ? '' : ' shutd'}"><button class="tfold" data-a="foldtrend" aria-expanded="${open_}"><span class="t">Month by month</span><span class="tv" id="tr-f"></span>${ic('go', 'go')}</button>${seg('show', [['revenue', 'Revenue'], ['profit', 'Profit'], ['margin', 'Margin'], ['roe', 'ROE']], ui.show, 'Figure')}<div class="vo"><div><p class="mut sm" id="tr-m"></p><b id="tr-n"></b></div><div><p class="mut sm" id="tr-t"></p><b id="tr-g"></b></div></div>${n > 1 ? '<div class="chart" id="tr-c"></div>' : ''}${n > 12 ? seg('long', SPANS(n), long, 'Time') : ''}<div class="pdc" id="tr-x"></div>${n > 2 ? `<p class="mut sm" id="tr-l" style="margin-top:10px"></p>` : ''}</section>`; };
function drawTrend() {
  const L = ledger(), n = L.length, k = ui.show, X = Gr.SHOW[k], kr_ = X.unit === 'kr'; if (!$('tr-n')) return; const count = ui.long === 'all' ? n : Math.min(n, +ui.long), from = n - count, wide = count > 24 ? 12 : 3, v = L.map(X.of), lineNote = `Line: ${wide}-month average.${n > 23 ? ' Growth is on the year before.' : ''}${n < 13 ? ' Growth against last year comes after twelve months.' : ''}`;
  const text = j => { const i = from + j, g = Gr.at(L, i, k), m = L[i].m, big = z => `${short2(z)}<small> kr</small>`, known = Rs.market(s) && !inGroup(), side = k === 'revenue' ? Gr.beside(L, i, known) : null, signed1 = z => `${z < 0 ? '\u2212' : '+'}${pctf(Math.abs(z))}`;
    if (i === n - 1) $('tr-f').innerHTML = `${X.name} <b class="${g.now < 0 ? 'neg' : ''}">${kr_ ? `${short2(g.now)} kr` : pctf(g.now)}</b>`; $('tr-m').textContent = E.dated(m); $('tr-n').innerHTML = kr_ ? big(g.now) : pctf(g.now); $('tr-n').className = g.now < 0 ? 'neg' : ''; $('tr-t').textContent = g.was ? `From ${g.year ? `${mlabel(g.was.m)} ${E.calendar(g.was.m)}` : E.monthName(g.was.m)}` : ''; $('tr-g').innerHTML = g.d ? dlt(kr_ && !g.d.pct && g.was ? { ...g.d, text: `${g.now < X.of(g.was) ? '\u2212' : '+'}${short(Math.abs(g.now - X.of(g.was)))}` } : g.d) : '';
    { const y = k !== 'revenue' && !inGroup() && (s.analyst || E.has(s, 'cfo')) && Fa.stands(s, i); slot('tr-l', y ? `${E.monthName(m)}: ${inText(y.name)}, ${way(y.v)} kr against ${E.monthName(L[i - 1].m)}.` : lineNote); }
    $('tr-x').innerHTML = [[g.n < 12 ? `${g.n} ${g.n > 1 ? 'months' : 'month'}` : '12 months', kr_ ? big(g.total) : pctf(g.total)], ...(g.long ? [[`${kr_ ? 'Growth' : 'Change'}${g.long.n < 12 ? ', 3 mo' : ''}`, dlt(g.long.d)]] : []), ...(side === null ? [] : [[known ? 'The market' : 'Price rises', signed1(side)]])].map(([t, z]) => `<span>${t}<b>${z}</b></span>`).join(''); };
  if (n < 2) return text(0); if (!$('tr-c').offsetParent) return text(count - 1); // folded: only the line with the last month
  const avg = i => { const l = v.slice(Math.max(0, i - wide + 1), i + 1); return l.reduce((a, b) => a + b, 0) / l.length; };
  monthly($('tr-c'), { data: L.slice(from).map((h, j) => ({ x: count <= 12 ? mlabel(h.m) : h.m % 12 ? '' : E.calendar(h.m), y: v[from + j], avg: avg(from + j) })), axis: kr_ ? short : z => `${+z.toFixed(1)}%`.replace('-', '\u2212'), onPick: text, label: `${X.name} each month: ${L.slice(-12).map(h => `${E.monthName(h.m)} ${kr_ ? fmt(X.of(h)) : pctf(X.of(h))}`).join(', ')}. Use the arrow keys to look at one month.` });
}
/* Key figures under each report, for the month that is shown. */
const asOf = at => ({ ...s, b: s.history[at].b, history: s.history.slice(0, at + 1) });
const overMonths = r => r.months < 12 ? `${r.months} ${r.months > 1 ? 'months' : 'month'}, counted up to a year` : 'Last 12 months';
const times = v => E.dec(v) + '\u00d7', dash = (v, f) => (v === null || v === undefined ? '\u2013' : f(v));
const FIGS = {
  roe: x => fig('Return on equity', dash(x.r.roe, pctf), x.r.roe === null ? 'You have no equity left' : overMonths(x.r), x.r.parts ? `Now it is ${pctf(x.r.parts.margin)} net margin \u00d7 ${x.r.parts.turnover.toFixed(1)} in asset turnover \u00d7 ${x.r.parts.lever.toFixed(1)} in leverage. So you can raise it by earning more on each krona sold, by selling more with the same assets, or by borrowing more.` : ''),
  roce: x => fig('Return on capital employed', dash(x.r.roce, pctf), `${kr(x.r.capital)} from you and the bank`),
  work: x => fig('Working capital', kr(x.r.work), 'Stock and invoices, less supplier bills'),
  turn: x => fig('Inventory turnover', dash(x.r.turn > 52 ? null : x.r.turn, times), x.r.turn === null ? 'No stock yet' : x.r.turn > 52 ? 'The shelves are empty almost every month' : 'Times a year'),
  margin: x => fig('Contribution margin', dash(x.c.margin, pctf), x.c.unit === null ? 'Nothing sold' : `${kr(x.c.unit)} for each pair`),
  average: x => fig('Average cost per pair', dash(x.c.average, kr), x.c.sold ? `${kr(x.c.unitVariable)} variable, ${kr(x.c.unitFixed)} fixed` : 'Nothing sold'),
  scale: x => x.c.scale ? fig('Economies of scale', '', '', `In ${E.monthName(x.c.scale[0].m)} you sold ${fmt(x.c.scale[0].sold)} pairs, and each carried ${kr(x.c.scale[0].unitFixed)} of fixed costs. In ${E.monthName(x.c.scale[1].m)} it was ${fmt(x.c.scale[1].sold)} pairs and ${kr(x.c.scale[1].unitFixed)}.`) : '',
  lever: x => fig('Operating leverage', dash(x.c.lever, times), x.c.lever === null ? 'Needs a profit before interest' : 'Contribution divided by EBIT'),
  profit: x => { const cost = x.cfo && x.r.roe !== null ? Cap.at(x.s, x.s.b.loan).owner : null; return cost === null ? '' : fig('Economic profit', kr(x.r.net - x.r.equity * cost), `A year, with ${pctf(cost * 100)} as cost of equity`); },
};
const figsAt = at => { const v = asOf(at); return { s: v, cfo: E.has(s, 'cfo'), r: Eco.returns(v), c: Eco.costs(v, true) }; };
const REPORT_FIGS = { bs: ['roe', 'work', 'turn'], pl: ['margin', 'average', 'lever'], cf: ['work', 'turn'] };
const keyFigures = at => { const x = figsAt(at); return `<h3>Key figures</h3><section class="pan list">${REPORT_FIGS[ui.report].map(k => FIGS[k](x)).join('')}${ui.report === 'cf' ? '' : dupontRow(at)}${row({ a: 'figures', id: at, t: 'All key figures', sub: 'Returns, costs and capital' })}${row({ a: 'worth', t: 'Profit and value', sub: 'Month by month' })}${ui.report === 'bs' && s.lineAssets.length ? row({ a: 'detail', id: 'assets', t: 'Fixed assets', sub: 'Every production line, with cost, depreciation and book value' }) : ''}</section>`; };
function figuresSheet(id) {
  const at = +id || 0, x = figsAt(at), list = k => `<section class="pan list">${k.map(y => FIGS[y](x)).join('')}</section>`, n = Math.min(3, at + 1);
  open(`${title(`Key figures, ${E.monthName(s.history[at].m)}`)}<h3>Returns</h3>${list(['roe', 'roce', 'profit']).replace('</section>', dupontRow(at) + '</section>')}
    <h3>Costs, ${n > 1 ? `last ${n} months` : E.monthName(s.history[at].m)}</h3>${list(['margin', 'average', 'scale', 'lever'])}
    <h3>Capital in use</h3>${list(['work', 'turn'])}${say('Counted from the months you have closed. Tap a figure for what it means.')}
    <section class="pan list icons">${row({ a: 'detail', id: 'supply', icon: 'bars', t: 'Supply and demand', v: marketState() })}${row({ a: 'risk', icon: 'gauge', t: 'Risk and return', v: S.risk(s).level })}</section>`);
}
/* Supply and demand in your own market: what was ordered against what was there to sell, and how orders moved when the price did. */
const STATE = { short: 'Excess demand', over: 'Excess supply', even: 'In balance' };
/* Whom the missing pairs were for, when both sides were left without. */
const whose = h => { const x = Sh.split(h); return x.known && x.web.missed && x.shops.missed ? `${fmt(x.web.missed)} online and ${fmt(x.shops.missed)} to shops. ` : x.known && x.shops.want && x.web.want && (x.web.missed || x.shops.missed) ? `All ${x.web.missed ? 'online' : 'to shops'}. ` : ''; };
const marketState = () => last() ? STATE[Eco.balance(last()).state] : '\u2013';
const elasticText = x => `From ${kr(x.from)} to ${kr(x.to)}, orders went from ${fmt(x.before)} to ${fmt(x.after)} in an ordinary month.`;
const ELASTIC = {
  elastic: x => `Demand was elastic. Each percent on the price moved the orders by about ${x.e.toFixed(1)}%, so ${x.to > x.from ? 'at the higher price the orders were worth less in total' : 'at the lower price the orders were worth more in total'}. Profit also depends on the contribution per pair.`,
  inelastic: x => `Demand was inelastic. Each percent on the price moved the orders by only about ${x.e.toFixed(1)}%, so ${x.to > x.from ? 'at the higher price the orders were worth more in total' : 'at the lower price the orders were worth less in total'}.`,
  unit: () => 'Demand was unit elastic. Orders moved about as much as the price, so they were worth about the same in total.',
  unclear: x => `Orders ${x.to > x.from ? 'rose although the price went up' : 'fell although the price went down'}. Something else mattered more, so the elasticity can\u2019t be measured this time.`,
};
const adsMoved = x => Math.abs(x.ads[1] - x.ads[0]) > Math.max(5000, x.ads[0] * 0.2) ? ` You also spent ${x.ads[1] > x.ads[0] ? 'more' : 'less'} on marketing, and that is a part of the change.` : '';
function supplySheet() {
  const h = s.history.slice(-12), b = h.length && Eco.balance(last()), m = b && E.monthName(b.m), cut = b && Sh.split(last()), duo = cut && cut.web.want && cut.shops.want ? cut : null;
  open(`${title('Supply and demand')}${!b ? say('Supply and demand can be compared once you have closed a month.') : `<section class="pan"><p class="mut sm">${m}</p><p class="val" style="text-align:left">${STATE[b.state]}</p><p class="mut" style="margin-top:4px">${{ short: `Customers wanted ${fmt(b.missed)} more pairs than there were. When demand is higher than supply, you can offer more pairs or raise the price.`, over: `More than a month of orders was left on the shelves. When supply is higher than demand, you can offer fewer pairs, lower the price or find more customers.`, even: 'Nearly everyone who ordered got their shoes, and not much was left over.' }[b.state]}</p></section>
    <section class="pan list">${fig('Demand', `${fmt(b.demand)} pairs`, 'What customers ordered')}${duo ? ['web', 'shops'].map(k => fig(k === 'web' ? 'Of that online' : 'Of that from shops', fmt(duo[k].want), duo[k].missed ? `${fmt(duo[k].missed)} not delivered` : duo.known ? 'All delivered' : 'Some not delivered')).join('') : ''}${fig('Supply', `${fmt(b.supply)} pairs`, 'What was in stock and what came in')}${fig(b.missed ? 'Excess demand' : 'Left over', `${fmt(b.missed || b.left)} pairs`, b.missed ? 'Orders you couldn\u2019t deliver' : 'Still in stock', '', 'sum')}</section>
    <section class="pan list icons">${row({ a: 'tool', id: 'buyers', icon: 'tag', t: 'Price elasticity of demand', sub: 'What your price changes did to the orders' })}</section>
    <h3>Month by month</h3><section class="pan inv avg"><table><thead><tr><th scope="col">Month</th><th scope="col">Price</th><th scope="col">Demand</th><th scope="col">Supply</th></tr></thead><tbody>${h.map(y => { const z = Eco.balance(y); return `<tr><th scope="row">${mlabel(y.m)}</th><td>${fmt(y.price)}</td><td class="${z.missed ? 'neg' : ''}">${fmt(z.demand)}</td><td>${fmt(z.supply)}</td></tr>`; }).reverse().join('')}</tbody></table></section>${say(`Red demand is more than you could deliver.${duo ? ' Online and shops are two demands that share one stock. Agreements with stores go first, then online, and the shops get what is left.' : ''}`)}`}
    <h3>Decisions</h3>${links(['price', 'make', 'channels'])}`);
}
/* Demand over time. A three-month average takes away the noise, and the economy or the season behind it helps to see what comes from outside. Only the company's own books and what anyone can read. */
const demandLine = () => s.history.slice(-60).map(h => { const x = Mk.all(h), bulk = h.bulk || 0; const part = ui.who && ui.who !== 'all' && Sh.split(h); return part ? { m: h.m, ...part[ui.who], known: part.known } : { m: h.m, want: x.want - bulk, missed: Math.min(x.missed, x.want - bulk) }; }), avg3 = (l, i) => (i < 2 ? null : Math.round((l[i].want + l[i - 1].want + l[i - 2].want) / 3));
function volumeSheet() {
  const two = s.history.some(h => h.wholesale || h.shops >= 1 || Sh.split(h).shops.want); if (!two) ui.who = 'all'; const who = ui.who || 'all', l = demandLine(), view = ui.back || 'eco', year = s.seasons || C.season, ordinary = year.reduce((a, b) => a + b, 0) / 12, mood = new Map(s.eco.hist.map(x => [x.m, x.mood])), back = m => (view === 'eco' ? mood.get(m) ?? null : Math.round(year[m % 12] / ordinary * 100)), mid = i => { const x = l.slice(Math.max(0, i - 2), i + 1); return Math.round(x.reduce((a, y) => a + y.want, 0) / x.length); };
  open(`${title('Demand over time')}${l.length < 2 ? say('The chart starts when you have closed two months.') : `<section class="pan">${two ? seg('vwho', [['all', 'All'], ['web', 'Online'], ['shops', 'Shops']], who, 'Whose demand') : ''}<div class="vo"><div><p class="mut sm" id="vo-m"></p><b id="vo-n"></b></div><div><p class="mut sm" id="vo-t"></p><b class="avg" id="vo-a"></b></div></div><div class="chart" id="vo-c"></div><p class="mut sm" id="vo-r" style="text-align:center;margin:8px 0 12px"></p>${seg('vback', [['eco', 'Economy'], ['season', 'Season']], view, 'Behind the demand')}</section>
    <p class="mut sm" style="padding-inline:16px">${view === 'eco' ? 'The grey shade behind is household confidence, and halfway up is an ordinary month. It often turns before sales do, but not always.' : 'The grey shade behind is the season for shoes, and halfway up is an average month. It comes back every year.'} Large single orders are left out.${who === 'shops' ? ' Stores with an agreement are included, and shops order about a month ahead.' : ''}${who !== 'all' && s.markets?.length ? ` Only ${C.country}.` : ''}${who !== 'all' && l.some(x => x.known === false) ? ' In some early months it isn\u2019t known who the missing pairs were for, so they are left out.' : ''}</p>`}
    <section class="pan list icons">${row({ a: 'economy', icon: 'gauge', t: 'The economy' })}${row({ a: 'detail', id: 'supply', icon: 'bars', t: 'Supply and demand' })}</section>`);
  sheet.volume = true; if (l.length > 1) demandOver($('vo-c'), { data: l.map((x, i) => ({ x: l.length <= 24 ? mlabel(x.m) : x.m % 12 ? '' : E.calendar(x.m), met: x.want - x.missed, missed: x.missed, avg: mid(i), back: back(x.m) })), label: `Pairs ordered each month: ${l.slice(-12).map(x => `${E.monthName(x.m)} ${x.want}`).join(', ')}. Use the arrow keys to look at one month.`,
    onPick: (i, on) => { const x = l[i], b = back(x.m); $('vo-m').textContent = E.dated(x.m); $('vo-n').textContent = `${fmt(x.want)} pairs`; $('vo-t').textContent = i > 1 ? '3-month average' : 'Average so far'; $('vo-a').textContent = fmt(mid(i));
      $('vo-r').textContent = on ? [x.missed ? `${fmt(x.missed)} not delivered` : 'All delivered', b === null ? '' : `${view === 'eco' ? 'confidence' : 'season'} ${b}`].filter(Boolean).join(' \u00b7 ') : 'Tap a month for more'; } });
}
/* Costs and price: what a pair costs in every sense of the word, and what the sales manager makes of it. */
const PRICE = { a: 'detail', id: 'pricing', icon: 'gauge', t: 'Costs and price' }, seller = () => E.has(s, 'sales');
const priceWord = () => { const x = last() && Price.advice(s); return !x ? 'After the first pair sold' : seller() ? Price.words(s, x).title : 'What a pair costs against what it brings in'; };
const priceRow = () => row({ a: 'tool', id: 'price', icon: 'gauge', t: 'Pricing tools', sub: 'Demand, costs and what is left' });
/* ---------- Pricing tools: one place for the price. An overview first, and the calculations behind it one tap away ---------- */
const TOOLS = [['price', 'Price'], ['costs', 'Costs'], ['goal', 'Goal'], ['demand', 'Demand'], ['buyers', 'Buyers']];
const toolTop = k => `${title('Pricing tools')}${seg('tool', TOOLS, k, 'Tool')}`;
const toolSheet = k => ({ price: priceTool, costs: pricingSheet, goal: evenSheet, demand: () => { ui.dm = Dm.reports(s).length - 1; ui.dmq = ui.dmp = null; demandSheet(); }, buyers: buyersSheet })[k || 'price']();
const asPlanned = () => ({ ...s, workers: s.plan.workers, reps: s.plan.reps, lines: s.lines + s.plan.lines });
/* The price and the pairs to try. They are only a trial until the button is pressed. The pairs follow the demand at the price, unless they have been set by hand. */
const nice = n => { const k = 10 ** Math.floor(Math.log10(Math.max(10, n))); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(y => y * k).find(y => y >= n); };
const tryTop = m => nice(Math.max(E.drop(s) === 'all' ? 60 : E.flow(asPlanned()) * 1.25, m ? m.q(m.lo)[1] : 0, s.plan.make, 40)), tryStep = top => Math.max(1, nice(top / 100) >= 50 ? 50 : top > 1000 ? 10 : top > 300 ? 5 : 1);
const tryPrice = () => ui.tp ?? s.plan.price, atPrice = (p, f) => { const home = s; s = { ...s, plan: { ...s.plan, price: p } }; try { return f(); } finally { s = home; } };
const inside = (m, p) => m && p >= m.lo * 0.98 && p <= m.hi * 1.02;
const tried = (m, p) => ui.pairs ?? (inside(m, p) ? G.pairsAt(m, p) : s.plan.make || Math.round(last()?.want || 0) || Math.round(sheet.top / 3));
const span = ([a, b], f = kr) => (a === b ? f(a) : `${f === kr ? minus(fmt(a)) : f(a)} to ${f(b).replace(/^-/, '\u2212')}`);
function priceTool() {
  const m = G.market(asPlanned()), others = rivalsOn().map(y => [M.about(y).name, M.shelf(y)]).sort((a, b) => a[1] - b[1]), top = tryTop(m), view = ui.chart || 'profit', trying = `<div class="fdp try"><div class="tr"><span>Price</span><b id="tl-v"></b></div>${range('tryp', C.price.min, E.topPrice(s), C.price.step, tryPrice(), C.price.min + ' kr', fmt(E.topPrice(s)) + ' kr')}<div class="tr"><span>Pairs a month</span><b id="tl-q"></b></div>${range('try', 0, top, tryStep(top), 0, '0', fmt(top))}</div><div id="tl-m"></div>`;
  open(`${toolTop('price')}${m ? `<section class="pan">${seg('chart', [['profit', 'Profit'], ['margin', 'MR and MC']], view, 'Chart')}<div class="read" id="tl-r"></div><div class="chart pickc" id="tl-c"></div></section><p class="mut sm" id="tl-a" style="padding-inline:16px"></p>`
    : `<section class="pan"><h2>The chart needs the demand</h2><p class="mut" style="margin:4px 0 14px">It shows the profit at every price, when you know how many would buy. A demand report tells you.</p><button class="pri" data-a="tool" data-id="demand">Find out the demand</button></section>`}
    <div id="tl-b"></div>
    <section class="pan list">${m ? fold('Set it by hand', trying, 'Any price with any number of pairs') : `<div class="fd by">${trying}</div>`}${fold('One more pair', '<div id="tl-o"></div>', 'What it brings in and what it costs')}${fold('A pair sold online', '<div id="tl-s" class="fdp"></div><div id="tl-p"></div>', 'What is taken from the price')}${others.length ? fold('Prices in the shops', others.map(x => `<div class="row"><span class="t">${x[0]}</span><span class="a">${kr(x[1])}</span></div>`).join(''), `${kr(others[0][1])} to ${kr(others.at(-1)[1])}`) : ''}${m ? fold('How it is counted', `<div class="row"><span class="t mut sm">${m.from === 'report' ? `Demand comes from the ${C.demand.kinds[m.x.kind].name.toLowerCase()} in ${E.dated(m.x.m)}.` : 'Demand comes from your own price changes and the last months, so it is a rough estimate.'} The chart is an average month over a year, before tax. All costs are in it, wages too, and staff can follow the volume. So are customers who leave or get used to a new price, and competitors who answer it. The pairs to order come from the next three months instead. Marginal revenue is less than the price, because the price has to come down for everyone to sell one more pair. ${m.shops > 0.02 ? 'What shops pay is counted in. ' : ''}Marginal cost takes a step up where you need larger premises, more people or another line. The truth can be anywhere in the ranges, and sometimes outside.</span></div>`) : ''}</section>`); sheet.tool = true; sheet.top = top;
  drawTool(); paintTool();
}
/* The chart is drawn once, and then only its marker moves. */
function drawTool() {
  const el = $('tl-c'); if (!el) return; const v = asPlanned(), m = G.market(v, 'year'), steps = G.steps(v, m), meet = G.meet(v, m), show = helped() !== 'real', off = E.shelfPrice(s) / s.plan.price, fixed = pairNow().fixed, p = tryPrice();
  const pick = n => { ui.tp = n; delete ui.pairs; paintTool(); };
  if ((ui.chart || 'profit') === 'profit') {
    const from = m.lo / off, to = Math.min(E.topPrice(s), m.hi / off); sheet.move = profits(el, { of: n => G.band(v, n * off, fixed, m, steps), from, to, at: inside(m, p * off) ? Math.min(to, Math.max(from, p)) : null, area: show ? meet.price.map(n => n / off) : null, step: C.price.step, unit: n => kr(Math.round(n)), label: `Estimated profit in an average month at each price, from ${kr(Math.round(from))} to ${kr(Math.round(to))}.${show ? ` It is likely to be highest between ${kr(meet.price[0])} and ${kr(meet.price[1])}.` : ''} Use the arrow keys to change the price.`, onPick: pick });
  } else {
    const price = (n, j) => G.priceOf(m, n, j), demand = n => [price(n, 0), price(n, 1)].sort((a, b) => a - b), revenue = n => { const l = [0, 1].flatMap(j => G.revenue(m, price(n, j))); return [Math.min(...l), Math.max(...l)]; }, to = nice(m.q(m.lo)[1]);
    const move = margins(el, { demand, revenue, steps, to, top: m.hi * 1.12, area: show ? meet.pairs : null, you: { q: inside(m, p * off) ? G.pairsAt(m, p * off) : 0, p: p * off }, unit: n => `${fmt(n)}${NB}pairs`, label: `Demand, marginal revenue and marginal cost by the number of pairs.${show ? ` They meet somewhere between ${fmt(meet.pairs[0])} and ${fmt(meet.pairs[1])} pairs.` : ''} Use the arrow keys to change the pairs.`, onPick: n => pick(Math.round(G.priceAt(m, n) / off / C.price.step) * C.price.step) }); sheet.move = (p, q, x) => move(q, x);
  }
  const now = s.plan.price * off, good = show && now >= meet.price[0] - 5 && now <= meet.price[1] + 5;
  slot('tl-a', `An average month over the next year, after all costs. ${Price.help(s) ? `The other countries pay ${kr(Price.help(s))} of them. ` : ''}${show ? (ui.chart === 'margin' ? 'The profit is highest where MR meets MC, somewhere in the shaded area. ' : 'The profit is likely to be highest somewhere in the shaded area. ') : ''}${good ? 'Your price is already there. ' : ''}${helped() === 'learn' && !good ? `By the estimate that is ${span(meet.price)} and ${pairsIn(meet.pairs)} pairs. Try a level in there for some months, and then a little more or less, and compare. ` : ''}It is an estimate, and the result can end up outside the band.`);
}
function paintTool() {
  if (!sheet?.tool || !$('tl-m')) return; const p = tryPrice(); atPrice(p, () => paintTried(p)); const all = E.drop(s) === 'all', by = s.plan.follow && E.has(s, 'production'), m = G.market(asPlanned()), q = atPrice(p, () => tried(m, E.shelfPrice(s))), room = E.capacity(s), sea = buys() && from().lead, stay = sea ? Math.max(0, s.units - q) : s.units, n = Math.min(room, Math.max(0, q - stay)), auto = all || by;
  const same = p === s.plan.price && (auto || n === s.plan.make), word = `${fmt(n)} ${n === 1 ? 'pair' : 'pairs'}`, verb = buys() ? 'order' : 'make';
  const notes = [usualText(s, p), all ? 'The supplier sends each pair, so there is nothing to order' : by ? 'Your production manager decides the number of pairs' : s.units ? `You have ${fmt(s.units)} pairs in stock` : sea ? 'You have no shoes in stock' : '', !auto && sea && n ? `What you order now can be sold from ${E.monthName(s.month + 1)}` : '', !auto && q - stay > room ? buys() ? `There is only room for ${fmt(room)} more now` : `You can only make ${fmt(room)} now` : ''].filter(Boolean).map(t => t + '.').join(' ');
  slot('tl-b', `<button class="${m ? 'pri' : 'sec'}" data-a="trybuy" data-id="${p}" data-v="${auto ? '' : n}" ${same ? 'disabled' : ''}>${same ? 'This is what you have chosen' : auto ? `Use ${kr(p)}` : p === s.plan.price ? `${verb[0].toUpperCase()}${verb.slice(1)} ${n ? word : 'nothing'}` : `Use ${kr(p)} and ${verb} ${n ? word : 'nothing'}`}</button>${notes ? `<p class="mut sm" style="padding:0 16px">${notes}</p>` : ''}`);
}
/* Everything below the chart, with s as it would be at the price that is tried. */
function paintTried(p) {
  const x = pairNow(), v = asPlanned(), m = G.market(v), y = G.market(v, 'year'), q = tried(m, x.price), line = (t, n, sub = '', c = '') => wline(t, n, sub, c), steps = G.steps(v, y), z = G.month(v, x.price, q, x.fixed, m), o = G.one(v, x.price, q, m), help = helped();
  dlg.querySelectorAll('input[data-k=tryp],input[data-k=try]').forEach(e => { e.value = e.dataset.k === 'try' ? q : p; e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); });
  slot('tl-v', kr(p)); slot('tl-q', fmt(q));
  if (m) { const on = inside(m, x.price), b = on && G.band(v, x.price, x.fixed, y, steps).map(n => G.round2(n)), tr = (t, n) => `<div class="tr"><span>${t}</span><b>${n}</b></div>`, many = on ? G.pairsAt(y, x.price) : 0, mc = G.cost(steps, many).mc, mr = G.revenue(y, x.price).map(n => Math.max(0, G.round2(n)));
    slot('tl-r', `${tr('Price', kr(p))}${tr('Pairs a month', on ? pairsIn(y.q(x.price).map((n, i) => G.round2(n, i ? Math.ceil : Math.floor))) : '\u2013')}${ui.chart === 'margin' ? tr('MR and MC', on ? `${mr[1] ? `${fmt(mr[0])}\u2013${fmt(mr[1])}` : 0} and ${kr(mc)}` : '\u2013') : tr('Profit a month', on ? Math.max(...b.map(Math.abs)) >= 1e6 ? span(b, short2) + NB + 'kr' : span(b) : 'Not in your report')}`); sheet.move?.(on ? Math.min(E.topPrice(s), p) : null, many, x.price); }
  const a = [['Left a pair', num('tl-a1', x.left, 'kr')], ['Of the price', num('tl-b1', x.price ? x.left / x.price * 100 : 0, 'pct')], ['Break-even', x.even === null ? '\u2013' : num('tl-e', x.even)]];
  if (!$('tl-s').firstChild) slot('tl-s', strip(a)); else { const b = $('tl-s').querySelectorAll('.est > b'); a.forEach((y, i) => { b[i].innerHTML = y[1]; }); roll($('tl-s')); }
  const more = G.beyond(G.steps(v, m, true), q), all = q * (x.goods + x.ship) + x.fixed + more, some = (l, t) => l[1] > 0 ? `${pairsIn(l)} ${t}` : '';
  slot('tl-m', `${z ? line('People would order', pairsIn(z.want), some(z.over, 'left in stock') || some(z.lack, 'turned away')) : m ? line('People would order', '\u2013', `You know about ${kr(Math.ceil(m.lo / 10) * 10)} to ${kr(Math.floor(m.hi / 10) * 10)}`) : ''}${line(q ? `What ${fmt(q)} pairs cost` : 'Cost', kr(Math.round(all / 100) * 100), q ? `${kr(Math.round(all / q))} a pair on average${more ? '. Takes more room or people' : ''}` : 'Fixed costs')}${z ? line('Profit', (z.profit[0] === z.profit[1] ? 'About ' : '') + span(z.profit), 'Before tax', 'sum') : ''}`);
  const word = !o.gain ? 'What it brings in depends on the demand.' : help === 'real' ? 'What it brings in is an estimate.' : { more: o.wait === 'all' ? 'One more pair leaves money, so more pairs at this price would add to the profit.' : 'One more pair leaves money even if the price has to come down a little.', less: 'One more pair costs more than it brings in. Fewer pairs, or a higher price, would leave more.', near: 'It can go either way. You are in the area where one more pair stops paying.' }[o.say];
  slot('tl-o', `${o.gain ? line('Brings in', span(o.gain), { all: 'Somebody is waiting for it', some: 'Less if the price must drop', none: 'If the price drops for all' }[o.wait]) : ''}${line('Costs', kr(o.cost), o.why)}${o.gain ? line('Left', span(o.left), '', 'sum') : ''}<div class="row"><span class="t mut sm">${word}</span></div>`);
  slot('tl-p', `${line('You get', kr(x.price), s.plan.promo === 'none' ? '' : 'With the promotion')}${line(buys() ? 'The supplier' : 'Material', '\u2212' + kr(x.goods))}${line('Delivery', '\u2212' + kr(x.ship))}${line('Contribution', kr(x.left), buys() ? 'Pays for the fixed costs' : 'Pays for the fixed costs, wages included', 'sum')}${s.plan.place === 'home' ? '' : line('On a pair to shops', kr(x.shopAdds), `Shops pay ${kr(x.shop)}`)}`);
}
const elasticList = () => { const el = Eco.elasticities(s).reverse(); return el.length ? `<section class="pan list">${el.slice(0, 4).map(x => term(`${kr(x.from)} to ${kr(x.to)}`, x.state === 'unclear' ? '\u2013' : x.e.toFixed(1), `${elasticText(x)} ${ELASTIC[x.state](x)}${adsMoved(x)}`, '', `${E.monthName(x.m)}, ${{ elastic: 'elastic', inelastic: 'inelastic', unit: 'unit elastic', unclear: 'unclear' }[x.state]}`)).join('')}</section><section class="pan list">${fold('How it is measured', '<div class="row"><span class="t mut sm">Your own price changes, up to three months before against three months after. Season, the age of the model, reputation, ads and the number of shops are taken out. What competitors do is not, so it is an estimate.</span></div>')}</section>` : `<section class="pan"><p class="mut">How much orders change when the price does. It is measured from your own price changes, so it shows here after the first one.</p></section>`; };
function buyersSheet() {
  const u = usualText();
  open(`${toolTop('buyers')}${K.size(s.customers) ? `<h3>The price they are used to</h3><section class="pan list">${fig('Usual price', kr(Math.round(Pc.usual(s) / 10) * 10), u.startsWith('Customers') ? 'About the same as yours' : u)}${fig('Your price', kr(s.plan.price))}</section><h3>Your customers</h3><section class="pan list">${crowdRows()}</section>` : `<section class="pan"><p class="mut">You have no customers yet. A demand report tells who would buy at different prices.</p></section>`}
    <h3>Price elasticity of demand</h3>${elasticList()}`);
}
/* The fixed costs from now on. A line that changes says what it is until then. */
const upcoming = () => Up.lines(s).map(x => wline(x.name, kr(x.v), x.from === null ? '' : !x.now ? `From ${E.monthName(x.from)}` : `${kr(x.now)} until ${E.monthName(x.from)}`)).join('');
/* The costs of a pair with the choices as they stand now. The volume is what was sold in the closed months. */
function pairAhead(c) {
  const v = { ...s, place: s.plan.place, lines: s.lines + s.plan.lines, workers: s.plan.workers }, all = E.drop(v) === 'all', goods = all ? E.dropPrice(v) : E.materialCost(v), ship = all ? E.dropSend(v) : S.choice(s, 'delivery').cost, on = c.web?.units || 0, off = c.shop?.units || 0, n = on + off || 1;
  const web = c.web && { ...c.web, price: E.shelfPrice(s), avc: goods + ship, left: E.shelfPrice(s) - goods - ship }, sp = Math.round(s.plan.price * C.wholesaleShare), shop = c.shop && { ...c.shop, price: sp, avc: goods, left: sp - goods }, price = ((web ? web.price * on : 0) + (shop ? sp * off : 0)) / n, avc = goods + ship * on / n, fixed = Math.max(0, Up.settled(s) - Price.help(s));
  return { ...c, web, shop, price, avc, fixed, afc: fixed / c.q, atc: avc + fixed / c.q, room: Math.max(1, E.flow(v), all ? Math.ceil(c.q * 1.5) : 0) };
}
const abroadPays = () => (v => (v ? wline('Paid by the other countries', `\u2212${kr(v)}`, 'What they bring in after goods, freight and duty') : ''))(Price.help(s));
/* Why the cost of a pair isn't the same every month. */
const varyRow = () => { const x = Va.moved(s); return x ? `<section class="pan list icons">${row({ a: 'vary', icon: 'bars', t: `Variable cost a pair${Mk.open(s).length ? ', all countries' : ''}`, sub: Math.abs(x.d) < 0.5 ? `The same as in ${E.monthName(x.was.m)}` : `${kr(Math.round(Math.abs(x.d)))} ${x.d > 0 ? 'more' : 'less'} than in ${E.monthName(x.was.m)}. See why`, v: kr(Math.round(x.now.avc)) })}</section>` : ''; };
function varySheet(i = s.history.length - 1) {
  const x = Va.moved(s, i); if (!x) return; const from = Math.max(0, s.history.length - 12), L = s.history.slice(from).map(h => Va.month(h)?.avc || 0), big = [...x.now.groups].sort((a, b) => b.cost - a.cost);
  open(`${title('Variable cost a pair')}<section class="pan"><p class="mut sm" id="va-t"></p><p class="val" style="text-align:left">${kr(Math.round(x.now.avc))}</p><div class="chart" id="va-c"></div></section>
    <h3>Why it changed since ${E.monthName(x.was.m)}</h3><section class="pan list">${x.rows.filter(z => Math.abs(z[1]) >= 0.5).map(z => fig(z[0], `${z[1] < 0 ? '\u2212' : '+'}${fmt(Math.round(Math.abs(z[1])))}${NB}kr`, z[2])).join('') || fig('Nothing in particular', '', 'About the same as the month before')}</section>
    <h3>What a pair costs, by customer</h3><section class="pan list">${big.map(g => fig(Va.name(g.id), kr(Math.round(g.cost)), `${Math.round(g.part * 100)}% of the pairs${g.on >= 1 ? `. ${kr(Math.round(g.on))} on top of the shoe` : ''}`)).join('')}</section>
    ${say(`${fmt(x.now.n)} pairs at ${kr(Math.round(x.now.avc))} make ${short2(Math.round(x.now.total))}, which is what Home shows as variable in ${E.monthName(x.now.m)}. The more you sell, the larger that total is.`)}<button class="pri" data-a="shut">Done</button>`);
  const tell = j => { const h = s.history[from + j]; slot('va-t', h ? `${E.dated(h.m)}: ${kr(Math.round(L[j]))}` : ''); }; monthly($('va-c'), { data: L.map((v, j) => ({ x: mlabel(s.history[from + j].m), y: v, avg: L.reduce((a, b) => a + b, 0) / L.length })), onPick: j => { tell(j); }, label: `Variable cost a pair, month by month: ${L.map((v, j) => `${E.monthName(s.history[from + j].m)} ${Math.round(v)}`).join(', ')}` }); tell(L.length - 1);
}
/* Fixed, variable or all costs of the last closed month: what they are, and what has changed since the month before. */
const PARTS = { fixed: ['Fixed cost', 'What you pay whatever you sell, with what was paid once'], vary: ['Variable cost', 'What the pairs you sold cost to buy, make and send'], all: ['Total cost', 'Everything the month cost, before tax'] };
function costSheet(kind) {
  const i = s.history.length - 1, h = s.history[i], from = Math.max(0, i - 11), sums = s.history.slice(from).map(x => { const e = Va.even(x); return kind === 'all' ? e.all : e[kind]; }), g = s.history[i - 1], was = g ? sums.at(-2) : null, now = sums.at(-1), m = E.monthName(h.m), b = g && E.monthName(g.m), sg = v => `${v < 0 ? '\u2212' : '+'}${kr(Math.abs(v))}`;
  const line = x => { const d = x.was === null ? 0 : x.now - x.was; return `<button class="row" data-a="costline" data-id="${x.line}" data-v="${kind}"><span class="t">${x.name}${x.why ? `<small>${esc(x.why)}</small>` : ''}</span><span class="a">${kr(x.now)}${Math.abs(d) >= 1 ? `<small class="${d > 0 ? 'neg' : 'pos'}">${sg(d)}</small>` : g ? '<small>Same</small>' : ''}</span>${ic('go', 'go')}</button>`; };
  const x = kind === 'all' ? null : Va.compare(s, kind), small = x ? x.rows.filter(y => Math.abs(y.now) < 0.01 * now && Math.abs(y.now - (y.was ?? 0)) < 0.01 * now) : [], big = x?.rows.filter(y => !small.includes(y)) || [], p = x?.split;
  const body = x ? `${p ? `<h3>Why it changed since ${b}</h3><section class="pan list">${fig(p.more < 0 ? 'Fewer pairs sold' : 'More pairs sold', sg(p.more), `${fmt(p.n)} pairs, ${fmt(p.n0)} in ${b}`)}${row({ a: 'vary', id: 'vary', t: p.each < 0 ? 'Each pair cost less' : 'Each pair cost more', sub: `${kr(Math.round(p.per[0]))}, ${kr(Math.round(p.per[1]))} in ${b}. See why`, v: sg(p.each) })}</section>` : ''}<h3>${g ? 'What it is, largest change first' : 'What it is'}</h3><section class="pan list cl">${big.map(line).join('')}${small.length ? fold('Smaller costs', small.map(line).join(''), kr(small.reduce((a, y) => a + y.now, 0))) : ''}</section>`
    : `<h3>What it is</h3><section class="pan list cl">${['fixed', 'vary'].map(k => { const e = Va.even(h)[k], d = g ? e - Va.even(g)[k] : 0; return `<button class="row" data-a="costpart" data-id="${k}"><span class="t">${PARTS[k][0]}<small>${PARTS[k][1]}</small></span><span class="a">${kr(e)}${g ? `<small class="${d > 0 ? 'neg' : 'pos'}">${sg(d)}</small>` : ''}</span>${ic('go', 'go')}</button>`; }).join('')}</section>`;
  open(`${title(PARTS[kind][0])}<section class="pan"><p class="mut sm" id="cs-t"></p><p class="val" style="text-align:left" id="cs-n"></p><div class="chart" id="cs-c"></div></section>${was === null ? '' : say(`${Math.abs(now - was) < 1 ? `The same as in ${b}.` : `${kr(Math.abs(now - was))} ${now > was ? 'more' : 'less'} than in ${b}.`} ${PARTS[kind][1]}.`)}${body}<button class="pri" data-a="shut">Done</button>`);
  const tell = j => { const y = s.history[from + j]; if (y) { slot('cs-t', E.dated(y.m)); slot('cs-n', kr(sums[j])); } }; if (sums.length > 1) monthly($('cs-c'), { data: sums.map((v, j) => ({ x: mlabel(s.history[from + j].m), y: v, avg: sums.reduce((a, c) => a + c, 0) / sums.length })), onPick: j => tell(j ?? sums.length - 1), label: `${PARTS[kind][0]}, month by month: ${sums.map((v, j) => `${E.monthName(s.history[from + j].m)} ${kr(v)}`).join(', ')}` }); tell(sums.length - 1);
}
const costList = () => { const x = pairNow(); return `<h3>Variable costs, a pair</h3><section class="pan list">${wline(buys() ? 'From the supplier' : 'Material', kr(x.goods), buys() ? 'Freight and customs included' : '')}${wline('Delivery', kr(x.ship), 'Only pairs sold online')}</section><h3>Fixed costs, a month</h3><section class="pan list">${upcoming()}${abroadPays()}${wline('Together', kr(Math.max(0, Up.settled(s) - Price.help(s))), '', 'sum')}</section>`; }, numbersRow = () => `<section class="pan list icons">${row({ a: 'numbers', icon: 'bars', t: 'Your numbers', sub: 'Capacity, season and every month' })}</section>`;
function pricingSheet() {
  const x = last() && Price.advice(s), c = x?.c && pairAhead(x.c), old = x?.c?.past, mc = c && c.avc + (s.plan.place === 'factory' ? x.mc - x.c.avc : 0); if (!c) return open(`${toolTop('costs')}${evenPart()}${varyRow()}${costList()}${say('When you have sold something, you also see how the cost of a pair changes with the volume.')}${numbersRow()}`);
  const w = seller() && Price.words(s, x), want = seller() && Price.wants(s, x), el = seller() && x.el, q = Math.round(c.q), two = c.web && c.shop, own = s.plan.place === 'factory';
  const pair = (name, f) => { const a = c.web && kr(f(c.web)), b = c.shop && kr(f(c.shop)); return two ? `<div class="row"><span class="t">${name}</span><span class="a">${a}</span><span class="bd">${b}</span></div>` : `<div class="row"><span class="t">${name}</span><span class="a">${a || b || '\u2013'}</span></div>`; };
  const sum = f => pair('Contribution per pair', f).replace('class="row"', 'class="row sum"');
  const pt = Price.points(c), pcs = n => `${fmt(n)}${NB}${Math.round(n) === 1 ? 'pair' : 'pairs'}`, marks = [
    { id: 'even', n: 1, name: 'Break-even volume', q: pt.fits ? pt.even : null, v: pt.even === null ? 'None' : pcs(pt.even), sub: pt.even === null ? 'The price doesn\u2019t cover the variable cost, so no volume is enough' : `The smallest volume without a loss. Price meets ATC${pt.fits ? '' : ', but there is no room for that many'}` },
    { id: 'scale', n: 2, name: 'Minimum efficient scale', q: pt.scale, v: pt.scale === null ? 'None' : pcs(pt.scale), sub: `From here ATC is within ${Price.NEAR * 100}% of its lowest, ${kr(pt.low)}. More pairs hardly make each one cheaper` },
    { id: 'room', n: 3, name: 'Capacity limit', q: c.room, v: pcs(c.room), sub: `${own ? 'What staff and lines can make' : 'What the storage holds'}. More than this takes ${own ? 'more staff or another line' : 'larger premises'}` },
    { id: 'you', n: 0, name: 'You', q: Math.min(c.room, c.q), v: pcs(q), sub: pt.safety === null ? 'Pairs sold a month' : pt.safety >= 0 ? `Margin of safety ${pctf(pt.safety)}. Sales can fall that much before there is a loss` : `${pcs(Math.max(1, pt.even - q))} short of break-even` },
    { id: 'shut', n: 4, name: 'Shutdown point', q: null, v: kr(pt.shut), sub: c.price < c.avc ? 'You are below it. Each pair sold makes the loss larger' : 'Price equals AVC. Below this price it is better to sell nothing at all' }];
  open(`${toolTop('costs')}${evenPart()}${varyRow()}${w ? `<section class="pan"><p class="mut sm">Your sales manager\u2019s view</p><h2>${w.title}</h2><p style="margin-top:4px">${w.why}</p>${want ? `<button class="sec" data-a="useprice" data-id="${want.to}" style="margin-top:12px">Set the price to ${kr(want.to)}</button>` : ''}</section>` : ''}
    <h3>Costs for a pair, with your choices now</h3><section class="pan"><p class="mut sm" id="pr-t"></p><p class="val" id="pr-n" style="text-align:left"></p><div class="chart" id="pr-c"></div><div id="pr-s" style="margin-top:14px"></div></section>
    <h3>Points on the curve</h3><section class="pan list" style="--in:50px">${marks.map(m => `<button class="row" data-a="prpoint" data-id="${m.id}" aria-pressed="false"><span class="ptn ${m.n ? '' : 'dot'}">${m.n || ''}</span><span class="t">${m.name}<small>${m.sub}</small></span><span class="a">${m.v}</span></button>`).join('')}</section>
    ${Price.help(s) ? say(`The chart is for ${C.country}. The other countries pay ${kr(Price.help(s))} of the shared costs a month.`) : ''}${say('Touch a point to see it in the chart, or drag along the curve. The shaded box is what you earn before tax: the pairs times the distance between price and ATC. It turns red when that is a loss.')}
    <h3>What a pair costs</h3>
    <section class="pan list">${fig('Average fixed cost (AFC)', kr(c.afc), `${kr(c.fixed)} a month over ${fmt(q)} pairs`)}${fig('Average variable cost (AVC)', kr(c.avc), 'Goods and delivery', own ? 'Your staff are paid by the month whatever they make, so their wages count as fixed here.' : '')}${fig('Average total cost (ATC)', kr(c.atc), c.price ? `You get ${kr(c.price)} on average` : '', '', 'sum')}</section>
    ${say(c.price < c.avc ? 'The price is below the average variable cost. Every pair makes the loss larger.' : c.price < c.atc ? 'The price is between AVC and ATC. Each pair helps to pay the fixed costs, but not enough to cover them. That works for a while, not for years.' : 'The price is above ATC, so there is a profit before tax.')}
    <h3>One more pair</h3><section class="pan list">${el?.clear ? fig('Marginal revenue', span([0.8, 1.25].map(k => G.round2(Math.max(0, c.price * (1 - 1 / (x.el.e * k)))))), `At an elasticity of about ${x.el.e.toFixed(1)}`) : ''}${fig('Marginal cost', kr(mc), own && x.wage ? 'If you grow for good, with the staff and line it takes' : 'Goods and delivery')}</section>
    ${say(!seller() ? 'A sales manager weighs the marginal cost against the marginal revenue, and suggests a price.' : el?.clear ? `The elasticity comes from ${x.el.n === 1 ? 'your last price change' : `your last ${x.el.n} price changes`}, weighed with what is usual for a company that sells like yours, about ${Price.trade(s).toFixed(1)}. Customers need time to come and go, so the manager counts on them reacting somewhat more over the years.` : 'The marginal revenue needs a price elasticity, and that is measured from your own price changes.')}
    ${two ? `<h3>Online and to shops</h3><div class="cols bcols"><span></span><span>Online</span><span>Shops</span></div>` : ''}${two ? `<section class="pan list">${pair('Price', y => y.price)}${pair('Variable cost', y => y.avc)}${sum(y => y.left)}</section>${say(`Shops pay ${Math.round(C.wholesaleShare * 100)}% of your price, but there is no delivery to a customer. One price list decides both.`)}` : ''}
    <section class="pan list">${fold('Fixed costs, one by one', upcoming() + abroadPays(), `${kr(c.fixed)} a month with your choices now`)}${fold(`Closed months, ${old.months > 1 ? `${E.monthName(old.from)} to ${E.monthName(old.to)}` : E.monthName(old.to)}`, wline('Fixed costs a month', kr(old.fixed), 'Before interest') + wline('Average variable cost', kr(old.avc)) + wline('Average total cost', kr(old.atc), `At ${pcs(q)} a month`) + wline('What you got for a pair', kr(old.price)), 'To compare with')}</section>${numbersRow()}`);
  const at = Math.max(1, Math.min(c.room, c.q)), more = mc > c.avc + 1, name = id => dlg.querySelectorAll('[data-a=prpoint]').forEach(e => e.setAttribute('aria-pressed', e.dataset.id === id));
  let chosen = null; const light = n => dlg.querySelectorAll('.pt').forEach(e => e.classList.toggle('on', +e.dataset.n === n));
  const move = costPicture($('pr-c'), { of: v => Price.atc(c, v), price: c.price, room: c.room, at, even: pt.even, unit: pcs, label: `Average total cost against volume. You sell ${fmt(q)} pairs at an average cost of ${kr(c.atc)} and a price of ${kr(c.price)}. ${marks.map(m => `${m.name}: ${m.v}`).join('. ')}.`,
    lines: [{ name: 'Price', v: c.price, c: 'ink', dash: true }, ...(more ? [{ name: 'MC', v: mc, c: 'warn' }] : []), { name: more ? 'AVC' : 'AVC, MC', v: c.avc, c: 'mute' }],
    dots: [...marks.filter(m => m.n && m.q !== null).map(m => ({ n: m.n, q: m.q, v: Price.atc(c, m.q) })), { n: 4, q: c.room * 0.06, v: c.avc }],
    onPick: v => { if (!chosen) { name(null); light(0); } const n = v ?? c.q, a = Price.atc(c, n), each = c.price - a; slot('pr-n', kr(a)); slot('pr-t', v === null ? `ATC at ${pcs(q)} a month, as you sell now` : `ATC at ${pcs(Math.round(n))} a month`);
      slot('pr-s', strip([[each < 0 ? 'Loss per pair' : 'Profit per pair', kr(Math.abs(each))], [each < 0 ? 'Loss a month' : 'Profit a month', kr(Math.abs(each * n))]])); } });
  sheet.point = id => { const m = marks.find(y => y.id === id); chosen = id; name(id); light(m.n); move(m.q === null ? null : m.q); chosen = null; $('pr-t').scrollIntoView({ block: 'center', behavior: calmly() }); };
}

/* The DuPont formula: where the return on equity comes from, and which factor moved it. */
const DUP = { margin: ['Net margin', v => pctf(v), 'margin'], turnover: ['Asset turnover', v => v.toFixed(2) + '\u00d7', 'asset turnover'], lever: ['Equity multiplier', v => v.toFixed(2) + '\u00d7', 'equity multiplier'] };
const agoOf = d => d.back === 12 ? 'a year ago' : 'three months ago';
const dupontWords = d => { if (!d?.then) return ''; if (Math.abs(d.change) < 0.5) return `The return on equity is about the same as ${agoOf(d)}.`; const [, f, word] = DUP[d.most], up = d.now[d.most] > d.then[d.most];
  return `The return on equity went from ${pctf(d.then.roe)} to ${pctf(d.now.roe)} since ${agoOf(d)}. Most of it comes from the ${word}, which ${up ? 'rose' : 'fell'} from ${f(d.then[d.most])} to ${f(d.now[d.most])}.${d.most === 'lever' ? ` That is ${up ? 'more debt behind each krona of your own, not a better business' : 'less debt behind each krona of your own, not a worse business'}.` : ''}`; };
const dupontRow = (at = 0) => { const d = Eco.dupont(asOf(+at || s.history.length - 1)); return row({ a: 'dupont', id: at, t: 'DuPont formula', sub: d ? `${DUP.margin[1](d.now.margin)} margin \u00d7 ${d.now.turnover.toFixed(2)} turnover \u00d7 ${d.now.lever.toFixed(2)} multiplier` : 'Needs sales and equity above zero', v: d ? pctf(d.now.roe) : '\u2013' }); };
function dupontSheet(id) {
  const at = id === '' || id === undefined ? s.history.length - 1 : +id, v = asOf(at), d = Eco.dupont(v), t = d?.then;
  if (!d) return open(`${title('DuPont formula')}${say('It needs a closed month with sales, and equity above zero.')}`);
  const line = (k, name, f, c = '') => { const y = fig(name, f(d.now[k]), t ? `${f(t[k])} ${agoOf(d)}` : '', '', c); return y; }, part = k => line(k, DUP[k][0], DUP[k][1]), did = v => `${v >= 0.05 ? '+' : ''}${E.dec(v)} points`;
  open(`${title('DuPont formula')}<section class="pan"><p class="mut sm">Return on equity, ${E.monthName(s.history[at].m)}</p><p class="val" style="text-align:left">${E.dec(d.now.roe)}<small>%</small></p><p class="mut" style="margin-top:4px">${dupontWords(d) || 'Margin \u00d7 asset turnover \u00d7 equity multiplier. The formula shows where the return comes from.'}</p></section>
    <section class="pan list">${part('margin')}${part('turnover')}${line('roa', 'Return on assets', pctf, 'sum')}${part('lever')}${line('roe', 'Return on equity', pctf, 'sum')}</section>
    ${say(`Margin times turnover is the return on assets, and that times the multiplier is the return on equity. ${overMonths(Eco.returns(v))}, with the balance sheet at the end of ${E.monthName(s.history[at].m)}. The factors are shown rounded.`)}
    ${t && Math.abs(d.change) >= 0.05 ? `<h3>What moved it since ${agoOf(d)}</h3><section class="pan list">${Object.keys(DUP).map(k => `<div class="row"><span class="t">${DUP[k][0]}</span><span class="a">${did(d.by[k])}</span></div>`).join('')}<div class="row sum"><span class="t">Return on equity</span><span class="a">${did(d.change)}</span></div></section>` : ''}
    <h3>Three ways to a higher return</h3><section class="pan list icons">${row({ a: 'edit', id: 'price', icon: 'tag', t: 'Margin', sub: 'Earn more on each krona sold' })}${row({ a: 'edit', id: 'make', icon: 'box', t: 'Asset turnover', sub: 'Sell more with the same assets, or tie up less in stock' })}${row({ a: 'edit', id: 'loan', icon: 'bank', t: 'Equity multiplier', sub: 'Borrow more, or keep less money of your own in the company. The risk goes up' })}</section>`);
}
const dimRows = () => { const x = Eco.diminishing(s); return x.length ? `<h3>Diminishing returns</h3><section class="pan list">${x.map(y => term(y.name, y.extra.toFixed(1) + NB + 'kr', `With ${kr(y.low.spend)} a month a click cost ${y.first.toFixed(1)} kr on average. When you spent ${kr(y.high.spend)}, each click on top of that cost ${y.extra.toFixed(1)} kr. The first kronor reach those who are easiest to interest.`, '', `For each extra click, against ${y.first.toFixed(1)} kr at first`)).join('')}</section>` : ''; };
const bridgeList = h => `<section class="pan list">${R.bridge(h).filter((x, i) => !i || x[1]).map(x => `<div class="row"><span class="t">${x[0]}</span><span class="a">${num('b-' + x[0], x[1], 'signed')}</span></div>`).join('')}<div class="row sum"><span class="t">Change in cash</span><span class="a">${num('b-sum', h.b.cash - h.open.cash, 'signed')}</span></div></section>`;

/* ---------- Budget ---------- */
const pctf = v => E.dec(v) + '%';
const budgetNow = () => s.budgets[E.yearOf(s.month)];
const chip = y => `<span class="chip ${y.state}">${y.state === 'met' ? 'Met' : `${Math.abs(y.gap).toFixed(y.points ? 0 : 1)} below`}</span>`;
// A level's margin as a bar. The line marks what the owners require.
function marginBar(key, L, x, extra = '', of = s) {
  const v = B.margin(x[L.id], x.sales), want = of.want[L.id], y = B.judge(v, want), top = Math.max(want * 1.4, v, 10);
  return `<div class="mg"><div><span>${L.margin}</span>${chip(y)}<b>${num(key + 'm-' + L.id, v, 'pct')}</b></div><div class="bar2"><i class="${y.state}" style="width:${Math.max(0, v) / top * 100}%"></i><u style="left:${Math.min(99.4, want / top * 100)}%"></u></div><p>You require ${want}%${extra}</p></div>`;
}
/* The CFO's proposal: every line with what it builds on. The player approves it, or says what is wrong and gets a new one. */
const askCard = () => { const x = Prop.invite(s); return x ? `<section class="pan list icons">${row({ a: 'proposal', icon: 'coins', t: x.why === 'turn' ? 'Your CFO suggests a new budget' : 'Your CFO\u2019s proposal', sub: x.why === 'turn' ? x.text : 'Waiting for your decision' })}</section>` : E.has(s, 'cfo') && s.history.length && !s.over ? `<section class="pan list icons">${row({ a: 'proposal', icon: 'coins', t: 'Ask your CFO for a new budget', sub: budgetNow()?.by === 'cfo' ? `You approved the one you have in ${E.monthName(s.agreed?.m ?? 0)}` : 'From the closed months and today\u2019s costs' })}</section>` : ''; };
const notesNow = () => s.asked?.m === s.month ? s.asked.notes : [];
function proposalSheet() {
  const x = Prop.propose(s, notesNow()), t = x?.total, d = Prop.due(s); if (!x || !E.has(s, 'cfo')) return;
  const why = Object.fromEntries(x.lines.map(l => [l.k, l.text])), one = k => t[k] || why[k] ? `<div class="row"><span class="t">${B.LINES[k].name}<small>${why[k] || ''}</small></span><span class="a">${fmt(t[k])}</span></div>` : '';
  const sum = (k, name) => `<div class="row sum"><span class="t">${name}</span><span class="a ${t[k] < 0 ? 'neg' : ''}">${fmt(t[k])}</span></div>`;
  open(`${title(x.months === 12 ? `Budget for ${E.fy(x.b.year)}` : `Budget, ${E.monthName(x.b.from)}${x.months > 1 ? ' to December' : ''}`)}
    <section class="pan"><p class="mut sm">Your CFO proposes</p><p class="val ${t.l3 < 0 ? 'neg' : ''}" style="text-align:left">${fmt(t.l3)}<small>kr</small></p><p class="mut sm">Profit before tax (EBT), on sales of ${kr(t.sales)}</p>${d?.text ? `<p style="margin-top:8px">${d.text}.</p>` : ''}${x.asks.map(a => `<p style="margin-top:8px">${a}</p>`).join('')}</section>
    <h3>What you require</h3><section class="pan list">${x.wants.map(w => `<div class="row"><span class="t">${w.name}<small>You require ${w.want}%</small></span>${chip(w)}<span class="a">${pctf(w.value)}</span></div>`).join('')}</section>
    ${x.need.length ? `<section class="pan"><p class="mut sm">What it would take</p>${x.need.map(n => `<p style="margin-top:4px">${n}</p>`).join('')}</section>${x.canGrow && x.more ? `<section class="pan list icons">${row({ a: 'budgetwhy', id: 'grow', icon: 'bars', t: 'Ask for a budget that grows', sub: 'With what it takes, and what that costs' })}</section>` : ''}` : ''}
    ${x.changes.length ? `<h3>It only holds if you also decide this</h3><section class="pan list icons">${x.changes.map(c => row({ ...LINK[c.k](), a: 'budgetedit', t: LINK[c.k]().t, sub: c.text, v: undefined })).join('')}</section>` : ''}
    <h3>Line by line, in kr</h3>${B.LEVELS.map(L => `<section class="pan list">${L.lines.map(k => one(k) + (L.sums?.[k] ? sum(L.sums[k], B.SUMS[L.sums[k]]) : '')).join('')}${sum(L.id, L.result)}</section>`).join('')}
    ${say(`Built on the last ${x.base > 1 ? `${x.base} closed months` : 'closed month'}, today\u2019s costs and what you have decided. Your CFO doesn\u2019t know how the economy, the competitors or your next decisions will change it.`)}
    <button class="pri" data-a="budgetyes">Approve</button><button class="sec" data-a="budgetno">Disapprove</button>`);
}
const decided = mode => { ui.undo = null; s.asked = null; if (mode === 'follow' && tab !== 'money') { save(); draw(); shut(); return toast('Budget approved', 'See it in Reports', 'gobudget'); } leave(); ui.budget = s.month % 12 && mode === 'follow' ? 'follow' : 'set'; ui.report = 'budget'; ui.at = null; tab = 'money'; save(); draw(true); shut(); toTop(); };
function refuseSheet() {
  const n = notesNow(), left = n.length < 4;
  open(`${title('What is wrong with it?')}${left ? `<section class="pan list">${Prop.REASONS.map(x => row({ a: 'budgetwhy', id: x.id, t: x.name, sub: x.note })).join('')}</section>` : '<section class="pan"><p>Your CFO has changed it four times and has nothing more to offer. Change it yourself, or keep the budget you have.</p></section>'}
    <h3>Or decide yourself</h3><section class="pan list">${row({ a: 'budgetown', t: 'Change it myself', sub: 'The proposal becomes your budget, and you change the lines you want' })}${row({ a: 'budgetkeep', t: 'Keep the budget I have', sub: budgetNow()?.plan.sales ? `Sales of ${kr(B.total(budgetNow()).sales)}${budgetNow().auto ? ', from last year\u2019s result' : ''}` : 'It has no sales in it yet' })}</section>
    <button class="sec" data-a="proposal">Back to the proposal</button>`);
}
function budgetView() {
  const y = E.yearOf(s.month), fresh = !s.history.length, mode = fresh ? 'set' : ui.budget;
  const top = `${reportTop()}${fresh ? '' : seg('mode', [['follow', 'Follow-up'], ['set', `${E.fy(y)}`], ['ahead', 'Forecast']], mode, 'View')}`;
  return top + askCard() + (mode === 'set' ? setView() : mode === 'ahead' ? aheadView() : followView());
}
function growthCard(now, before, label) {
  if (!before) return '';
  const v = B.margin(now - before, before), g = B.judge(v, s.want.growth);
  return `<section class="pan mg"><div><span>${label}</span>${chip(g)}<b>${num('growth', v, 'pct')}</b></div><p>You require ${s.want.growth}%. Same months last year: ${kr(before)}</p></section>`;
}
function followView() {
  const at = ui.at ?? s.history.length - 1, from = ui.span === 'year' ? at - at % 12 : at, f = B.follow(s, from, at);
  const nav = period();
  if (!f) return `${nav}<section class="pan"><h2>No budget for this ${ui.span === 'year' ? 'period' : 'month'}</h2><p class="mut" style="margin-top:4px">The budget was added later in the game.</p></section>`;
  const { actual: a, budget: b } = f;
  const line = (k, name, sum) => `<div class="row ${sum ? 'sum' : ''}"><span class="t">${name}</span><span class="a ${sum && a[k] < 0 ? 'neg' : ''}">${num('f-' + k, a[k])}</span><span class="bd">${num('fb-' + k, b[k])}</span></div>`;
  return `${nav}${f.from > from ? `<p class="mut sm" style="padding-inline:16px">Counted from ${E.monthName(f.from)}, when the budget starts.</p>` : ''}
    ${gapCard(from, at)}${growthCard(a.sales, B.yearBefore(s, f.from, at), 'Sales growth')}
    <div class="cols bcols"><span></span><span>Result</span><span>Budget</span></div>
    ${B.LEVELS.map((L, i) => `<h3>${i + 1}. ${L.name}</h3><section class="pan list">${L.lines.map(k => (a[k] || b[k] ? line(k, B.LINES[k].name) : '') + (L.sums?.[k] ? line(L.sums[k], B.SUMS[L.sums[k]], true) : '')).join('')}${line(L.id, L.result, true)}
      <button class="lvl" data-a="level" data-id="${L.id}">${marginBar('f', L, a, b.sales ? `, budget ${pctf(B.margin(b[L.id], b.sales))}` : ', no sales budget yet')}${ic('go', 'go')}</button></section>`).join('')}
    <h3>Tax and result</h3><section class="pan list">${line('tax', 'Tax')}${line('net', 'Net profit', true)}<div class="lvl"><div class="mg"><div><span>Net margin</span><b>${num('fm-net', B.margin(a.net, a.sales), 'pct')}</b></div><p>${b.sales ? `Budget ${pctf(B.margin(b.net, b.sales))}` : 'No sales budget yet'}</p></div></div></section>`;
}
/* FP&A: what made the result differ from the budget, in parts that add up. */
const way = v => `${v < 0 ? '\u2212' : '+'}${short2(Math.abs(v))}`;
function gapCard(from, at) {
  if (!s.analyst) return ''; const x = Fp.gap(s, from, at); if (!x || !x.show.length) return ''; const d = x.d;
  return `<section class="pan gapc"><p class="mut sm">Profit before tax</p><h2>${Math.abs(d) < Math.max(1000, Math.abs(x.budget) * 0.02) ? 'In line with the budget' : `${short2(Math.round(Math.abs(d)))}${NB}kr ${d < 0 ? 'below' : 'above'} the budget`}</h2>${steps({ from: ['Budget', x.budget], rows: [...x.show.map(y => [y.t, y.v]), ...(Math.abs(x.rest) >= 1 ? [['The rest', x.rest]] : [])], to: ['Result', x.result] }, stepf([x.budget, x.result]))}</section>
    <section class="pan list">${fold('Behind the steps', x.parts.map(y => `<div class="row"><span class="t">${y.t}<small>${y.unit === 'pairs' ? `${fmt(Math.round(y.was))} ${NB}\u2192 ${fmt(Math.round(y.now))} pairs` : `${kr(Math.round(y.was))} \u2192 ${kr(Math.round(y.now))}`}</small></span><span class="a">${way(Math.round(y.v))}</span></div>`).join(''), 'Budget and result for each part')}</section>`;
}
/* FP&A: twelve months ahead as a range, if nothing more is decided. */
const span2 = l => { const [a, b] = Fp.loose(l), top = Math.max(Math.abs(a), Math.abs(b)), f = v => (top >= 1e6 ? (Math.abs(v) / 1e6).toFixed(2).replace(/\.?0+$/, '') : fmt(Math.abs(v))), m = v => (v < 0 ? '\u2212' : ''); return `${m(a)}${f(a)} to ${m(b)}${f(b)}${top >= 1e6 ? 'M' : ''}`; }, aheadKinds = [['rev', 'Revenue'], ['net', 'Profit'], ['cash', 'Cash']];
function aheadView() {
  if (!s.analyst) return `<section class="pan"><h2>Nobody looks ahead yet</h2><p class="mut" style="margin-top:4px">FP&A works out where revenue, profit and cash are heading over the next twelve months, and looks back at how well it held.</p></section><section class="pan list icons">${row({ a: 'helper', id: 'analyst', icon: 'bars', t: 'FP&A manager', sub: helperWord('analyst') || `${kr(helperPay('analyst'))} a month` })}</section>`;
  if (!Fp.ready(s)) return `<section class="pan"><h2>Too early to say</h2><p class="mut" style="margin-top:4px">It takes three closed months before there is anything to go by.</p></section>`;
  const z = Fp.ahead(s); if (!z) { lookAhead(); return `<section class="pan" id="ah-wait" aria-live="polite"><h2>Working it out</h2><p class="mut" style="margin-top:4px">FP&A goes through the next twelve months several times over. It takes a few seconds.</p></section>`; }
  const h = Fp.held(s, ui.ahead), low = z.low, m = (s.mail || []).find(x => x.k === 'an' && x.list?.some(y => y.c));
  return `<section class="pan trend">${seg('ahead', aheadKinds, ui.ahead, 'Figure')}<div class="vo" style="display:block"><div style="text-align:left"><p class="mut sm" id="ah-t"></p><b id="ah-n"></b><p class="mut sm" id="ah-r"></p></div></div><div class="chart" id="ah-c"></div><p class="mut sm" id="ah-m" style="margin-top:10px"></p></section>
    ${low.v < 0 ? `<section class="pan list">${fig('The account may go below zero', E.dated(low.m), `As low as ${kr(Fp.loose([low.v, 0, low.v])[0])} in a bad year`)}</section>` : ''}
    <section class="pan list icons">${row({ a: 'years', icon: 'bars', t: 'A bad and a good year', sub: 'And what it depends on' })}${row({ a: 'whatif', icon: 'gauge', t: 'What if', sub: 'Compare before you decide' })}${h ? row({ a: 'heldsheet', icon: 'check', t: 'How it held', sub: `${h.hit} of ${h.rows.length} ${h.rows.length > 1 ? 'months' : 'month'} inside the range` }) : ''}${m ? row({ a: 'mail', id: m.id, icon: 'mail', t: 'The latest email', sub: esc(m.s) }) : ''}</section>
    ${say('From today\u2019s plan, with the managers deciding as they usually do. Updated every month.')}`;
}
const past3 = (k, n = 6) => s.history.slice(-n).map(h => ({ m: h.m, y: k === 'cash' ? h.b.cash : k === 'net' ? h.pl.net : h.pl.revenue }));
function drawAhead() {
  if (!$('ah-c')) return; const k = ui.ahead, z = Fp.ahead(s); if (!z) return; const l = z.l, w = z.y[k], old = past3(k);
  $('ah-t').textContent = k === 'cash' ? `In the account, ${E.dated(l[l.length - 1].m)}` : 'The next twelve months'; $('ah-n').innerHTML = `${about2(w)}<small> kr</small>`; $('ah-r').textContent = `Likely ${span2(w.slice(1, 4))}`;
  const rest = `Bars: closed months. The line: what we expect. The area: where about half of the months end up.`;
  band($('ah-c'), { past: old.map(x => ({ x: mlabel(x.m), y: x.y })), next: l.map(x => ({ x: mlabel(x.m), lo: x[k][0], hi: x[k][2], mid: x[k][1] })), label: `${Fp.KINDS[k]}, twelve months ahead: ${l.map(x => `${E.monthName(x.m)} ${span2(x[k])}`).join(', ')}`, onPick: i => { slot('ah-m', i === null ? rest : i < old.length ? `${E.dated(old[i].m)}: ${kr(old[i].y)}` : `${E.dated(l[i - old.length].m)}: ${span2(l[i - old.length][k])} kr`); } });
}
/* FP&A works out the forecast once when a month begins: beside the page where that is possible, otherwise a little at a time. */
let looking2 = null;
function lookAhead() {
  if (!s.analyst || s.over || !Fp.ready(s) || s.analyst.sim?.m === s.month || looking2?.s === s) return; looking2?.end?.();
  const me = looking2 = { s }, j = Ah.begin(s), done = k => { me.end?.(); if (looking2 !== me) return; looking2 = null; if (s.month !== k.m || !s.analyst) return; Ah.finish(s, k); Fp.note(s); save(); if ($('ah-wait') || tab === 'home' && !busy) draw(); };
  const slow = async () => { for (;;) { await new Promise(r => setTimeout(r, busy || up() ? 250 : 60)); if (looking2 !== me) return; try { if (Ah.work(j)) return done(j); } catch (e) { console.error(e); return; } } };
  try { const w = new Worker(new URL('./ahead-worker.js', import.meta.url), { type: 'module' }); let on = true; me.end = () => { on = false; w.terminate(); }; w.onmessage = e => done(e.data); w.onerror = e => { e.preventDefault?.(); if (!on) return; me.end(); slow(); }; w.postMessage(j); setTimeout(() => { if (on && looking2 === me) { me.end(); slow(); } }, 60000); } catch { slow(); }
}
/* One figure, as exact as the forecast is. */
const about2 = y => { const v = y[2], gap = Math.max(1, y[3] - y[1]), step = Math.max(1000, 10 ** Math.floor(Math.log10(gap / 2))), n = Math.round(v / step) * step; return `${n < 0 ? '\u2212' : ''}${Math.abs(n) >= 1e6 ? `${(Math.abs(n) / 1e6).toFixed(step >= 1e6 ? 0 : step >= 1e5 ? 1 : 2)}M` : fmt(Math.abs(n))}`; };
/* A bad and a good year: how far apart, what makes the difference, and what the managers would do. */
const DEPENDS = { sales: ['Pairs sold', 'And what each pair leaves'], people: ['Staff', 'Wages, bonuses and new people'], ads: ['Ads', 'The managers spend more when they work'], one: ['Single large costs', 'Shops that can\u2019t pay, sold equipment'], rest: ['Everything else', 'Rent, wear, interest and the like'] };
function yearsSheet() {
  const z = Fp.ahead(s); if (!z) return; const k = ui.ahead, y = z.y[k], f = z.f, n = f.now, ends = [['price', 'Price', v => fmt(Math.round(v / 10) * 10)], ['ads', 'Ads a month', v => short2(Math.round(v / 1000) * 1000)], ...(E.buys(s) ? [] : [['workers', 'Production staff', fmt]]), ['reps', 'Sales team', fmt]].filter(x => Math.max(...[f.bad, f.good].map(y => Math.abs(y[x[0]] - n[x[0]]))) > n[x[0]] * 0.04), by = f.by.filter(x => x[1] >= 5), one = f.by.find(x => x[0] === 'one')?.[1] || 0, seen = Fp.aim(s), run = Object.keys(s.people?.rein || {}).length > 0;
  const clear = [one >= 15 && !s.strategy.insure && E.onCredit(s) ? 'Credit insurance would take away most of what a shop that can\u2019t pay costs.' : '', seen.n ? `${seen.n} ${seen.n > 1 ? 'forecasts have' : 'forecast has'} a whole year behind ${seen.n > 1 ? 'them' : 'it'}, and the range is ${seen.k > 1.1 ? 'wider' : seen.k < 0.9 ? 'narrower' : 'as wide as'}${seen.k > 1.1 || seen.k < 0.9 ? ' because of how they held' : ' they say it should be'}.` : 'After a year the range is set by how our own forecasts held.'].filter(Boolean).join(' ');
  open(`${title('A bad and a good year')}${seg('years', aheadKinds, k, 'Figure')}<section class="pan list">${fig('Good year', `${cut2(y[4])} kr`, 'One year in ten is better')}${fig('Expected', `${about2(y)} kr`, `Half of all years: ${span2(y.slice(1, 4))}`)}${fig('Bad year', `${cut2(y[0])} kr`, 'One year in ten is worse')}</section>
    <h3>What makes the difference</h3><section class="pan list">${by.map(([id, v]) => fig(DEPENDS[id][0], `${v}%`, DEPENDS[id][1])).join('')}</section>
    ${ends.length && run ? `<h3>What the managers would do</h3><section class="pan"><div class="wcmp" style="margin-top:0"><div class="hd1"><span>In a year</span><span>Weak</span><span>Strong</span></div>${ends.map(([id, t, g]) => `<div><span>${t}<small class="mut" style="display:block">Now ${g(n[id])}</small></span><span>${g(f.bad[id])}</span><span>${g(f.good[id])}</span></div>`).join('')}</div></section>` : ''}
    ${say(clear)}<button class="pri" data-a="shut">Done</button>`);
}
const cut2 = v => { const a = Math.abs(v), n = a >= 1e7 ? 1e6 : a >= 1e6 ? 1e5 : a >= 1e5 ? 1e4 : 1e3, x = Math.round(v / n) * n; return `${x < 0 ? '\u2212' : ''}${a >= 1e6 ? `${(Math.abs(x) / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M` : fmt(Math.abs(x))}`; };
/* How an earlier forecast held, month by month. */
function heldSheet() {
  const k = ui.ahead, h = Fp.held(s, k); if (!h) return; const off = h.over > h.under ? 'It was too careful.' : h.under > h.over ? 'It was too hopeful.' : '';
  open(`${title('How it held')}${seg('held', aheadKinds, k, 'Figure')}<section class="pan trend"><h2>${h.hit === h.rows.length ? 'All months were inside the range' : h.hit ? `${h.hit} of ${h.rows.length} months were inside the range` : 'No month was inside the range'}</h2><p class="mut sm" style="margin:4px 0 8px">The forecast from ${E.dated(h.m)}. Eight in ten should be. ${off}</p><div class="chart" id="hd-c"></div><p class="mut sm" id="hd-m" style="margin-top:10px"></p></section>${say(Coach.help(s) === 'real' ? 'FP&A only knows what the company knows, and the decisions since then weren\u2019t in it.' : 'The decisions made since then weren\u2019t in it. FP&A learns from every miss and widens or narrows the range.')}${(l => l.length ? `<h3>Whole years</h3><section class="pan list">${l.slice(0, 6).map(x => fig(`From ${E.dated(x.m)}`, cut2(x.v), `Said about ${about2(x.y)}, likely ${span2(x.y.slice(1, 4))}`)).join('')}</section>` : '')(Fp.past(s, k))}<button class="pri" data-a="shut">Done</button>`);
  sheet = { ...sheet, held: 1 }; band($('hd-c'), { past: [], next: h.rows.map(x => ({ x: mlabel(x.m), lo: x.lo, hi: x.hi, y: x.v })), label: 'The forecast and what happened', onPick: i => slot('hd-m', i === null ? 'The area is what was said, the dots what happened.' : `${E.dated(h.rows[i].m)}: ${kr(h.rows[i].v)}, forecast ${span2([h.rows[i].lo, 0, h.rows[i].hi])}`) });
}
/* What if: the same twelve months with other decisions. Nothing changes in the company until it is used. */
function whatSheet() {
  if (!Fp.ahead(s)) { lookAhead(); return toast('The forecast is being worked out'); }
  const own = s.plan.place === 'factory', ads = Ads.total(s.plan.ads), x = { price: s.plan.price, ads, orders: 100, lines: 0 }, top = Math.max(adTop(), ads * 2);
  const r1 = (id, t, sub, min, max, step, v) => `<div class="wr"><div class="ch"><span class="t">${t}<small>${sub}</small></span><b id="wi-${id}"></b></div><input type="range" data-what="${id}" aria-label="${t}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`, p = s.plan.price;
  open(`${title('What if')}${seg('whatk', aheadKinds, ui.ahead, 'Figure')}<section class="pan trend"><div class="chart" id="wi-c" style="margin-bottom:0"></div><div class="wcmp" id="wi-t"></div></section>
    <section class="pan wis">${r1('price', 'Price', 'Your customers react as they have before', Math.round(p * 0.7 / 10) * 10, Math.round(p * 1.3 / 10) * 10, 10, p)}${r1('ads', 'Ads a month', 'Divided as today', 0, top, 5000, ads)}${r1('orders', 'Orders', 'A weak or a strong year', 50, 150, 5, 100)}${own ? r1('lines', 'More lines', `With ${C.line.seats} people on each`, 0, 3, 1, 0) : ''}</section>
    <button class="pri" data-a="whatuse" id="wi-use">Use in the plan</button><button class="sec" data-a="shut">Done</button>`);
  sheet = { ...sheet, what: x }; paintWhat();
}
function paintWhat() {
  const x = sheet?.what; if (!x) return; const k = ui.ahead, a = Fp.ahead(s), b = a && Fp.ahead(s, { price: x.price, lines: x.lines, orders: x.orders / 100, ...(x.ads === Ads.total(s.plan.ads) ? {} : { ads: x.ads }) }), same = x.price === s.plan.price && x.ads === Ads.total(s.plan.ads) && !x.lines; if (!a) return;
  dlg.querySelectorAll('input[data-what]').forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
  slot('wi-price', kr(x.price)); slot('wi-ads', kr(x.ads)); slot('wi-orders', x.orders === 100 ? 'As expected' : `${x.orders > 100 ? '+' : '\u2212'}${Math.abs(x.orders - 100)}%`); slot('wi-lines', x.lines ? `+${x.lines}` : 'None');
  band($('wi-c'), { past: past3(k, 3).map(y => ({ x: mlabel(y.m), y: y.y })), next: b.l.map(y => ({ x: mlabel(y.m), lo: y[k][0], hi: y[k][2], mid: y[k][1] })), then: a.l.map(y => ({ lo: y[k][0], hi: y[k][2] })), label: 'With and without the changes' });
  const line = (t, f) => `<div><span>${t}</span><span>${f(a)}</span><b>${f(b)}</b></div>`; $('wi-t').innerHTML = `<div class="hd1"><span>Twelve months</span><span>As planned</span><span>What if</span></div>${line('Revenue', l => about2(l.y.rev))}${line('Net profit', l => about2(l.y.net))}${line('Cash at the end', l => about2(l.y.cash))}`;
  $('wi-use').disabled = same; $('wi-use').textContent = same ? 'Change a price, ads or lines to use it' : 'Use in the plan';
}
function setView() {
  const g = budgetNow(); if (!g) return '';
  const t = B.total(g), n = B.last(g) - g.from + 1, before = B.yearBefore(s, g.from, B.last(g));
  const sub = k => k === 'sales' ? `Spread over ${n === 12 ? 'the year' : `${n} months`} by season` : B.LINES[k].by === 'share' ? `${pctf(g.plan[k])} of sales` : `${kr(g.plan[k])} a month`;
  return `${n < 12 ? `<p class="mut sm" style="padding-inline:16px">Covers ${E.monthName(g.from)} to December.</p>` : ''}
    ${t.sales ? '' : `<section class="pan"><h2>${s.history.length ? 'Set your sales budget' : 'The sales can wait'}</h2><p class="mut" style="margin-top:4px">${s.history.length ? 'You have real orders to go by now. Work it out in pairs under Break-even, or tap Sales and choose an amount.' : 'Your costs are filled in. Sell for a month or two first if you like, then come back when you know what the orders look like.'}</p></section>`}
    <section class="pan list">${row({ a: 'tool', id: 'goal', t: 'Break-even and price', sub: 'In the pricing tools' })}</section>
    <h3>What you require as owner</h3><section class="pan list">${[...B.LEVELS.map(L => [L.id, L.margin]), ['growth', 'Sales growth a year']].map(([k, name]) => `<button class="row" data-a="want" data-id="${k}"><span class="t">${name}${k === 'growth' && !before ? '<small>Counts from ${E.fy(2)}</small>' : ''}</span><span class="v">${s.want[k]}%</span>${ic('go', 'go')}</button>`).join('')}</section>
    ${growthCard(t.sales, before, 'Budgeted sales growth')}
    ${B.LEVELS.map((L, i) => { const gap = B.room(t, L.id, s.want[L.id]);
    return `<h3>${i + 1}. ${L.name}</h3><section class="pan list">${L.lines.map(k => `<button class="row" data-a="line2" data-id="${k}"><span class="t">${B.LINES[k].name}<small>${sub(k)}</small></span><span class="v">${num('s-' + k, t[k])}</span>${ic('go', 'go')}</button>${L.sums?.[k] ? `<div class="row sum"><span class="t">${B.SUMS[L.sums[k]]}</span><span class="a ${t[L.sums[k]] < 0 ? 'neg' : ''}">${num('s-' + L.sums[k], t[L.sums[k]])}</span></div>` : ''}`).join('')}
      <div class="row sum"><span class="t">${L.result}</span><span class="a ${t[L.id] < 0 ? 'neg' : ''}">${num('s-' + L.id, t[L.id])}</span></div>${t.sales ? `<div class="lvl">${marginBar('s', L, t, `. ${roomText(gap)}`)}</div>` : ''}</section>`; }).join('')}
    <h3>Tax and result</h3><section class="pan list"><div class="row"><span class="t">Tax<small>${pc1(E.TAX)} of the profit</small></span><span class="a">${num('s-tax', t.tax)}</span></div><div class="row sum"><span class="t">Net profit</span><span class="a ${t.net < 0 ? 'neg' : ''}">${num('s-net', t.net)}</span></div><div class="lvl"><div class="mg"><div><span>Net margin</span><b>${num('sm-net', B.margin(t.net, t.sales), 'pct')}</b></div></div></div></section>
    ${ui.undo ? '<button class="sec" data-a="undo">Undo, use my earlier budget</button>' : `<button class="sec" data-a="refill">${before ? 'Start again from last year\u2019s result' : 'Fill in today\u2019s fixed costs'}</button>`}
    <p class="mut sm" style="padding-inline:16px">${g.by === 'cfo' ? 'Your CFO\u2019s proposal, approved by you. You can still change every line.' : 'The sales are your own estimate. Costs per month are what you pay today, or what you paid last year.'}</p>`;
}
const roomText = gap => gap >= 0 ? `${kr(gap)} to spare` : `${kr(-gap)} too much cost`;
function budgetEdit(k, want) {
  const L = want ? B.LEVELS.find(x => x.id === k) : B.LEVELS.find(x => x.lines.includes(k)), g = budgetNow(), by = want ? 'share' : B.LINES[k].by;
  const v = want ? s.want[k] : g.plan[k];
  const [max, stepBy] = want ? [100, 1] : by === 'year' ? [Math.max(buys() ? 2e6 : 12e6, Math.ceil(v * 2 / 1e6) * 1e6), buys() ? 10000 : 50000] : by === 'share' ? [k === 'material' ? 60 : 30, 0.5] : [Math.max(100000, Math.ceil(v * 2.5 / 50000) * 50000), 1000];
  const name = want ? (L ? L.margin : 'Sales growth') : B.LINES[k].name;
  open(`${title(name)}<section class="pan"><p class="val" id="val"></p><input type="range" id="b-${k}" data-b="${k}" aria-label="${name}" min="0" max="${max}" step="${stepBy}" value="${v}"><div class="ends"><span>0</span><span>${by === 'share' ? max + '%' : kr(max)}</span></div></section>${say('')}
    ${L ? '<section class="pan" id="b-mg"></section>' : ''}${!want && SPEND[k] ? `<h3>Change what you actually spend</h3>${links(SPEND[k])}` : ''}<button class="pri" data-a="shut">Done</button>`);
  sheet.budget = k; sheet.want = want; paintBudget();
}
const WANTS = {
  l1: () => { const price = E.materialCost(s) / (1 - s.want.l1 / 100); return `Sales minus material and goods, as a share of sales. A pair costs you ${kr(E.materialCost(s))} ${buys() ? 'from the supplier' : 'in material'} now, so you need to get at least ${kr(Math.ceil(price))} a pair on average. Online you get ${kr(E.shelfPrice(s))} and shops pay ${kr(s.plan.price * C.wholesaleShare)}.`; },
  l2: () => 'What is left after production staff, deliveries and production lines. Staff without work and empty lines pull it down. Wear on the lines comes later, as depreciation.',
  l3: () => `EBT as a share of sales: what is left after marketing, salaries, office, depreciation and interest. After tax this is ${pctf(s.want.l3 * (1 - E.TAX))} net.`,
  growth: () => `How much more you should sell than in the same months the year before. It counts from ${E.fy(2)}.`,
};
// A budget line is only a plan. These are the decisions that move the real cost.
const SPEND = { material: ['quality', 'price'], staff: ['workers'], delivery: ['delivery'], lines: ['lines'], wear: ['lines'], ads: ['channels'], team: ['reps', 'service'], office: ['managers'], interest: ['loan'] };
const HINT = {
  sales: g => { const p = g.plan.sales, n = B.last(g) - g.from + 1, a = p ? ` ${kr(p)} is ${kr(Math.round(p / n / 1000) * 1000)} a month on average, the same as ${fmt(p / n / E.shelfPrice(s))} pairs at your online price or ${fmt(p / n / (s.plan.price * C.wholesaleShare))} at the price to shops.` : ''; const b = B.yearBefore(s, g.from, B.last(g)), o = b && b * (1 + s.want.growth / 100); return b ? `Same months last year: ${kr(b)}. Your requirement is at least ${kr(o)}.${a}` : `Your own estimate of sales online and to shops together. Busy months get a larger part than quiet ones.${a}`; },
  material: () => { const u = E.materialCost(s); return `At your price now, ${buys() ? 'the supplier\u2019s price' : 'material'} is ${pctf(u / E.shelfPrice(s) * 100)} of an online sale and ${pctf(u / (s.plan.price * C.wholesaleShare) * 100)} of a sale to shops.`; },
  staff: () => `You have ${s.workers} production staff, ${kr(St.wages(s, 'workers'))} a month.`,
  delivery: () => `${kr(S.choice(s, 'delivery').cost)} for every pair sold online with your delivery time, nothing for shops.`,
  lines: () => `Space for the lines, ${kr(E.lineRent(s))} a month each, and you have ${s.lines}.${E.repairs(s) ? ` Repairs of old lines cost ${kr(E.repairs(s))}.` : ''}`,
  wear: () => `A new line costs ${kr(E.lineCost(s))}, spread over ${C.line.life / 12} years, ${kr(E.lineWear(s))} a month. It lowers EBIT, not EBITDA, and no money leaves the account.`,
  ads: () => `Your plan now costs ${kr(adsCost())} a month.`,
  team: () => `Sales team and customer service cost ${kr(St.wages(s, 'reps') + St.serving(s).cost)} a month now.`,
  office: () => `${kr(E.officeCost(s) + here().rent + E.managerCost(s))} a month now, managers included. The office grows with ${kr(Pay.cost(s, C.overhead.perHead))} for each person over ${C.overhead.freeHeads}. Above ${C.overhead.crowd[0]} people each one costs more, since a large company needs more that keeps it together.`,
  other: () => `A new model costs ${kr(E.modelCost(s))} in total. Notice pay and fees also end up here.`,
  interest: () => `${(E.rate(s) * 100).toFixed(1)}% a year on the loan, about ${kr(s.b.loan * E.rate(s) / 12)} a month now.${E.saving(s) ? ` The bank pays about ${kr(E.saving(s))} a month on your balance.` : ''}`,
};
function paintBudget() {
  const k = sheet?.budget; if (!k) return;
  const g = budgetNow(), t = B.total(g), L = sheet.want ? B.LEVELS.find(x => x.id === k) : B.LEVELS.find(x => x.lines.includes(k));
  const by = sheet.want ? 'share' : B.LINES[k].by, v = sheet.want ? s.want[k] : g.plan[k], input = $('b-' + k);
  slot('val', by === 'share' ? `${+v.toFixed(1)}<small>%</small>` : `${fmt(v)}<small>kr${by === 'month' ? ' a month' : ''}</small>`);
  slot('say', sheet.want ? WANTS[k]() : HINT[k](g));
  input.style.setProperty('--p', v / input.max * 100 + '%'); input.setAttribute('aria-valuetext', $('val').textContent);
  if (L && !t.sales) slot('b-mg', '<p class="mut sm">The margin appears when you have estimated the sales.</p>');
  if (L && t.sales) slot('b-mg', marginBar('s', L, t, `. ${roomText(B.room(t, L.id, s.want[L.id]))}`).replace('<span>', '<span>Budget: ').replace('Budget: ' + L.margin[0], 'Budget: ' + (L.margin.startsWith('EBT') ? 'E' : L.margin[0].toLowerCase())));
  if (L && t.sales) document.querySelectorAll('#b-mg [data-n]').forEach(e => setNum(e, e.dataset.n, +e.dataset.to, 'pct', { now: true }));
}
function levelSheet(id) {
  const L = B.LEVELS.find(x => x.id === id), h = s.history.slice(-12), of = x => { const a = B.actual(x.pl); return B.margin(a[id], a.sales); };
  const at = ui.at ?? s.history.length - 1, f = B.follow(s, ui.span === 'year' ? at - at % 12 : at, at), a = f.actual, b = f.budget;
  const worst = L.lines.map(k => { const now = B.margin(a[k], a.sales), plan = B.margin(b[k], b.sales); return { k, now, plan, d: k === 'sales' ? 0 : now - plan }; }).filter(x => x.k !== 'sales' && (x.now || x.plan));
  open(`${title(L.margin)}<section class="pan"><p class="val" id="ts-n" style="text-align:left"></p><p class="mut sm" id="ts-t"></p><div class="chart" id="ts-c"></div></section>
    ${say(`${roomText(B.room(a, id, s.want[id]))} against the requirement of ${s.want[id]}% ${ui.span === 'year' ? 'so far this year' : 'this month'}.`)}
    <h3>Cost as a share of sales</h3><div class="cols bcols"><span></span><span>Result</span><span>Budget</span></div><section class="pan list">${worst.map(x => `<div class="row"><span class="t">${B.LINES[x.k].name}</span><span class="a">${pctf(-x.now || 0)}</span><span class="bd">${pctf(-x.plan || 0)}</span></div>`).join('')}</section>`);
  const pick = i => { const x = h[i ?? h.length - 1]; slot('ts-n', pctf(of(x))); slot('ts-t', `${E.monthName(x.m)} ${E.calendar(x.m)}`); };
  if (h.length > 1) chart($('ts-c'), { type: 'bar', data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: L.margin, onPick: pick, axis: v => Math.round(v) + '%' }); else pick();
}

/* ---------- Strategy ---------- */
const showT = (y, v) => y.points ? `${Math.round(v)} of 100` : y.id === 'growth' || y.id.startsWith('l') || y.id === 'solidity' || y.id === 'delivered' ? (Number.isInteger(v) ? v + '%' : pctf(v)) : v;
/* What the total on the slider means in money that moves. */
const loanWord = () => `${s.b.loan ? `You owe ${kr(s.b.loan)} now` : 'You owe nothing now'}${s.plan.loan ? s.plan.loan > 0 ? `, and get ${kr(s.plan.loan)} ${s.b.loan ? 'more ' : ''}when ${E.monthName(s.month)} closes` : `, and pay back ${kr(-s.plan.loan)} when ${E.monthName(s.month)} closes` : ''}.`;
const bankRule = () => (s.b.loan + s.plan.loan > 0 ? ` As long as there is a loan, the bank stops what would take the solidity below ${C.bank.solid}%. It is ${Math.round(E.solidity(s.b))}% now.` : '');
const limitText = () => `The bank lends up to ${kr(E.loanCaps(s).bank)}, based on your equity, profits and sales.`;
const underText = () => { const n = C.bank.under - s.under; return n > 1 ? `If it stays below zero, the bank stops the company in ${n} months.` : `If it is still below zero when ${E.monthName(s.month)} closes, the bank stops the company.`; };
const solidityText = () => `${s.under ? `The company owes more than it owns, so the solidity is negative. ${underText()} ` : ''}Everything you owe counts as debt: loans ${kr(s.b.loan)}, supplier bills ${kr(s.b.payables)} and tax ${kr(s.b.taxDebt)}. ${limitText()}`;
const AIMS = {
  solidity: { name: 'Solidity', icon: 'shield', max: 100, note: 'Your own money as a share of everything the company owns. High solidity means low interest and a company that survives bad months. Low solidity means you grow with borrowed money.' },
  satisfaction: { name: 'Customer satisfaction', icon: 'chat', max: 100, points: true, note: 'Happy customers come back and buy again without marketing. Unhappy ones leave, and you notice it months later. It also moves your reputation, slowly.' },
  delivered: { name: 'Orders delivered', icon: 'truck', max: 100, note: 'Share of orders you could deliver from stock. The rest are lost sales, and they make customers less satisfied.' },
};
// The three strategic targets right now. Delivered orders are counted from January.
function aimsNow() {
  const m = s.month - 1, year = m < 0 ? null : s.history.slice(s.month % 12 === 0 ? m : m - m % 12);
  const v = { solidity: E.solidity(s.b), satisfaction: Math.round(s.sat), delivered: year ? S.delivered(year) : null };
  return Object.keys(AIMS).map(id => ({ id, ...AIMS[id], value: v[id], want: s.want[id], ...(v[id] === null ? {} : B.judge(v[id], s.want[id])) }));
}
const aimBar = (y, key = 'aim') => `<div class="mg"><div><span>${y.name}</span>${y.value === null ? '' : chip(y)}<b>${y.value === null ? '\u2013' : y.points ? num(key + y.id, Math.round(y.value)) : num(key + y.id, y.value, 'pct')}</b></div><div class="bar2"><i style="width:${Math.max(0, Math.min(100, y.value || 0))}%"></i><u style="left:${Math.min(99.4, y.want)}%"></u></div><p>Your target is ${showT(y, y.want)}</p></div>`;
function aimsView() {
  const st = B.standing(s), money = st?.rows.filter(x => !(x.id in AIMS)), c = k => S.choice(s, k), d = s.strategy;
  return `${visionCard()}<h3>Targets</h3><section class="pan list aims">${aimsNow().map(y => `<button class="lvl" data-a="target" data-id="${y.id}">${aimBar(y)}${ic('go', 'go')}</button>`).join('')}
    ${row({ a: 'gobudget', t: 'Margins and growth', sub: money ? `${money.filter(x => x.state === 'met').length} of ${money.length} met so far this year. Set in Budget` : 'Set in Budget' })}</section>
    <h3>Risk and return</h3><section class="pan list icons">${riskRows()}</section>
    <h3>Choices that take you there</h3><section class="pan list icons">
    ${[{ id: 'delivery', icon: 'truck', t: 'Delivery time', sub: `${kr(c('delivery').cost)} for each online pair`, v: c('delivery').short },
      ...(s.plan.place === 'home' ? [] : [{ id: 'service', icon: 'chat', t: 'Customer service', sub: c('service').cost ? `${kr(c('service').cost)} a month` : 'No cost', v: c('service').short },
      { id: 'terms', icon: 'clock', t: 'Payment terms for shops', sub: 'How long shops may wait to pay', v: c('terms').short }]),
      { id: 'dividend', icon: 'coins', t: 'Dividend to you', sub: 'Share of the profit, paid in January', v: d.dividend ? d.dividend + '%' : 'None' }].map(x => row({ a: 'edit', ...x })).join('')}</section>
    <p class="mut sm" style="padding-inline:16px">You can change these at any time. They apply from the month you close next, and the yearly review measures how you did.</p>`;
}
const lasts = x => x.months < 0.05 ? 'None' : `${x.months.toFixed(1)} months`;
const riskRows = () => { const x = S.risk(s); return row({ a: 'risk', icon: 'gauge', t: 'Financial risk', sub: { Low: 'The company can take a few bad months', Medium: 'A few bad months would be felt', High: 'Little room for a bad month' }[x.level], v: x.level }) + row({ a: 'risk', icon: 'percent', t: 'Return on equity', sub: 'Net profit on your own money, 12 months', v: x.roe === null ? '\u2013' : num('roe', x.roe, 'pct') }); };
function riskSheet() {
  const x = S.risk(s), part = (k, t, note, v) => `<div class="row"><span class="t">${t}<small>${note}</small></span><span class="a">${v}${x.parts[k] === null ? '' : `<small class="lv l${x.parts[k]}">${['Low', 'Medium', 'High'][x.parts[k]]} risk</small>`}</span></div>`;
  open(`${title('Risk and return')}<section class="pan"><p class="mut sm">Financial risk</p><p class="val" style="text-align:left">${x.level}</p></section>
    <section class="pan list">${part('solid', 'Solidity', 'Own money as a share of all assets', pctf(x.solid))}${part('months', 'Cash without sales', `Your fixed costs are about ${kr(Math.round(x.bills / 1000) * 1000)} a month`, lasts(x))}${part('safety', 'Safety margin', x.safety === null ? 'Needs a closed month' : x.breakEven === null ? 'Each pair sells below its cost' : `Break-even is at sales of ${kr(Math.round(x.breakEven / 1000) * 1000)} a month`, x.safety === null ? '\u2013' : pctf(x.safety))}</section>
    ${say(`The safety margin is how much sales can fall before you make a loss. Costs and sales are from the last three closed months.`)}
    <h3>Return</h3><section class="pan list">${s.history.length ? (y => FIGS.roe(y) + dupontRow(s.history.length - 1) + FIGS.roce(y))(figsAt(s.history.length - 1)) : fig('Return on equity', '\u2013', 'Needs a closed month')}</section>
    ${say('Loans can raise the return on equity, because you earn on other people\u2019s money, but they also raise the risk. High return with low risk is rare and hard to keep.')}
    <h3>Debt against earnings</h3><section class="pan list"><div class="row"><span class="t">Net debt to EBITDA<small>${!s.history.length ? 'Needs a closed month' : x.debt <= 0 ? 'More cash than loans, so there is no net debt' : x.leverage === null ? 'EBITDA is below zero, so nothing is earned to repay with' : `Loan minus cash, ${kr(x.debt)}. Years of EBITDA it would take to repay`}</small></span><span class="a">${!s.history.length || x.debt > 0 && x.leverage === null ? '\u2013' : x.debt <= 0 ? 'None' : x.leverage.toFixed(1)}</span></div><div class="row"><span class="t">Interest cover<small>${x.cover === null ? 'No interest paid in the last 12 months' : 'How many times EBIT covers the interest. Below 1 it doesn\u2019t'}</small></span><span class="a">${x.cover === null ? '\u2013' : E.dec(x.cover)}</span></div></section>
    ${E.has(s, 'cfo') ? `<section class="pan list icons">${row({ a: 'detail', id: 'capital', icon: 'bank', t: 'Debt and equity', sub: 'Your CFO\u2019s advice on the mix', v: costNow() })}</section>` : ''}<h3>What changes it</h3>${links(['loan', 'dividend', 'channels', 'workers', 'lines'])}`);
}
/* The CFO's view of debt and equity. Only with a CFO, and only from today's rates and closed months. */
const pc1 = v => pctf(v * 100), mixOf = x => x.low.p === x.high.p ? `${x.low.p}%` : `${x.low.p}\u2013${x.high.p}%`;
const ADVICE = {
  none: () => ['There is no equity left', 'The company owes more than it owns. No mix of debt and equity helps until it earns money again.'],
  keep: x => ['Keep the mix you have', `${pc1(x.now.share)} of the money is borrowed. That is where the total cost is about as low as it gets.`],
  borrow: x => [`Borrow about ${kr(x.move)} more, if you have a use for it`, `The loan costs ${pc1(x.now.after)} after tax and your own money ${pc1(x.now.owner)}. With more of the cheaper kind, the total goes from ${pc1(x.now.total)} to ${pc1(x.next.total)}. It has to pay for something that earns more than that.`],
  idle: x => ['Use the cash before you borrow', `A larger share of debt would cost less in total. But you hold about ${kr(Math.round(x.idle / 10000) * 10000)} more cash than three months of bills, so a new loan would only lie in the account. Use the money for something that earns more than ${pc1(x.now.total)}, or pay out a dividend. Both take less of your expensive own money.`],
  wait: x => ['Wait with new loans', `On paper more debt would lower the total cost. But the company has made a loss over the last three months, and interest has to be paid in bad months too.`],
  cycle: () => ['Wait with new loans', 'On paper more debt would lower the total cost. But households are getting more careful, and I would rather have room to borrow if times get bad. I may be wrong about the turn.'],
  repay: x => [`Pay back about ${kr(-x.move)} of the loan`, x.saves ? `So much debt makes both the bank and you ask for more. The total goes from ${pc1(x.now.total)} to ${pc1(x.next.total)}, and you keep the buffer I want in the account.` : `You have no profit to pay tax on, so the interest doesn\u2019t lower any tax. Then the loan does more harm than good. You keep the buffer I want in the account.`],
  short: x => ['Too much debt, but no cash to spare', `About ${kr(-x.want)} less in loans would lower the total cost. You need the cash for the bills, so the way there is to earn more and tie up less in stock.`],
};
const adviceNow = () => { const x = Cap.advice(s); return { x, t: ADVICE[x ? x.act : 'none'](x) }; };
const moneyRow = (pan = true) => { const { x, t } = adviceNow(); const x1 = `${row({ a: 'detail', id: 'capital', t: t[0], sub: x ? `Your money costs ${pc1(x.now.total)} a year in total: the loan ${pc1(x.now.after)} after tax, your own money ${pc1(x.now.owner)}` : t[1] })}`; return pan ? `<section class="pan list">${x1}</section>` : x1; };
const WAYS = {
  supplier: x => ['Supplier credit', x.offer ? `Paying after 30 days means saying no to ${Math.round(x.offer * 100)}% off. That is a very expensive month` : x.off ? 'You pay when you order now, for a lower price' : 'You pay after 30 days and there is no discount to miss, so it is free'],
  loan: () => ['Bank loan', 'Cheaper the higher your solidity is'], overdraft: () => ['Overdraft', 'Below zero in the bank. For short gaps only'],
  invoices: x => ['Selling invoices', `A fee of ${E.FACTORING === x.fee ? 'about ' : ''}${Math.round(x.fee * 100)}% to get paid about ${x.wait < 1.5 ? 'a month' : 'two months'} earlier. Only when somebody offers it`],
};
const VERDICT = { below: ['Lowers the total cost', 0], above: ['Raises the total cost', 1], over: ['Costs more than equity', 2], enough: ['More would raise the cost', 1] };
function capitalSheet() {
  const { x, t } = adviceNow(), back = sheet?.meet, ways = Cap.sources(s), roe = S.risk(s).roe;
  const cmp = (name, a, b) => `<div class="row"><span class="t">${name}</span><span class="a">${a}</span><span class="bd">${b}</span></div>`;
  open(`${title('Debt and equity')}<section class="pan"><h2>${t[0]}</h2><p class="mut" style="margin-top:4px">${t[1]}</p></section>
    ${x ? `<h3>What your money costs a year</h3><section class="pan list">${term('Cost of debt', pc1(x.now.after), `The interest, ${pc1(x.now.rate)}. ${x.saves ? `It is a cost, so it lowers the tax. After ${pctf(E.TAX * 100)} tax it is ${pc1(x.now.after)}.` : 'You have no profit to pay tax on, so the interest doesn\u2019t lower any tax.'}`)}${term('Cost of equity', pc1(x.now.owner), `This is an opportunity cost: what you should require on your own money, because it could be somewhere else, you take the risk and you are paid last. ${pc1(Cap.OWNER.base)} is what safe money gives, and the rest is for the risk in a small company. ${Cap.business(s).why}. Loans make it higher.`)}${term('Total cost (WACC)', pc1(x.now.total), `The two weighed together: ${pc1(x.now.share)} debt and ${pc1(1 - x.now.share)} equity. WACC stands for weighted average cost of capital. What you spend money on has to earn more than this.`, 'sum')}</section>
    <h3>The total cost at different mixes</h3><section class="pan"><p class="mut sm" id="cp-t"></p><p class="val" id="cp-n" style="text-align:left"></p><div class="chart" id="cp-c"></div></section>
    ${say(`The share of debt is on the bottom line. A loan is cheaper than your own money, so the cost falls at first. Then both the bank and you want more for the risk, and it rises again. The cheapest mix now is ${mixOf(x)} debt${x.stop === 'bank' ? ', as far as the bank lends' : x.stop === 'cover' ? ', as far as the profit covers the interest three times' : ''}.`)}
    <div class="cols bcols"><span></span><span>Now</span><span>Advice</span></div><section class="pan list">${(y => cmp('Share of debt', pc1(x.now.share), mixOf(x)) + cmp('Bank loan', kr(s.b.loan), kr(y.loan)) + cmp('Solidity', pctf(x.now.solidity), pctf(y.solidity)) + cmp('Total cost', pc1(x.now.total), pc1(y.total)))(['borrow', 'repay'].includes(x.act) ? x.next : x.now)}</section>
    ${say(`Your solidity target is ${s.want.solidity ? s.want.solidity + '%' : 'not set'}.${roe === null ? '' : ` Your own money gave ${pctf(roe)} over the last year, ${roe / 100 >= x.now.owner ? 'more' : 'less'} than the ${pc1(x.now.owner)} it should cost.`}`)}` : ''}
    <h3>Ways to borrow, by yearly cost</h3><section class="pan list">${ways.map(y => { const [name, note] = WAYS[y.id](y), v = y.verdict && !(y.id === 'supplier' && y.off) && VERDICT[x?.want < 0 && y.rate && y.verdict === 'below' ? 'enough' : y.verdict]; return `<div class="row"><span class="t">${name}<small>${note}</small></span><span class="a">${pc1(y.rate)}${v ? `<small class="lv l${v[1]}">${v[0]}</small>` : ''}</span></div>`; }).join('')}</section>
    ${say('Before tax. The advice uses today\u2019s rates and the months you have closed. It doesn\u2019t know how sales will go, and you decide.')}<h3>Decisions</h3>${linkRows([LINK.loan(), LINK.dividend(), { a: 'target', id: 'solidity', icon: 'shield', t: 'Solidity target', v: s.want.solidity ? s.want.solidity + '%' : 'None' }])}${back ? '<button class="pri" data-a="meeting" data-id="' + back + '">Back to the meeting</button>' : ''}`);
  if (!x) return;
  const c = x.curve.filter(y => y.p % 5 === 0), here0 = c.reduce((a, y, i) => Math.abs(y.p / 100 - x.now.share) < Math.abs(c[a].p / 100 - x.now.share) ? i : a, 0);
  chart($('cp-c'), { type: 'line', data: c.map(y => ({ x: y.p + '%', y: y.total * 100 })), label: 'Total cost by share of debt', axis: v => v.toFixed(1) + '%', at: here0, onPick: i => { const y = i === null ? x.now : c[i]; slot('cp-n', pc1(y.total)); slot('cp-t', `${i === null ? `Now, with ${pc1(y.share)} debt` : `With ${y.p}% debt`}: loan ${pc1(y.after)}, own money ${pc1(y.owner)}`); } });
}
/* ---------- Stores: write to them, bargain and keep what was promised ---------- */
const PAYIN = n => n ? `${n * 30} days` : 'On delivery';
const storeState = id => { const x = Sh.at(s, id), i = Sh.info(id); if (!x) return i.kind;
  if (x.at === 'asked') return `Answers in ${E.monthName(s.month + 1)}`; if (x.at === 'talk') return x.again ? 'Wants to go on' : 'Wants to talk';
  if (x.at === 'deal') return `${kr(x.price)} a pair, until ${E.monthName(x.until)}`; return x.at === 'quiet' ? s.month === x.m ? 'Didn\u2019t answer' : `Didn\u2019t answer in ${E.monthName(x.m)}` : /^You /.test(x.why) ? x.why : 'Said no'; };
const storesWord = () => { const l = Object.values(s.stores?.list || {}), t = l.filter(x => x.at === 'talk').length, a = l.filter(x => x.at === 'asked').length, d = Sh.deals(s); return t ? `${t} ${t > 1 ? 'want' : 'wants'} to talk` : d.length ? `${fmt(Sh.steady(s))} pairs a month agreed` : a ? `${a} ${a > 1 ? 'answers' : 'answer'} on the way` : 'Write to them and negotiate'; };
const storesV = () => Sh.deals(s).length || '';
function storesSheet() {
  const st = id => Sh.at(s, id)?.at, mine = C.stores.filter(x => ['talk', 'deal', 'asked'].includes(st(x.id))).sort((a, b) => (st(b.id) === 'talk') - (st(a.id) === 'talk')), rest = C.stores.filter(x => !mine.includes(x)), n = Sh.slots(s), left = Sh.free(s), lead = E.has(s, 'sales');
  const list = l => `<section class="pan list icons">${l.map(x => row({ a: 'store', id: x.id, icon: x.icon, t: x.name, sub: storeState(x.id), v: fmt(Sh.at(s, x.id)?.units || x.size) })).join('')}</section>`;
  open(`${title('Stores')}${mine.length ? list(mine) : ''}${rest.length ? `<h3>${mine.length ? 'Others' : 'Who sells shoes'}, pairs a month</h3>${list(rest)}` : ''}
    <p class="mut sm" style="padding-inline:16px">You have time for ${n} ${n === 1 ? 'store' : 'stores'}${left < n ? left ? `, so ${left} more` : ', so no more now' : ''}. ${s.place === 'home' ? 'Moving from home gives time for more.' : 'Each salesperson gives time for more.'}</p>
    ${lead ? `<section class="pan list icons"><button class="row" role="switch" aria-checked="${!!s.stores?.by}" data-a="storeby"><span class="tile">${ic('people')}</span><span class="t">Let the sales manager handle it<small>Writes to stores and negotiates for you</small></span><i class="sw"></i></button></section>` : ''}`);
  sheet.stores = 1;
}
const bidRows = () => { const b = sheet.bid, x = { ...b }, left = b.price - E.materialCost(s), t = Sh.leaves(s, x), n = Sh.takes(s, b.units); return `${fig('Left on each pair', kr(left), buys() ? 'After the shoes' : 'After the material')}${fig('Left in a month', kr(t), n ? `It takes ${n > 1 ? `${n} more people` : 'one more person'}, ${kr(n * Pay.worker(s))} a month` : b.back ? 'After pairs sent back' : buys() ? 'Before other costs' : 'The staff you have can make them')}${fig('Of your price', Math.round(b.price / s.plan.price * 100) + '%', `You sell for ${kr(s.plan.price)}`)}`; };
function paintBid() {
  const b = sheet?.bid; if (!b) return; slot('bd-p', `${fmt(b.price)}<small>kr a pair</small>`); slot('bd-u', `${fmt(b.units)}<small>pairs a month</small>`); slot('bd-s', bidRows());
  dlg.querySelectorAll('[data-bid]').forEach(r => { r.style.setProperty('--p', (r.value - r.min) / Math.max(1, r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', r.dataset.bid === 'price' ? kr(b.price) : `${fmt(b.units)} pairs`); });
  const o = Sh.at(s, sheet.store)?.offer, same = o && ['price', 'units', 'wait', 'back', 'only', 'months'].every(k => o[k] === b[k]), go = $('bd-go'); if (go) { go.textContent = 'Send your offer'; go.disabled = !!same; }
}
const dealText = o => `${fmt(o.units)} pairs a month at ${kr(o.price)} each, for ${o.months} months. ${o.wait ? `They pay after ${PAYIN(o.wait)}` : 'They pay on delivery'}${o.back ? ', and send back what they don\u2019t sell' : ''}${o.only ? '. No other shop near them may sell your shoes' : ''}.`;
function storeSheet(id, said = '') {
  const i = Sh.info(id), x = Sh.at(s, id), at = x?.at, stop = Sh.stop(s, id), line = (t, v, sub = '') => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`, sold = s.history.slice(-3), free = Math.max(0, Sh.room(s) - (s.history.length ? E.expected(s, s.month) : 0));
  const about = `<section class="pan list">${line('Pairs a month', `About ${fmt(i.size)}`)}${line('Sells', i.likes.map(q => C.qualities.find(y => y.id === q).name).join(', ').replace(/, (\w)/g, (m, c) => ', ' + c.toLowerCase()))}${line('Usually pays after', PAYIN(i.wait))}</section>`;
  const head = `${title(i.name)}<section class="pan"><p>${i.kind}. ${i.want}.</p></section>`, done = '<button class="pri" data-a="shut">Done</button>', tell = t => `<section class="pan" aria-live="polite"><p>${t}</p></section>`;
  if (at === 'talk') {
    const o = x.offer, b = sheet?.store === id && sheet.bid || { price: o.price, units: o.units, wait: o.wait, back: o.back, only: o.only, months: o.months }, top = Math.round(s.plan.price * 0.9 / 5) * 5, lo = Math.round(o.price * 0.8 / 5) * 5, k = C.bargain.rounds - (x.round || 0), most = Math.max(o.units, Math.round(i.size * 1.6 / 5) * 5);
    open(`${title(i.name)}<section class="pan" aria-live="polite"><p class="mut sm">${x.round ? `Their answer. ${k === 1 ? 'The next offer is the last one' : `You can make ${k} more offers`}` : 'Their offer'}</p><p style="margin-top:4px">${dealText(o)}</p><button class="sec" style="margin-top:12px" data-a="bidgo" data-id="${id}" data-v="yes">Accept ${kr(o.price)} a pair</button></section>
      <section class="pan"><p class="val" id="bd-p"></p><input type="range" data-bid="price" aria-label="Price a pair" min="${lo}" max="${Math.max(top, o.price)}" step="5" value="${b.price}"><div class="ends"><span>${kr(lo)}</span><span>${kr(Math.max(top, o.price))}</span></div><p class="val" id="bd-u" style="margin-top:10px"></p><input type="range" data-bid="units" aria-label="Pairs a month" min="5" max="${most}" step="5" value="${b.units}"><div class="ends"><span>5</span><span>${fmt(most)}</span></div></section>
      ${`<section class="pan list"><details class="fd" ${sheet?.store === id && sheet.wide ? 'open' : ''}><summary class="row"><span class="t">Other terms<small>Payment, length, returns and more</small></span>${ic('go', 'go')}</summary><div class="fdp"><h3 style="margin-top:0">They pay after</h3>${seg('bid-wait', [0, 1, 2, 3].map(n => [String(n), n ? `${n * 30} days` : 'At once']), String(b.wait), 'They pay after')}<h3>For how long</h3>${seg('bid-months', [['6', '6 months'], ['12', '12 months']], String(b.months), 'For how long')}
      <section class="pan list" style="margin-top:14px"><button class="row" role="switch" aria-checked="${b.back}" data-a="bidsw" data-id="back"><span class="t">Can send pairs back<small>What they don\u2019t sell is yours again</small></span><i class="sw"></i></button><button class="row" role="switch" aria-checked="${b.only}" data-a="bidsw" data-id="only"><span class="t">Nobody else nearby<small>Your other shops order less</small></span><i class="sw"></i></button></section></div></details></section>`}
      <section class="pan list" id="bd-s"></section>${say(`${free >= 5 ? `You have room for about ${fmt(free)} more pairs a month` : `You can\u2019t ${buys() || E.filler(s) ? 'store' : 'make'} more pairs than you already sell`}. What is missing costs ${Math.round(C.bargain.fine * 100)}% of its price, and a store that is let down several times leaves.`)}
      <button class="pri" id="bd-go" data-a="bidgo" data-id="${id}"></button><button class="sec" style="margin-top:10px" data-a="bidend" data-id="${id}">End the talks</button>`);
    Object.assign(sheet, { store: id, bid: b }); return paintBid();
  }
  if (at === 'deal') {
    const out = !!x.out, near = !out && x.until - s.month <= 2;
    open(`${title(i.name)}${said ? tell(said) : ''}<section class="pan list">${line('Pairs a month', fmt(x.units), 'More before spring and Christmas')}${line('Price a pair', kr(x.price))}${line('Left on each pair', kr(x.price - E.materialCost(s)), buys() ? 'After the shoes' : 'After the material')}${line('They pay', x.wait ? `After ${PAYIN(x.wait)}` : 'On delivery')}${x.back ? line('Returns', 'Allowed') : ''}${x.only ? line('Nearby', 'Only they sell it') : ''}${line('Runs until', E.monthName(x.until) + ' ' + E.calendar(x.until))}</section>
      ${x.sold || x.short ? `<h3>So far</h3><section class="pan list">${line('Pairs sold', fmt(x.sold))}${line('Sales', kr(x.rev))}${x.short >= 1 ? line('Months with too few pairs', Math.floor(x.short), `They leave after ${C.bargain.short}`) : ''}</section>` : ''}
      ${near ? '' : `<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${out}" data-a="storeout" data-id="${id}">${ck()}<span class="t">Give notice<small>It then ends two months from now</small></span></button></section>`}${done}`); sheet.store = id; return;
  }
  const why = { new: 'Close your first month before you write to them.', full: `You have time for ${Sh.slots(s)} ${Sh.slots(s) === 1 ? 'store' : 'stores'}, and all of it is taken.`, wait: x && `You can write to them again in ${E.monthName(x.m + C.bargain.again[at])}.` }[stop];
  open(`${head}${x && at !== 'asked' ? tell(at === 'quiet' ? 'They never answered. Perhaps they don\u2019t know who you are yet.' : `${said || x.why}.`) : ''}${about}<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${at === 'asked'}" data-a="storeask" data-id="${id}" ${stop && at !== 'asked' || at === 'asked' && x.m !== s.month ? 'disabled' : ''}>${ck()}<span class="t">Write to them<small>${at === 'asked' ? `If they are interested, they answer in ${E.monthName(s.month + 1)}` : why || 'It costs nothing, but takes some of your time'}</small></span></button></section>${done}`); sheet.store = id;
}
const landRow = id => { const x = Mk.info(id), mk = Mk.get(s, id), h = last()?.abroad?.find(y => y.id === id); return { a: 'country', id, icon: 'globe', t: x.name, sub: mk ? s.plan.exit === id ? 'Closes when the month ends' : mk.wait ? `Opens in ${opensIn(mk)}` : h ? `${fmt(h.sold)} pairs in ${E.monthName(last().m)}` : 'Open from this month' : s.plan.enter === id ? 'Starts when the month ends' : `${kr(Mk.entry(s, id))} to start`, v: h ? kr(h.rev) : undefined }; };
const linkRows = list => `<section class="pan list icons">${list.map(x => row(x)).join('')}</section>`;
const LINK = {
  managers: () => ({ a: 'edit', id: 'managers', icon: 'people', t: 'Managers', v: count(s.plan.managers) || 'None' }),
  price: () => ({ a: 'edit', id: 'price', icon: 'tag', t: 'Price', v: kr(s.plan.price) }), workers: () => ({ a: 'edit', id: 'workers', icon: 'people', t: 'Production staff', v: s.plan.workers }), lines: () => ({ a: 'edit', id: 'lines', icon: 'factory', t: 'Production lines', v: s.lines + s.plan.lines }),
  make: () => ({ a: 'edit', id: 'make', icon: 'box', t: pairsWord(), v: fmt(s.plan.make) }), reps: () => ({ a: 'edit', id: 'reps', icon: 'store', t: 'Sales team', v: s.plan.reps }),
  terms: () => ({ a: 'edit', id: 'terms', icon: 'clock', t: 'Payment terms for shops', v: S.choice(s, 'terms').short }), channels: () => ({ a: 'edit', id: 'channels', icon: 'horn', t: 'Marketing', v: kr(adsCost()) }), camps: () => ({ a: 'edit', id: 'camps', icon: 'globe', t: 'Large campaigns', sub: campWord(), v: campV() }), promo: () => ({ a: 'edit', id: 'promo', icon: 'percent', t: 'Promotion', v: ['None', '\u221210%', '\u221225%'][C.promos.findIndex(x => x.id === s.plan.promo)] }),
  service: () => ({ a: 'edit', id: 'service', icon: 'chat', t: 'Customer service', v: S.choice(s, 'service').short }), delivery: () => ({ a: 'edit', id: 'delivery', icon: 'truck', t: 'Delivery time', v: S.choice(s, 'delivery').short }), quality: () => ({ a: 'edit', id: 'quality', icon: 'layers', t: buys() ? 'Quality' : 'Material', v: E.quality(s).name }),
  loan: () => ({ a: 'edit', id: 'loan', icon: 'bank', t: 'Bank loan', v: kr(s.b.loan + s.plan.loan) }), dividend: () => ({ a: 'edit', id: 'dividend', icon: 'coins', t: 'Dividend to you', v: s.strategy.dividend ? s.strategy.dividend + '%' : 'None' }), budget: () => ({ a: 'gobudget', id: '', icon: 'target', t: 'Budget and margins', v: '' }),
};
for (const x of C.markets) LINK['market_' + x.id] = () => landRow(x.id);
LINK.insure = () => ({ a: 'edit', id: 'insure', icon: 'check', t: 'Credit insurance', v: Cr.insured(s) ? 'Insured' : 'None' });
LINK.raise = () => ({ a: 'edit', id: 'raise', icon: 'people', t: 'Pay review', v: raiseWord() });
LINK.bonus = () => ({ a: 'edit', id: 'bonus', icon: 'target', t: 'Bonus', v: bonusWord() });
LINK.payout = () => ({ a: 'edit', id: 'payout', icon: 'coins', t: 'Extra dividend', v: s.plan.payout ? kr(s.plan.payout) : 'None' });
LINK.buffer = () => ({ a: 'edit', id: 'buffer', icon: 'gauge', t: 'Safety stock', v: s.strategy.buffer + '%' });
LINK.model = () => ({ a: 'edit', id: 'model', icon: 'pen', t: 'New model', v: s.model ? 'In progress' : s.plan.model ? 'Starting' : 'None' });
LINK.research = () => ({ a: 'edit', id: 'research', icon: 'pen', t: 'R&D', v: (n => (n ? kr(n) : ''))(Lab.monthly(s) + Rs.ordered(s)) });
LINK.rivalwatch = () => ({ a: 'edit', id: 'rivalwatch', icon: 'gauge', t: 'Find out about competitors', v: watchWord() });
LINK.fill = () => ({ a: 'edit', id: 'fill', icon: 'truck', t: 'Buy what you can\u2019t make', v: s.plan.fill ? C.suppliers.find(x => x.id === s.plan.fill).name : 'No' });
LINK.drop = () => ({ a: 'edit', id: 'drop', icon: 'truck', t: 'How online orders are sent', v: { none: 'Own stock', rest: 'Stock first', all: 'By the supplier' }[E.drop(s)] });
LINK.source = () => ({ a: 'edit', id: 'source', icon: 'truck', t: 'Supplier', v: ownNext() ? 'Own production' : E.supplier({ ...s, place: 'home' }).name });
LINK.place = () => ({ a: 'edit', id: 'place', icon: here().icon, t: 'Premises', v: hall(E.placeOf(s.plan)) });
// Decisions that exist where the company is now. Without own production there is no staff or lines to change, but there are premises.
const exists = k => (s.plan.place === 'factory' || !['workers', 'lines'].includes(k)) && (s.plan.place !== 'home' || !['reps', 'managers', 'service', 'terms', 'insure'].includes(k));
const links = keys => linkRows([...new Set(keys.map(k => (buys() && k === 'lines' ? 'source' : k)))].filter(exists).map(k => LINK[k]()));
const aimRows = () => Setup.progress(s).map(a => `<div class="row">${ck(a.met ? 'on' : '')}<span class="t">${a.name}<small>${a.text}</small>${a.met ? '' : `<span class="meter" style="display:block"><i style="width:${a.part * 100}%"></i></span>`}</span></div>`).join('');
function visionCard() {
  const v = Setup.vision(s);
  if (!v) return `<h3>Vision</h3><section class="pan list icons">${row({ a: 'myvision', icon: 'flag', t: 'Choose a vision', sub: 'What should the company be after three years?' })}</section>`;
  return `<h3>Vision for the first three years</h3><section class="pan list icons">${row({ a: 'myvision', icon: v.icon, t: `<b>${v.name}</b>`, sub: s.month < E.RUN_MONTHS ? `Month ${s.month + 1} of ${E.RUN_MONTHS}` : 'Three years done' })}${aimRows()}</section>`;
}
function visionSheet() {
  open(`${title('Your vision')}<div class="opts" role="radiogroup" aria-label="Vision">${Setup.VISIONS.map(x => `<button class="opt" role="radio" aria-checked="${s.vision === x.id}" data-a="setvision" data-v="${x.id}"><span class="tile">${ic(x.icon)}</span><span class="t"><b>${x.name}</b><small>${x.note}</small><em class="rk">${x.risk} risk</em></span>${ck()}</button>`).join('')}</div>
    <section class="pan list" style="--in:54px" id="v-aims">${aimRows()}</section>${say('Changing the vision changes what you are measured on after three years. Your targets and choices stay as they are.')}<button class="pri" data-a="shut">Done</button>`);
}
function targetSheet(id) {
  const y = AIMS[id], h = s.history.slice(-12), of = { solidity: x => E.solidity(x.b), satisfaction: x => x.sat, delivered: x => S.delivered([x]) }[id];
  const line = (t, v) => `<div class="row"><span class="t">${t}</span><span class="a">${v}</span></div>`;
  const body = id === 'solidity' ? `<h3>What it means now</h3><section class="pan list">${line('Equity', kr(E.equity(s)))}${line('Total assets', kr(s.b.cash + s.b.receivables + s.b.inventory + s.b.equipment + s.b.goodwill + s.b.shares))}${line('Interest the bank asks for', pctf(E.rate(s) * 100))}</section>${say(solidityText())}<h3>What moves it</h3>${links(['loan', 'dividend', 'budget'])}`
    : id === 'satisfaction' ? `${last()?.parts ? `<h3>What customers in ${E.monthName(last().m)} thought</h3><section class="pan list">${last().parts.map(x => line(x[0], signed(x[1]))).join('')}<div class="row sum"><span class="t">That month\u2019s customers</span><span class="a">${Math.max(0, Math.min(100, last().parts.reduce((a, x) => a + x[1], 0)))}</span></div></section><p class="mut sm" style="padding-inline:16px">Your satisfaction is the opinion of all customers, so one month only changes it a little.</p>` : ''}<section class="pan list icons">${row({ a: 'detail', id: 'customers', icon: 'people', t: 'Customers', sub: 'New, returning and lost', v: fmt(K.size(s.customers)) })}</section><h3>What moves it</h3>${links(['delivery', 'service', 'quality', 'price'])}`
      : `<h3>What moves it</h3>${links(['make', 'workers', 'lines'])}`;
  open(`${title(y.name)}<section class="pan"><p class="mut sm">Your target</p><p class="val" id="val"></p><input type="range" id="t-${id}" data-tg="${id}" aria-label="Target" min="0" max="${y.max}" step="1" value="${s.want[id]}"><div class="ends"><span>None</span><span>${y.max}${y.points ? '' : '%'}</span></div></section>
    <section class="pan" id="t-bar"></section><p class="mut sm" style="padding-inline:16px">${y.note}</p>
    ${h.length > 1 ? `<section class="pan"><p class="mut sm" id="ts-t"></p><div class="chart" id="ts-c"></div></section>` : ''}${body}<button class="pri" data-a="shut">Done</button>`);
  sheet.target = id; paintTarget();
  if (h.length > 1) chart($('ts-c'), { type: 'line', data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: y.name, axis: v => Math.round(v) + (y.points ? '' : '%'), onPick: i => { const x = h[i ?? h.length - 1]; slot('ts-t', `${E.monthName(x.m)}: ${y.points ? Math.round(of(x)) : pctf(of(x))}`); } });
}
function paintTarget() {
  const id = sheet?.target; if (!id) return; const r = $('t-' + id), y = aimsNow().find(x => x.id === id), v = s.want[id];
  slot('val', v ? `${v}<small>${y.points ? 'of 100' : '%'}</small>` : 'None'); r.style.setProperty('--p', v / r.max * 100 + '%'); r.setAttribute('aria-valuetext', $('val').textContent);
  slot('t-bar', aimBar(y)); if (id === 'solidity') slot('say', solidityText());
}

/* ---------- Organisation ---------- */
const people = n => `${n} ${n === 1 ? 'person' : 'people'}`;
const count = m => C.managers.filter(x => m[x.id]).length, led = m => bosses().filter(x => m[x.id]).map(x => x.name).join(', ');
// Staff, and the manager they answer to when there is one
const DEPTS = {
  production: { boss: 'production', name: 'Production staff', icon: 'factory', team: 'workers', people: () => s.workers, next: () => St.heads(s, 'workers', 1), cost: () => St.wages(s, 'workers'), does: 'Makes the shoes and keeps the stock.', aims: ['l2', 'delivered'], links: ['workers', 'lines', 'make'] },
  sales: { boss: 'sales', name: 'Sales team', icon: 'store', team: 'reps', people: () => s.reps, next: () => St.heads(s, 'reps', 1), cost: () => St.wages(s, 'reps'), does: 'Looks after the shops that sell your shoes.', aims: ['l1', 'growth'], links: ['reps', 'price', 'terms'] },
  service: { boss: 'sales', name: 'Customer service', icon: 'chat', team: 'service', people: () => St.serving(s).people, next: () => St.heads(s, 'service', 1), cost: () => St.serving(s).cost, does: 'Answers customers and follows up deliveries and returns.', aims: ['satisfaction'], links: ['service', 'delivery'] },
};
const BOSS = { cfo: { aims: ['l3', 'solidity'], links: ['loan', 'dividend', 'budget'] }, production: { aims: ['l2', 'delivered'], links: ['make', 'buffer', 'workers', 'lines'] }, sales: { aims: ['l1', 'growth'], links: ['reps', 'price', 'terms', 'service'] }, marketing: { aims: [], links: ['channels', 'promo'] }, ceo: { aims: ['l3', 'growth', 'solidity'], links: ['budget'] } };
const costOf = d => d.cost();
const head = d => { const n = d.people(), x = d.next(), off = n - St.staying(s, d.team); return people(n) + (x !== n ? `, ${x} next month` : off > 0 && St.target(s, d.team) < n ? `, ${off} on notice` : ''); };
const bossState = id => { const now = E.has(s, id), next = !!s.plan.managers[id]; return now ? next ? s.people.picks[id] ? 'Replaced next month' : P.retires(s, id) ? `Retires in ${E.monthName(P.get(s, id).till - 1)}` : s.people.rein[id] !== undefined ? 'Free rein' : 'Employed' : 'Leaves next month' : next ? 'Starts next month' : 'Not hired'; };
// Only people who work here, or start next month
const works = id => DEPTS[id].people() || DEPTS[id].next?.(), employed = id => E.has(s, id) || s.plan.managers[id];
const node = id => { const d = DEPTS[id]; return `<button class="node ${d.people() ? '' : 'soon'}" data-a="dept" data-id="${id}"><span class="tile">${ic(d.icon)}</span><b>${d.name}</b><small>${d.people() ? head(d) : `${people(d.next())} next month`}</small>${costOf(d) ? `<small>${fmt(costOf(d))} kr a month</small>` : ''}</button>`; };
const bossNode = id => { const x = E.role(s, id), now = E.has(s, id); return `<button class="node ${now ? '' : 'soon'}" data-a="boss" data-id="${id}"><span class="tile">${ic(x.icon)}</span><b>${x.name}</b>${now && P.get(s, id) ? `<small>${esc(P.get(s, id).name)}</small>` : ''}${now && s.plan.managers[id] && !P.retires(s, id) ? '' : `<small>${bossState(id)}</small>`}<small>${fmt(x.wage)} kr a month</small></button>`; };
function orgView() {
  const staff = Object.keys(DEPTS).filter(works), bossOf = k => (employed(DEPTS[k].boss) ? DEPTS[k].boss : null);
  const cells = [...C.managers.filter(x => x.id !== 'ceo' && employed(x.id)).map(x => [bossNode(x.id), ...staff.filter(k => bossOf(k) === x.id).map(node)]), ...staff.filter(k => !bossOf(k)).map(k => [node(k)]), ...helperNode('analyst'), ...helperNode('mna'), ...helperNode('rd'), ...(lands().length ? [lands().map(landNode)] : [])];
  const n = Object.values(DEPTS).reduce((a, d) => a + d.people(), 0) + count(s.managers) + (s.analyst ? 1 : 0) + (s.mna ? 1 : 0) + (s.rd ? 1 + Lab.team(s) : 0) + bossesFar().length, pay = Object.values(DEPTS).reduce((a, d) => a + costOf(d), 0) + E.managerCost(s) + E.analystCost(s) + E.mnaCost(s) + Lab.wage(s) + Lab.crew(s) + bossesFar().reduce((a, m) => a + Ld.wage(s, m.id), 0);
  const lost = last() && Hire.alone(s);
  return `<div class="org"><button class="node own" data-a="owner"><span class="tile">${ic('person')}</span><b>${esc(s.owner || 'You')}</b><small>Owner of ${esc(s.name)}</small>${E.ownerCost(s) ? `<small>${fmt(E.ownerCost(s))} kr a month</small>` : ''}</button>
    ${employed('ceo') ? `<div class="team one"><div class="cell">${bossNode('ceo')}</div></div>` : ''}${cells.length ? `<div class="team${cells.length === 1 ? ' one' : ''}">${cells.map(c => `<div class="cell">${c.join('')}</div>`).join('')}</div>` : ''}</div>
    <p class="mut sm" style="text-align:center">${n ? `${people(n)} on the payroll, ${kr(pay)} a month.` : cells.length ? 'Nobody is employed yet.' : 'You have no employees, so you do everything yourself.'}</p>
    <section class="pan list icons">${row({ a: 'gohire', icon: 'people', t: 'Hire people', sub: s.plan.place === 'home' ? 'Needs a small warehouse' : 'Managers and staff, in Plan' })}${lost ? row({ a: 'alone', icon: 'info', t: 'What nobody looked after', sub: `About ${kr(Math.round(lost.sum / 1000) * 1000)} a month got lost` }) : ''}</section>`;
}
/* One manager: who they are, what they have done, and what they may decide. Hiring and letting go have their own sheets. */
const low = id => inText(E.role(s, id).name), who = id => P.get(s, id), styleChip = t => `<span class="chip sty">${P.STYLES[P.kind(t)].name}</span>`;
const bossRows = () => `<section class="pan list icons">${C.managers.map(({ id }) => { const x = E.role(s, id), on = E.has(s, id), st = bossState(id); return row({ a: 'boss', id, icon: x.icon, t: x.name, sub: on && who(id) ? `${esc(who(id).name)}, ${P.STYLES[P.kindOf(s, id)].name.toLowerCase()}` : st === 'Not hired' ? `About ${kr(x.wage)} a month` : st, v: on ? st === 'Employed' ? kr(x.wage) : st : s.plan.managers[id] ? '' : 'Hire' }); }).join('')}</section>`;
const LIMITS = { cfo: [50000, 2000000, 50000], production: [100000, 8000000, 100000], sales: [50000, 1000000, 50000], marketing: [10000, 1000000, 10000], ceo: [100000, 15000000, 100000] };
const ruled = id => id !== 'ceo' && E.has(s, 'ceo') && s.plan.managers.ceo && s.people.rein.ceo !== undefined;
const partText = (n, month) => `About ${Math.round(n / month * 100)}% of an ordinary month\u2019s sales.`;
const reinText = id => id === 'ceo' ? 'The most their decisions may cost together in a month' : id === 'marketing' ? 'The most they may spend on ads a month' : 'The most a single decision may cost';
const OFFERED = { production: 'Discounts, leftover pairs and used lines', sales: 'Large orders and trade fairs', cfo: 'Early payment for invoices' };
const FREE = { cfo: 'Loans, and selling lines that aren\u2019t needed. Your dividend stays yours to decide.', production: 'The number of pairs, the safety stock, the supplier, staff, lines and larger premises.', sales: 'The price, the sales team, terms for shops, delivery, customer service and new models.', marketing: 'The whole ad budget and how it is divided, promotions and following competitors.', ceo: 'Staff, lines, premises, prices, ads, the shoe, hiring, the budget, stores and offers, by the targets you have set. Buying companies stays with you.' };
/* How one decision turned out, in words. */
const judged = (o, part) => !o ? '' : o.part ? `Part of the decision on ${part ? inText(Ord.KEYS[part.key].name) : 'something larger'}` : !o.state ? '' : o.state === 'early' ? `Too early to say, ${o.left} ${o.left > 1 ? 'months' : 'month'} left` : o.state === 'same' ? 'Made little difference' : `${o.v > 0 ? 'Gave' : 'Cost'} about ${kr(near2(Math.abs(o.v)))} a month`;
const near2 = v => (k => Math.round(v / k) * k)(v >= 1e6 ? 1e5 : v >= 1e5 ? 1e4 : 1e3);
function record(id) {
  const l = who(id)?.log || [], one = x => { const k = Ord.KEYS[x.key], o = J.outcome(s, x), part = o?.part && l.find(y => y.m === x.m && y.key === o.part); return `<div class="row"><span class="t">${k.name}<b class="fb chg">${change(x)}</b><small>${E.monthName(x.m)} ${E.calendar(x.m)}. ${x.why}</small>${(y => y && `<small>${y}</small>`)(judged(o, part))}</span></div>`; };
  const t = J.tally(s, l), old = l.filter(x => !J.silent(x.key) && !J.outcome(s, x)).length, rest = [[t.early, 'too early to say'], [t.same, 'made little difference'], [old, 'from before this was measured']].filter(y => y[0]);
  return `<h3>What they have decided</h3>${l.length ? `<section class="pan list">${t.known ? `<div class="row"><span class="t">Paid off<small>Compared with the same months without the decision</small></span><span class="a">${t.good} of ${t.known}</span></div>` : ''}${rest.length ? `<div class="row"><span class="t">Not counted<small>${rest.map(y => y.join(' ')).join(', ')}</small></span><span class="a">${rest.reduce((a, y) => a + y[0], 0)}</span></div>` : ''}${l.slice(0, 6).map(one).join('')}${fold('Earlier', l.slice(6).map(one).join(''), `${l.length - 6} decisions`)}</section>` : say('Nothing yet. They decide by themselves when they have free rein, or when you get mad at a meeting.')}`;
}
const part = (id, p) => (h => h < 1 ? `<small>Works ${Math.round(h * 100)}% while the company is small</small>` : '')(P.share({ ...s, people: { ...s.people, list: { [id]: p } } }, id));
const persona = (id, p, wage) => `<section class="pan list"><div class="row"><span class="t"><b class="fb">${p.name}</b><small>${P.STYLES[P.kind(p.t)][id]}</small></span>${styleChip(p.t)}</div><div class="row"><span class="t">Age</span><span class="a">${P.age(s, p)}</span></div><div class="row"><span class="t">${P.levelOf(p).name}<small>${P.levelOf(p).note}</small></span></div><div class="row"><span class="t">Wage${part(id, p)}</span><span class="a">${kr(wage)} a month</span></div>`;
/* What the owner decides once when the CEO runs the company, and what the CEO writes about. */
function ceoRules(runs) {
  const x = s.people.run, calm = !!s.people.calm, sw = (k, t, sub) => `<button class="row" role="switch" aria-checked="${!!x[k]}" data-a="runsw" data-id="${k}"><span class="t">${t}<small>${sub}</small></span><i class="sw"></i></button>`;
  return `${runs && x ? `<h3>Your rules</h3><section class="pan"><p class="mut sm">Always left in the account</p>${seg('runkeep', [['1', '1 month'], ['3', '3 months'], ['6', '6 months']], String(x.keep), 'Months of fixed costs that stay in the account')}<p class="mut sm" style="margin-top:14px">May borrow, of what the bank lends</p>${seg('runloan', [['0', 'Nothing'], ['0.5', 'Half'], ['1', 'All']], String(x.loan), 'How much the CEO may borrow')}</section>
    <section class="pan list">${sw('abroad', 'Open in new countries', 'Otherwise you get a suggestion')}${sw('payout', 'Pay out spare cash to me', 'Four times a year, what isn\u2019t needed')}</section>` : ''}
    <h3>Emails from the CEO</h3>${seg('runcalm', [['all', 'What is new'], ['calm', 'Only critical']], calm ? 'calm' : 'all', 'What the CEO writes about')}<p class="mut sm wnote">${calm ? `Money that is running out, a large loss, a warning from the bank, and a short summary each January. The rest is in the archive.${runs ? '' : ' The CEO answers offers and approves the budget for you.'}` : 'One email when something is new, and none when nothing is. The same thing isn\u2019t brought up again.'}</p>`;
}
const monthsOf = n => `${n} ${n > 1 ? 'months' : 'month'}`, noticeRow = (id, wage) => { const n = P.notice(s, id); return fig(who(id)?.c ? 'On contract' : 'Notice', n ? kr(wage * n) : 'None', n ? `${monthsOf(n)}\u2019 wages, if you let them go` : 'Can leave when any month closes'); };
const employRow = id => { const p = who(id), x = { ...p }; delete x.c; const w = HELPER[id] ? HELPER[id].cost(x) : E.wageOf(s, id, x); return p.emp ? `<button class="sec" data-a="employboss" data-id="${id}">Stay on contract after all</button>${say('Employed from next month.')}` : `<button class="sec" data-a="employboss" data-id="${id}">Employ for ${kr(w)} a month</button>`; };
function bossSheet(id) {
  const x = E.role(s, id), p = who(id), locked = s.plan.place === 'home', staff = Object.keys(DEPTS).filter(k => DEPTS[k].boss === id && works(k)), pick = s.people.picks[id], here = E.has(s, id), stays = here && !P.leaves(s, id), free = P.limit(s, id), [lo, top0, step] = LIMITS[id], month = s.history.slice(-12).reduce((a, h) => a + h.pl.revenue, 0) / Math.max(1, Math.min(12, s.history.length)), top = Math.max(top0, Math.ceil(month * (id === 'marketing' ? 0.3 : 2) / step) * step), hi = id === 'marketing' ? Math.min(top, Math.max(200000, Math.round(adsCost() * 4 / 50000) * 50000, free || 0)) : top, line = (t, v) => `<div class="row"><span class="t">${t}</span><span class="a">${v}</span></div>`;
  const next = s.plan.managers[id] && (pick || !here) ? pick || P.candidates(s, id)[1] : null;
  open(`${title(x.name)}<section class="pan"><p>${C.managers.find(y => y.id === id) && x.note}.</p></section>
    ${here && p ? `${persona(id, p, x.wage)}${p.start === null ? '' : line('Employed', s.month - p.start < 1 ? 'Since this month' : `For ${s.month - p.start} ${s.month - p.start > 1 ? 'months' : 'month'}`)}${stays ? noticeRow(id, x.wage) : line('Now', 'Leaves when the month closes')}${id === 'ceo' ? line('In charge of', (n => n ? `${n} ${n > 1 ? 'managers' : 'manager'}` : 'Nobody yet')(count(s.managers) - 1)) : staff.length ? line('In charge of', staff.map(k => DEPTS[k].name).join(', ')) : ''}</section>${p.start !== null && s.month - p.start < 2 ? say('The first two months go to learning the job, so they don\u2019t have their full effect yet.') : ''}${p.turned && s.month - p.turned.m < 12 ? say(`${E.monthName(p.turned.m)}: went from ${P.STYLES[p.turned.from].name.toLowerCase()} to ${P.STYLES[p.turned.to].name.toLowerCase()}. ${p.turned.why}.`) : ''}` : ''}
    ${next ? `<h3>Starts next month</h3>${persona(id, next, E.wageOf(s, id, next))}${endCost(E.wageOf(s, id, next), next.c)}</section><button class="sec" data-a="unhire" data-id="${id}">${here ? `Keep ${esc(p.name)} instead` : 'Don\u2019t hire after all'}</button>` : ''}
    ${stays && p?.c ? employRow(id) : ''}${stays && P.retires(s, id) ? retireView(id) : ''}
    ${stays && ruled(id) ? `<h3>Free rein</h3>${linkRows([{ a: 'boss', id: 'ceo', icon: 'person', t: 'The CEO decides', sub: 'The CEO runs the company by your rules' }])}${record(id)}` : stays ? `<h3>Free rein</h3><section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${free !== undefined}" data-a="rein" data-id="${id}">${ck()}<span class="t">${id === 'ceo' ? 'Run the company for me' : 'Decide without asking me'}<small>${FREE[id]}</small></span></button></section>
      ${id === 'ceo' ? ceoRules(free !== undefined) : free === undefined ? '' : `<section class="pan"><p class="mut sm">${reinText(id)}</p><p class="val" id="rn-v">${fmt(free)}<small>kr</small></p><input type="range" data-rein="${id}" aria-label="${reinText(id)}" min="${lo}" max="${Math.max(hi, free)}" step="${step}" value="${free}" style="--p:${(free - lo) / (Math.max(hi, free) - lo) * 100}%"><div class="ends"><span>${fmt(lo)}</span><span>${fmt(Math.max(hi, free))} kr</span></div></section>${say(`${month ? `<span id="rn-p">${partText(free, month)}</span> The limit grows with the company. ` : ''}They act when a new month begins. You see what they did and why on Home, and can take each decision back.`)}`}${record(id)}` : ''}
    ${stays && !Run.handles(s) && ['production', 'sales', 'cfo'].includes(id) ? `<h3>Offers</h3><section class="pan list"><button class="row" role="switch" aria-checked="${!s.people.asks?.[id]}" data-a="asks" data-id="${id}"><span class="t">Answer them without asking me<small>${OFFERED[id]}${free === undefined ? '. Very large ones still come to you' : ''}</small></span><i class="sw"></i></button></section>` : ''}
    ${(y => y ? `<h3>Bonus this year</h3><section class="pan list">${bonusRow(y)}</section>` : '')(Bon.standing(s).find(y => y.id === id))}${here ? respons(BOSS[id].aims) : ''}
    ${locked ? `<section class="pan"><h2>Needs a small warehouse</h2><p class="mut" style="margin-top:4px">There is no place for staff at home. When you have chosen a warehouse, you can hire at once, and both start next month.</p></section>${linkRows([LINK.place()])}`
    : here || next ? '' : `${(v => (v ? `<section class="pan list"><div class="row"><span class="tile">${ic(by(v.who).icon)}</span><span class="t"><small>${by(v.who).name}</small><small>${v.text}</small></span></div></section>` : ''))(Hire.view(s, id))}<h3>Three people have applied</h3>${applicants(id)}`}
    ${here ? `<h3>Decisions</h3>${links(BOSS[id].links)}` : ''}${stays ? `<button class="sec bad" data-a="fire" data-id="${id}">Let ${esc(p?.name || 'them')} go</button>` : here && !next ? `<button class="sec" data-a="unfire" data-id="${id}">Keep ${esc(p?.name || 'them')} after all</button>` : ''}<button class="pri" data-a="shut">Done</button>`);
  sheet.boss = id;
}
/* Somebody who has said that they will retire: who takes over, and when they start. */
function retireView(id) {
  const p = who(id), h = P.heir(s, id), at = P.joins(s, id);
  return `<h3>Retires after ${E.dated(p.till - 1)}</h3>${h ? `${persona(id, { ...h }, E.wageOf(s, id, h))}<div class="row"><span class="t">${h.start === undefined ? 'Starts' : 'Started'}<small>Works beside ${esc(p.name)} until they leave</small></span><span class="a">${E.dated(Math.min(at, p.till))}</span></div></section>${h.start === undefined ? `<button class="sec" data-a="heir" data-id="${id}">Choose somebody else</button>` : ''}`
    : `<section class="pan"><p>Nobody takes over yet. ${at < p.till ? `Whoever you choose starts in ${E.dated(at)} and learns the job beside ${esc(p.name)}. You pay both until then.` : `Whoever you choose starts when ${esc(p.name)} has left.`}</p></section>${applicants(id, 'heir', 'Choose')}`}`;
}
/* Employed or on contract: the same people, another price and another way out. */
const howTo = (id, k) => seg('how', [['job', 'Employed'], ['temp', 'On contract']], ui.how === 'temp' ? 'temp' : 'job', 'How to hire') + `<p class="mut sm wnote">${ui.how === 'temp' ? 'Twice the wage, and can leave when any month closes, at no cost.' : 'Six months\u2019 notice. Whoever is let go leaves at once and is paid for all six.'}</p>`;
const asked = c => (ui.how === 'temp' ? { ...c, c: 1 } : c), endCost = (wage, c) => `<div class="row"><span class="t">To let them go</span><span class="a">${c ? 'Nothing' : kr(wage * C.hire.boss)}</span></div>`;
const applicants = (id, act = 'hire', verb = 'Hire') => `${act === 'hire' ? howTo(id) : ''}${P.candidates(s, id).map(c => (act === 'hire' ? asked(c) : c)).map((c, i) => `${persona(id, c, E.wageOf(s, id, c))}${endCost(E.wageOf(s, id, c), c.c)}<button class="row act" data-a="${act}" data-id="${id}" data-v="${i}"><span class="t">${verb} ${c.name}</span>${ic('go', 'go')}</button></section>`).join('')}${say('Nobody is right for every situation. A bold manager can win more, and lose more. How somebody works can also change with results, the economy and how they are treated.')}`;
/* Country managers: who runs each country, by which rules and with whose help. Opening a country includes choosing one. */
const bossesFar = () => lands().filter(m => m.boss && !m.wait), landWho = id => { const mk = Mk.get(s, id); return mk ? mk.next || (mk.out ? null : mk.boss) : s.plan.chief?.id === id ? s.plan.chief : Ld.pick(s, id); };
const landState = mk => (mk.next ? `${esc(mk.next.name)} starts next month` : mk.out ? 'Leaves next month' : !mk.boss ? 'Nobody in charge' : mk.wait ? `Starts in ${opensIn(mk)}` : P.retires(s, Ld.key(mk.id)) ? `Retires in ${E.monthName(mk.boss.till - 1)}` : '');
const landNode = mk => `<button class="node ${mk.boss && !mk.wait ? '' : 'soon'}" data-a="land" data-id="${mk.id}"><span class="tile">${ic('globe')}</span><b>${Mk.info(mk.id).name}</b>${mk.boss ? `<small>${esc(mk.boss.name)}</small>` : ''}${(t => t ? `<small>${t}</small>` : '')(landState(mk))}${mk.boss ? `<small>${fmt(Ld.wage(s, mk.id))} kr a month</small>` : ''}</button>`;
const farPerson = (id, p) => persona('land', { ...p, h: P.hours(s) }, Ld.wage(s, id, p));
const landRowOf = id => { const mk = Mk.get(s, id), p = landWho(id), t = mk && landState(mk); return `<section class="pan list icons">${row({ a: 'land', id, icon: 'person', t: p ? esc(p.name) : 'Nobody in charge', sub: t && p ? `Country manager. ${t}` : p ? `Country manager, ${P.STYLES[P.kind(p.t)].name.toLowerCase()}` : 'Choose a country manager', v: p ? `${short(Ld.wage(s, id, p))}${NB}kr` : '' })}</section>`; };
const HELPS = { marketing: ['Marketing manager', 'Knows which ads pay, and makes them reach further', 'Changes the ads only every third month'], sales: ['Sales manager', 'Helps with the price, and with the shops', 'Changes the price only every third month'] };
function landSheet(id) {
  const x = Mk.info(id), mk = Mk.get(s, id), key = Ld.key(id), p = mk?.boss, next = mk ? mk.next : landWho(id), w = p && Ld.wage(s, id), with_ = Ld.help(s), stays = p && !mk.out && !mk.next, old = p && P.retires(s, key);
  open(`${title(mk ? `Who runs ${x.in}` : `Who will run ${x.in}`)}
    ${p ? `${farPerson(id, p)}${mk.wait ? fig('Starts', E.monthName(p.start)) : fig('Employed', s.month - p.start < 1 ? 'Since this month' : `For ${s.month - p.start} ${s.month - p.start > 1 ? 'months' : 'month'}`)}${old ? fig('Retires', `After ${E.dated(p.till - 1)}`, E.has(s, 'ceo') && Run.on(s) ? 'The CEO chooses who takes over' : 'You get an email when it is time to choose') : ''}${stays ? noticeRow(key, w) : fig('Now', 'Leaves when the month closes')}${fig('Reports to', E.has(s, 'ceo') ? esc(who('ceo')?.name || 'The CEO') : esc(s.owner || 'You'))}</section>${stays && p.c ? (p.emp ? `<button class="sec" data-a="landemp" data-id="${id}">Stay on contract after all</button>${say('Employed from next month.')}` : `<button class="sec" data-a="landemp" data-id="${id}">Employ for ${kr(Ld.wage(s, id, { ...p, c: 0 }))} a month</button>`) : ''}` : ''}
    ${next ? `${mk ? '<h3>Starts next month</h3>' : ''}${farPerson(id, next)}${endCost(Ld.wage(s, id, next), next.c)}</section>${mk ? `<button class="sec" data-a="landkeep" data-id="${id}">${p ? `Keep ${esc(p.name)} instead` : 'Don\u2019t hire after all'}</button>` : ''}` : ''}
    ${stays ? `<h3>Decides on their own</h3><section class="pan list icons">${row({ a: 'policy', icon: 'doc', t: 'Company policy', sub: 'Price, ads and shops, within your rules' })}</section>${record(key)}<h3>Help from the others</h3><section class="pan list">${Object.entries(HELPS).map(([k, [n, yes, no]]) => fig(n, with_[k] ? 'Yes' : 'None', with_[k] ? yes : no)).join('')}</section>` : ''}
    ${mk && !p && !next ? say(`Without anybody in charge, ${x.name} loses a few more orders every month${mk.by > s.month ? ` from ${E.monthName(mk.by)}` : ''}.`) : ''}
    ${stays ? `<button class="sec bad" data-a="landout" data-id="${id}">Let ${esc(p.name)} go</button>${say(p.c ? 'On contract, so it costs nothing.' : `The notice costs ${kr(Ld.notice(s, id))}.`)}${ui.swap === id ? landChoice(id) : `<button class="sec" data-a="landswap" data-id="${id}">Replace them</button>`}` : mk?.out ? `<button class="sec" data-a="landkeep" data-id="${id}">Keep ${esc(p.name)} after all</button>${landChoice(id)}` : !mk || !next ? landChoice(id) : ''}<button class="pri" data-a="${mk ? 'shut' : 'country'}" data-id="${id}">Done</button>`);
  sheet.land = id;
}
const landChoice = id => `<h3>Three people have applied</h3>${howTo(id)}${Ld.candidates(s, id).map(asked).map((c, i) => `${farPerson(id, c)}${endCost(Ld.wage(s, id, c), c.c)}<button class="row act" data-a="landhire" data-id="${id}" data-v="${i}"><span class="t">${Mk.get(s, id) ? 'Hire' : 'Choose'} ${c.name}</span>${ic('go', 'go')}</button></section>`).join('')}`;
/* The rules every country follows, set once. */
const POLICY = { low: ['Lowest price', 'Compared with the price at home', [[60, '60%'], [70, '70%'], [80, '80%'], [90, '90%'], [100, '100%']]], ads: ['Most for ads', 'Of the country\u2019s own sales. New countries may spend a little more at first', [[10, '10%'], [15, '15%'], [25, '25%'], [40, '40%']]], loss: ['May lose money for', 'After that it is time to decide if you should stay', [[12, '1 year'], [18, '18 mo'], [24, '2 years'], [36, '3 years']]] };
function policySheet() { const p = Ld.policy(s); open(`${title('Company policy')}${say('The rules for every country. Within them, each country manager decides alone.')}${Object.entries(POLICY).map(([k, [t, sub, l]]) => `<h3>${t}</h3>${seg(`pol_${k}`, l.map(([v, n]) => [String(v), n]), String(p[k]), t)}<p class="mut sm wnote">${sub}.</p>`).join('')}${say(Run.on(s) && s.people.run.abroad ? 'The CEO opens and closes countries by your rules.' : 'Opening and closing countries is always up to you.')}<button class="pri" data-a="markets">Done</button>`); }
/* The analyst explains and the M&A manager compares. Neither decides, so there is nobody to choose between and no free rein. */
const HELPER = {
  analyst: { info: () => C.analyst, cost: x => E.analystCost(s, x), mail: 'an', early: 'The first emails are short, until the books are familiar.', now: 'You get an email when a month has closed. The outlook is in Reports, under Budget.', first: 'The first email comes a month after that.', free: 'It doesn\u2019t earn you anything by itself. What you do with it can.', lock: () => null },
  mna: { info: () => C.mna, cost: x => E.mnaCost(s, x), mail: 'mna', now: 'You get an email when a company is worth a look, and when it is time to see if a purchase kept its promise.', first: 'The first email comes a month after that.', free: 'It costs money every month, and only pays if you buy.', lock: () => (Mn.ready(s) ? null : ['Needs a larger company', `Sales of ${short(C.mna.sales)}${NB}kr a year, or there is nothing to buy others with.`]) },
  rd: { info: () => C.rd, cost: x => Lab.wage(s, x), mail: 'rd', now: 'You get an email when something has been found out.', first: 'The first project starts the month after.', free: 'It costs money every month, and far from every project gives anything. Small companies can do without.', lock: () => null },
};
const helperPay = k => HELPER[k].cost(s[k] || (s.plan[k] === 'temp' ? { c: 1 } : {})), helperWord = k => s[k] ? s.plan[k] ? esc(s[k].name) : 'Leaves next month' : s.plan[k] ? 'Starts next month' : '';
const helperRow = k => { const y = HELPER[k], x = y.info(), on = s[k] || s.plan[k], no = !on && s.plan.place !== 'home' && y.lock(); return row({ a: 'helper', id: k, icon: x.icon, t: x.name, sub: helperWord(k) || (no ? no[1].split(',')[0] : `${kr(helperPay(k))} a month`), v: on ? kr(helperPay(k)) : no ? '' : 'Hire' }); };
const helperNode = k => s[k] || s.plan[k] ? [[`<button class="node ${s[k] ? '' : 'soon'}" data-a="helper" data-id="${k}"><span class="tile">${ic(HELPER[k].info().icon)}</span><b>${HELPER[k].info().name}</b>${s[k] ? `<small>${esc(s[k].name)}</small>` : ''}${s[k] && s.plan[k] ? '' : `<small>${helperWord(k)}</small>`}<small>${fmt(helperPay(k))} kr a month</small></button>`]] : [];
function helperSheet(k) {
  const y = HELPER[k], c = y.info(), x = s[k], on = !!s.plan[k], home = s.plan.place === 'home', no = !x && !on && !home ? y.lock() : null, part = x ? x.h : P.hours(s), n = x ? P.notice(s, k) : 0, was = (s.mail || []).find(z => z.k === y.mail || z.id?.endsWith('-' + y.mail)), pay = helperPay(k);
  open(`${title(c.name)}<section class="pan"><p>${c.note}.</p></section>
    <section class="pan list">${x?.birth !== undefined ? fig('Age', P.age(s, x), P.retires(s, k) ? `Retires after ${E.dated(x.till - 1)}. Somebody new takes over the month after` : '') : ''}${x ? fig(esc(x.name), on ? 'Employed' : 'Leaves', on ? s.month - x.start < 1 ? 'Since this month' : `For ${s.month - x.start} ${s.month - x.start > 1 ? 'months' : 'month'}` : 'When the month closes') : on ? fig('Starts', 'Next month') : ''}${fig('Wage', `${kr(pay)} a month`, part < 1 ? `Works ${Math.round(part * 100)}% while the company is small` : '')}${x && on ? noticeRow(k, pay) : ''}</section>${x?.c && on ? employRow(k) : ''}
    ${was || (k === 'mna' && x) ? `<section class="pan list icons">${was ? row({ a: 'mail', id: was.id, icon: 'mail', t: 'The latest email', sub: esc(was.s) }) : ''}${k === 'mna' && x ? row({ a: 'companies', icon: 'store', t: 'Companies and shares', sub: 'How they compare' }) : ''}</section>` : ''}${k === 'rd' && (x || on) ? linkRows([{ ...LINK.research(), t: 'Projects and results', v: '' }]) : ''}
    ${home ? `<section class="pan"><h2>Needs a small warehouse</h2><p class="mut" style="margin-top:4px">There is no place for staff at home.</p></section>${linkRows([LINK.place()])}` : no ? `<section class="pan"><h2>${no[0]}</h2><p class="mut" style="margin-top:4px">${no[1]}</p></section>` : on ? say(x ? s.month - x.start < 3 && y.early || y.now : y.first) : x ? '' : say(y.free)}
    ${home || no ? '' : x ? on ? `<button class="sec bad" data-a="helperon" data-id="${k}" data-v="0">Let ${esc(x.name)} go</button>${say(n ? `The notice costs ${kr(pay * n)}, ${n} ${n > 1 ? 'months\u2019 wages' : 'month\u2019s wage'}.` : 'On contract, so it costs nothing.')}` : `<button class="sec" data-a="helperon" data-id="${k}" data-v="1">Keep ${esc(x.name)} after all</button>` : on ? `<button class="sec" data-a="helperon" data-id="${k}" data-v="0">Don\u2019t hire after all</button>` : `${howTo(k)}<section class="pan list">${fig('Wage', `${kr(HELPER[k].cost(asked({})))} a month`)}${endCost(HELPER[k].cost(asked({})), ui.how === 'temp')}</section><button class="sec" data-a="helperon" data-id="${k}" data-v="1">Hire</button>`}<button class="pri" data-a="shut">Done</button>`);
  sheet.helper = k;
}
/* Letting a manager go: what it costs, what there is to judge by, and who could take over. */
function fireSheet(id) {
  const p = who(id), n = P.notice(s, id), pay = E.role(s, id).wage * n, b = s.bonus.last?.rows.find(x => x.id === id);
  open(`${title(`Let ${esc(p?.name || 'them')} go?`)}<section class="pan list">${n ? fig('Notice pay', kr(pay), `${n} ${n > 1 ? 'months\u2019 wages' : 'month\u2019s wage'}, paid when the month closes`) + fig('In the account', kr(s.b.cash), 'Today') : fig('On contract', 'No cost', 'Leaves when the month closes')}${fig('This year\u2019s bonus', 'Lost', 'Whoever leaves before January doesn\u2019t get one')}${b ? fig('Last bonus', `${Math.round(b.score * 100)}%`, 'Of the highest possible') : ''}</section>
    ${record(id)}${say('A new manager takes two months to get going, whoever you choose.')}
    <button class="sec bad" data-a="fireyes" data-id="${id}">Let them go without replacing them</button><h3>Or replace them with</h3>${applicants(id)}<button class="pri" data-a="boss" data-id="${id}">Keep ${esc(p?.name || 'them')}</button>`);
  sheet.fire = id;
}
/* What the managers with free rein did as the month began. */
const autoDone = () => (s.auto?.m === s.month ? s.auto.done : []);
function autoSheet() {
  const o = s.auto; if (o?.m !== s.month) return;
  const asks = o.held.map((x, i) => x.ask ? `<div class="row dec"><span class="t"><small>${esc(E.role(s, x.who).name)}</small><b class="fb">${x.name}</b><small>${[x.for, x.why].filter(Boolean).join(' ')}</small></span><button class="mini yes" data-a="autoyes" data-id="${i}">Yes, do it</button></div>` : '').join('');
  open(`${title(o.ceo ? 'Decided by your CEO' : 'Decided by your managers')}${asks ? `<h3 style="margin-top:0">Needs your yes</h3><section class="pan list point">${asks}</section>${o.ceo || o.done.length ? '<h3>Already done</h3>' : ''}` : ''}${o.ceo ? `<section class="pan list point"><div class="row"><span class="tile">${ic('person')}</span><span class="t"><b class="fb">${person1('ceo')}</b><small>I said yes to ${o.ceo.yes} ${o.ceo.yes === 1 ? 'suggestion' : 'suggestions'}${o.ceo.no ? ` and no to ${o.ceo.no}` : ''}${o.ceo.used ? `. It costs ${kr(o.ceo.used)}${o.ceo.limit && o.ceo.limit < 1e12 ? ` of the ${kr(o.ceo.limit)} you allow` : ''}` : ''}.${o.notes.filter(x => x[0] === 'ceo').map(x => ` ${x[1]}`).join('')}</small></span></div></section>` : ''}${o.by.filter((w, i, a) => a.findIndex(y => y.id === w.id) === i).filter(w => o.done.some(x => x.who === w.id) || o.held.some(x => x.who === w.id && !x.ask)).map(w => `<section class="pan list point"><div class="row"><span class="tile">${ic(w.icon)}</span><span class="t"><b class="fb">${esc(who(w.id)?.name || w.name)}</b><small>${w.name}</small></span></div>${o.done.map((x, i) => { if (x.who !== w.id) return ''; const k = Ord.KEYS[x.key], v = k.get(s); return `<div class="row"><span class="t">${k.name}<b class="fb chg">${x.back ? 'Taken back' : v === x.to ? change(x) : `${k.show(v)}, changed by you`}</b><small>${x.why}${k.later ? ' Starts next month.' : ''}</small></span>${x.back || v !== x.to ? '' : `<button class="mini" data-a="autoback" data-id="${i}">Take back</button>`}</div>`; }).join('')}${o.held.map((x, i) => x.who !== w.id || x.ask ? '' : `<div class="row"><span class="t mut">${Ord.KEYS[x.key].name}: not changed<small>${x.why}</small></span></div>`).join('')}</section>`).join('')}
    ${say('A decision you take back is left alone for three months. You can take away the free rein on each manager\u2019s page.')}<button class="pri" data-a="shut">Done</button>`);
}
const respons = ids => { const rows = [...(B.standing(s)?.rows.filter(x => !(x.id in AIMS)) || []), ...aimsNow().filter(x => x.value !== null)].filter(x => ids.includes(x.id)); return rows.length ? `<h3>Responsible for</h3><section class="pan list">${rows.map(y => `<div class="row"><span class="t">${y.name}<small>Target ${showT(y, y.want)}</small></span>${chip(y)}<span class="a">${showT(y, y.value)}</span></div>`).join('')}</section>` : ''; };
function deptSheet(id) {
  const d = DEPTS[id];
  open(`${title(d.name)}<section class="pan list"><div class="row"><span class="t">Staff</span><span class="a">${head(d)}</span></div><div class="row"><span class="t">Reports to</span><span class="a">${E.has(s, d.boss) ? E.role(s, d.boss).name : esc(s.owner || 'You')}</span></div><div class="row"><span class="t">Wages a month</span><span class="a">${kr(costOf(d))}</span></div></section>${say(d.does)}${goList(d.team)}${respons(d.aims)}<h3>Decisions</h3>${links(d.links)}`); paintCrew();
}
/* ---------- Plan: every choice there is, by area. What isn't possible yet says what it needs ---------- */
const NEEDS = { store: 'Needs a small warehouse', factory: 'Needs your own production' };
const needs = k => (['workers', 'lines'].includes(k) ? s.plan.place !== 'factory' && 'factory' : ['reps', 'managers', 'analyst', 'service', 'terms', 'insure'].includes(k) && s.plan.place === 'home' && 'store');
function planView() {
  const p = s.plan, d = s.strategy, nxt = (a, b) => (a === b ? fmt(a) : `${a} \u2192 ${b}`), own = p.place === 'factory', c = k => S.choice(s, k), boss = E.role(s, 'production').name.toLowerCase();
  const r = (id, icon, t, sub, v, a = 'edit') => { const n = needs(id); return row({ a: n ? 'edit' : a, id: n ? (n === 'factory' ? 'source' : 'place') : id, icon, t, sub: n ? NEEDS[n] : sub, v: n ? undefined : v, c: n ? 'off' : '' }); };
  const g = (h, rows) => `<h3>${h}</h3><section class="pan list icons">${rows.filter(Boolean).join('')}</section>`;
  const manager = id => { const x = E.role(s, id), off = needs('managers'); return row({ a: 'boss', id, icon: x.icon, t: x.name, sub: off ? NEEDS[off] : E.has(s, id) && who(id) ? `${esc(who(id).name)}, ${P.STYLES[P.kindOf(s, id)].name.toLowerCase()}${bossState(id) === 'Employed' ? '' : `. ${bossState(id)}`}` : bossState(id) === 'Not hired' ? `${kr(x.wage)} a month` : bossState(id), v: E.has(s, id) || p.managers[id] ? kr(x.wage) : off ? undefined : 'Hire', c: off ? 'off' : '' }); };
  return `<h1>Plan</h1><section class="pan list icons">${row({ a: 'tool', id: 'price', icon: 'gauge', t: '<b class="fb">Pricing tools</b>', sub: 'Demand, costs and what is left' })}</section>
    ${g('Product', [
      r('price', 'tag', 'Price', p.place === 'home' ? 'What customers pay online' : `Shops pay ${kr(p.price * C.wholesaleShare)}`, num('p-price', p.price, 'kr')),
      r('quality', 'layers', buys() ? 'Quality' : 'Material', `${kr(E.materialCost(s))} for each pair`, E.quality(s).name),
      r('model', 'pen', 'New model', s.model ? `Ready in ${s.model} ${s.model > 1 ? 'months' : 'month'}` : `Interest now ${Math.round(s.fresh * 100)} of 100`, s.model ? 'In progress' : p.model ? 'Starting' : 'None')])}
    ${g(buys() ? 'Purchasing' : 'Production', [
      r('make', 'box', pairsWord(), p.follow ? `Your ${boss} decides` : E.least(s) ? `At least ${fmt(E.least(s))}, at most ${fmt(E.capacity(s))}` : `At most ${fmt(E.capacity(s))} this month`, num('p-make', p.make)),
      row({ ...LINK.source(), sub: own === !buys() ? buys() ? `${kr(E.materialCost(s))} a pair` : 'Your own lines and staff' : 'From next month' }),
      buys() ? row({ ...LINK.drop(), sub: { none: `Wait: ${c('delivery').short}`, rest: 'The supplier covers what you run out of', all: 'Customers wait 3 to 5 weeks' }[E.drop(s)] }) : row({ a: 'edit', id: 'source', icon: 'truck', t: 'Online orders', sub: 'Only a supplier can send them for you', c: 'off' }),
      own ? row({ ...LINK.fill(), sub: fillNote() }) : '',
      r('lines', 'factory', 'Production lines', `Each has room for ${C.line.capacity} pairs a month`, nxt(s.lines, s.lines + p.lines)),
      r('workers', 'people', 'Production staff', goText('workers', '') || placesText(), nxt(s.workers, p.workers))])}
    ${g('Inventory', [
      row({ a: 'edit', id: 'place', icon: here().icon, t: 'Premises', sub: p.place === s.place ? here().rent ? `${kr(here().rent)} a month in rent` : 'No rent' : `${hall(E.placeOf(p))} from next month`, v: hall(here()) }),
      row({ a: 'edit', id: 'buffer', icon: 'gauge', t: 'Safety stock', sub: safety(), v: d.buffer + '%' }),
      row({ a: 'detail', id: 'stock', icon: 'box', t: 'In stock', sub: E.space(s) ? `Room for ${fmt(E.space(s))} more pairs` : 'Nothing more fits', v: fmt(s.units) })])}
    ${g('Sales', [
      r('promo', 'percent', 'Promotion', 'Online, this month', ['None', '\u221210%', '\u221225%'][C.promos.findIndex(x => x.id === p.promo)]),
      r('delivery', 'truck', 'Delivery time', `${kr(c('delivery').cost)} a pair online`, c('delivery').short),
      r('service', 'chat', 'Customer service', goText('service', '') || (c('service').cost ? `${kr(c('service').cost)} a month` : 'No cost'), c('service').short),
      r('reps', 'store', 'Sales team', goText('reps', '') || `${Math.round(s.retailers)} shops sell your shoes`, nxt(s.reps, p.reps)),
      row({ a: 'stores', icon: 'store', t: 'Stores', sub: storesWord(), v: storesV() }),
      r('terms', 'clock', 'Shops\u2019 payment terms', `Shops owe you ${kr(s.b.receivables)}`, c('terms').short),
      r('insure', 'check', 'Credit insurance', E.onCredit(s) ? 'If a shop closes before it has paid' : 'Your shops pay at once', Cr.insured(s) ? 'Insured' : 'None')])}
    ${g('Marketing', [
      r('channels', 'horn', 'Ad spend', p.adsBy ? 'Your marketing manager divides it' : Ads.running(p.ads).map(x => x.name).join(', ') || 'Nothing running', num('p-ads', adsCost(), 'kr')),
      row({ ...LINK.camps() }),
      last() && row({ a: 'detail', id: 'ads', icon: 'bars', t: 'Results from the ads', sub: 'Clicks, orders and sales per krona' }),
      row({ ...LINK.research(), sub: labWord() })])}
    ${g('Other countries', [...lands().map(x => row(landRow(x.id))), p.enter && row(landRow(p.enter)), lands().length + (p.enter ? 1 : 0) < C.markets.length && row({ a: 'markets', id: '', icon: 'globe', t: 'Sell in a new country', sub: lands().length ? 'Own customers and rivals' : 'Four countries to choose from' })])}
    ${g('Managers', [...C.managers.map(x => manager(x.id)), helperRow('mna'), helperRow('rd'), helperRow('analyst')])}
    ${g('Salaries', [
      row({ a: 'edit', id: 'raise', icon: 'people', t: 'Pay review', sub: january() ? `${pctf(Pay.raise(s))} more from February` : 'Every January', v: raiseWord() }),
      row({ a: 'edit', id: 'bonus', icon: 'target', t: 'Bonus', sub: d.bonus ? d.bonusAll ? 'For everyone' : 'For managers' : 'By results', v: bonusWord() }),
      (Bon.standing(s).length || s.bonus.last) && row({ a: 'detail', id: 'bonus', icon: 'bars', t: 'How the bonuses stand', sub: Bon.standing(s).length ? 'So far this year' : `${E.fy(s.bonus.last.year)}`, v: kr(Bon.standing(s).length ? bonusNow() : s.bonus.last.total) })])}
    ${g('Financing', [
      r('loan', 'bank', 'Bank loan', `Limit ${E.loanLimit(s) >= 1e6 ? short(E.loanLimit(s)) + NB + 'kr' : kr(E.loanLimit(s))}`, p.loan ? `${short(s.b.loan)} \u2192 ${short(s.b.loan + p.loan)}` : num('p-loan', s.b.loan, 'kr')),
      r('dividend', 'coins', 'Dividend to you', 'Share of profit, in January', d.dividend ? d.dividend + '%' : 'None'),
      r('payout', 'coins', 'Extra dividend', S.free(s) >= 10000 ? `Up to ${kr(Math.floor(Math.max(0, Math.min(S.free(s), s.b.cash)) / 10000) * 10000)} now` : 'Needs earlier profits', p.payout ? kr(p.payout) : 'None'),
      row({ ...(E.has(s, 'cfo') && last() ? { a: 'detail', id: 'cash', sub: 'What your CFO would use it for' } : { a: 'boss', id: 'cfo', sub: 'Needs a CFO', c: 'off' }), icon: 'bank', t: 'Spare cash' }),
row({ ...(E.has(s, 'cfo') ? { a: 'detail', id: 'capital', sub: 'Your CFO\u2019s advice on the mix' } : { a: 'boss', id: 'cfo', sub: 'Needs a CFO', c: 'off' }), icon: 'shield', t: 'Debt and equity' }),
      row({ a: 'companies', icon: 'store', t: 'Companies and shares', sub: buyWord(), v: buyCost() })])}
    ${g('Targets', [...aimsNow().map(y => row({ a: 'target', id: y.id, icon: AIMS[y.id].icon, t: y.name, sub: y.value === null ? 'Needs a closed month' : `${showT(y, y.value)} now`, v: y.want ? showT(y, y.want) : 'None' })), row(LINK.budget())])}`;
}
function ownerSheet() {
  const v = HERO.value.now(), st = B.standing(s);
  open(`${title(esc(s.owner || 'You'))}<section class="pan list"><label class="row"><span>Your name</span><input type="text" id="owner" maxlength="28" value="${esc(s.owner)}" placeholder="Owner" autocomplete="off"></label><div class="row"><span class="t">Ownership</span><span class="a">100%</span></div><div class="row"><span class="t">Company value</span><span class="a">${kr(v)}</span></div><div class="row"><span class="t">Dividends received</span><span class="a">${kr(s.paidOut)}</span></div>${st ? `<div class="row"><span class="t">Targets met this year</span><span class="a">${st.met} of ${st.of}</span></div>` : ''}</section>
    ${say('As the owner you decide the targets, the required margins and how much profit to take out. Until you hire managers, you also run it from day to day.')}<h3>Decisions</h3>${links(['budget', 'dividend'])}`);
}

/* ---------- Drawing ---------- */
/* Tips the first time something is opened, and the short tour of the tabs. What has been seen belongs to the player, not the company. */
let touring = -1;
const keepSet = () => store.set('manager-settings', set), place = () => (tab === 'home' ? (last() ? 'after' : 'home') : tab === 'money' ? ui.report : tab === 'strategy' ? ui.page : tab);
function tip(id, after) {
  if (!set.tips || helped() === 'real' || touring >= 0 || !after || !s.begun || !$('welcome').hidden && !$('welcome').classList.contains('out')) return; const now = `${Keep.idOf(s)}-${s.month}`; if (!Guide.due(set.seen, id, now)) return;
  if (!set.seen[id]) { set.seen[id] = now; keepSet(); }
  after.insertAdjacentHTML('afterend', `<aside class="tip" data-tip="${id}">${ic('info')}<p>${esc(Guide.TIPS[id](s))}</p><button data-a="tipok" data-id="${id}">Got it</button></aside>`);
}
function tour(i) {
  touring = i; $('tour')?.remove(); $('dock').classList.toggle('touring', i >= 0); if (i < 0) { set.toured = true; keepSet(); return draw(); }
  const [id, name, text] = Guide.TOUR[i], n = Guide.TOUR.length; tab = id; draw(true); toTop();
  $('tabs').insertAdjacentHTML('beforebegin', `<section id="tour" style="--i:${i}" aria-labelledby="tour-t"><p class="sm">${i + 1} of ${n}</p><h2 id="tour-t" tabindex="-1">${name}</h2><p>${esc(text(s))}</p><div><button data-a="tour" data-id="-1">${i < n - 1 ? 'Skip' : ''}</button><button class="go1" data-a="tour" data-id="${i < n - 1 ? i + 1 : 'end'}">${i < n - 1 ? 'Next' : 'Start playing'}</button></div></section>`);
  $('tour-t').focus({ preventScroll: true });
}
/* A new player gets the tour in the first company, once the setup is out of the way. */
const greet = () => setTimeout(() => { if (set.tips && !set.toured && touring < 0 && s.begun && (!s.history.length || s.further) && !up() && ($('welcome').hidden || $('welcome').classList.contains('out'))) tour(0); }, 450);
function draw(enter) {
  Cl.use(s);
  if (!V[tab]) tab = 'home';
  const v = $('view');
  if (s.begun) deliver(); $('where').textContent = tab === 'home' ? s.name : `${s.name} \u00b7 ${E.dated(s.month)}`;
  v.innerHTML = V[tab](); roll(v); v.classList.toggle('in', !!enter);
  $('tabs').querySelectorAll('button').forEach((b, i) => { const on = b.dataset.id === tab; if (on) { b.setAttribute('aria-current', 'page'); $('tabs').style.setProperty('--i', i); } else b.removeAttribute('aria-current'); });
  $('close').hidden = tab !== 'home';
  if (!busy) $('close').firstChild.textContent = s.over ? 'See how it ended' : `Close ${E.monthName(s.month)}`;
  if (tab === 'home') { paintAreas(); paintAds(); } else if (tab === 'money') { drawTrend(); drawAhead(); } else if (tab === 'strategy') { drawShare(); openTheories(); }
  tip(place(), v.querySelector('h1 + .segs') || v.querySelector('h1'));
}

/* ---------- Market and competitors ---------- */
const shareNow = () => { const m = last()?.market; return m?.all ? (last().pl.online + last().pl.wholesale) / m.all * 100 : 0; };
const nth = n => n + (['', 'st', 'nd', 'rd'][n] || 'th');
/* Research never gives one exact figure, only a range. */
const guess = (key, n, half, least, f = fmt, unit = '', top) => rng(Rs.about(s, key, n, half, least, top), f, unit), dec1 = n => E.dec(n), shareIn = (y, m = s.month) => guess('market', y, 0.12, 0.2, y < 10 ? dec1 : v => String(Math.round(v)), '%', 100);
/* What is known about a competitor: a range, or a dash until somebody has found out. */
const minus = x => String(x).replace(/^-/, '\u2212'), rng = (e, f = fmt, unit = '') => !e ? '\u2013' : e.lo === e.hi ? `${minus(f(e.lo))}${unit}` : `${minus(f(e.lo))}${e.hi < 0 || e.lo < 0 ? ' to ' : '\u2013'}${minus(f(e.hi))}${unit}`, knows = id => Rs.LEVELS[Rs.level(s, id) - 1], pips = id => `<span class="pips" aria-hidden="true">${Rs.LEVELS.map((x, i) => `<i class="${i < Rs.level(s, id) ? 'on' : ''}"></i>`).join('')}</span>`;
const researchCost = () => Rs.budget(s) + Rs.ordered(s), watchWord = () => (researchCost() ? kr(researchCost()) : 'None'), watchSub = () => (researchCost() ? 'This month' : 'Know your competitors');
const studyRow = (kind, id, t, sub, cost, off) => `<button class="row" role="checkbox" aria-checked="${Rs.chosen(s, kind, id)}" data-a="study" data-id="${kind}" data-v="${id}" ${off ? 'disabled' : ''}>${ck()}<span class="t">${t}<small>${sub}</small></span><span class="v">${kr(cost)}</span></button>`;
function rivalsBody() {
  const l = Rs.followed(s), all = [['se', 'Sweden'], ...lands().map(x => [x.id, Mk.info(x.id).name])], more = all.length > 1, R = C.research;
  return `<h3 style="margin-top:0">Follow them every month</h3>${picks('watch', R.watch.map(k => ({ id: k, name: k ? `${kr(k)} a month` : 'Nobody follows them', note: k ? `In time: ${Rs.LEVELS[R.levels.filter(x => Rs.reached(s, k) >= x).length - 1].name.toLowerCase()}` : 'What you know grows old' })), x => x.id === Rs.budget(s), () => '')}${say(`Divided between ${l.length === 1 ? 'one competitor' : `${l.length} competitors`}${more ? ' in all your countries' : ''}, so more companies need more money. It takes some months to get there.${E.has(s, 'marketing') ? ' Your marketing manager gets more out of the same money.' : ''}`)}
    <h3>Studies from outside</h3><section class="pan list" style="--in:54px">${all.flatMap(([id, name]) => ['ask', 'report'].map(k => { const early = k === 'report' && !Rs.reportable(s, id); return studyRow(k, id, R[k].name + (more ? `, ${name}` : ''), early ? 'Comes when the market has been measured for some months' : R[k].note, Rs.COSTS[k](s), early); })).join('')}</section><p class="mut sm wnote">Paid once, and ready when you close ${E.monthName(s.month)}. What a study says gets less certain with every month.</p>
    <h3>What you know</h3><section class="pan list">${l.map(v => `<button class="row" data-a="rival" data-id="${v.id}"><span class="t">${M.about(v).name}<small>${knows(v.id).name}</small></span>${pips(v.id)}${ic('go', 'go')}</button>`).join('')}</section>`;
}
/* R&D: who leads it, what they work on and what has been found out. The competitors have a page of their own behind one row. */
const labKind = k => Lab.parse(k).c, left2 = x => { const n = Math.max(1, x.end - s.month); return n > 1 ? `Ready in ${n} months` : 'Ready next month'; }, foundId = x => `${x.key}-${x.m}`;
const foundRow = x => row({ a: 'found', id: foundId(x), t: Lab.tell(s, x).title, sub: `${Lab.name(x.key)}, ${E.dated(x.m)}` });
function labBody() {
  const head = s.rd || s.plan.rd, run = Lab.running(s), plan = Lab.planned(s), done = Lab.results(s).slice().reverse(), room = Lab.room(s), auto = s.lab?.auto ?? true, team = s.plan.rdteam ?? Lab.team(s);
  return `<section class="pan list icons">${helperRow('rd')}</section>${head ? `<h3>Projects</h3><section class="pan list">${run.map(x => `<div class="row"><span class="t">${Lab.name(x.key)}<small>${left2(x)}, ${kr(x.fee)} a month</small><span class="meter" style="display:block"><i style="width:${Math.round((s.month - x.m) / (x.end - x.m) * 100)}%"></i></span></span></div>`).join('')}${plan.map(k => `<div class="row"><span class="t">${Lab.name(k)}<small>Starts when you close ${E.monthName(s.month)}. ${kr(Lab.cost(s, k))}</small></span><button class="mini no" data-a="labpick" data-id="${k}" data-v="back">Remove</button></div>`).join('')}${room > 0 ? row({ a: 'projects', t: 'Start a project', sub: `Room for ${room} more` }) : !run.length && !plan.length ? '<div class="row"><span class="t">Nothing yet</span></div>' : ''}</section>
    <section class="pan list"><button class="row" role="checkbox" aria-checked="${auto}" data-a="labauto">${ck()}<span class="t">They choose the projects<small>${auto ? `For up to ${kr(Lab.budget(s))} a month, when there is money for it` : 'You start them yourself'}</small></span></button>${fold('Budget and researchers', `<div class="ctl">${seg('labmoney', C.rd.budgets.map(b => [String(b), short(b)]), String(Lab.budget(s)), 'Most for projects a month')}<p class="mut sm wnote">The most their own projects may cost a month, in kronor.</p>${seg('labteam', Array.from({ length: C.rd.most + 1 }, (_, n) => [String(n), n ? `${n} more` : 'Only the head']), String(team), 'Researchers')}<p class="mut sm wnote">Each researcher makes room for one more project at a time, for ${kr(Lab.researcher(s))} a month.</p></div>`)}</section>` : ''}
    ${done.length ? `<h3>Results</h3><section class="pan list">${done.slice(0, 3).map(foundRow).join('')}${done.length > 3 ? row({ a: 'results', t: 'All results', v: done.length }) : ''}</section>` : ''}
    <h3>Customers and competitors</h3><section class="pan list icons">${demandRow('people')}${row({ a: 'edit', id: 'rivalwatch', icon: 'gauge', t: 'Competitors', sub: Rs.budget(s) ? 'Followed every month' : 'Prices and yearly reports', v: researchCost() ? kr(researchCost()) : '' })}</section>`;
}
function projectsSheet() {
  const room = Lab.room(s), tip = Lab.ideas(s).slice(0, 2), item = (k, why) => { const no = Lab.stop(s, k), on = Lab.planned(s).includes(k), c = labKind(k); return `<button class="row" role="checkbox" aria-checked="${on}" data-a="labpick" data-id="${k}" ${no || !on && room < 1 ? 'disabled' : ''}>${ck()}<span class="t">${Lab.name(k)}<small>${no || `${why || c.note}. ${c.n > 1 ? `${c.n} months` : '1 month'}${c.hit ? `, works about ${Math.round(Lab.chance(s, Lab.parse(k).kind) * 10)} times in 10` : ''}`}</small></span><span class="v">${short2(Lab.cost(s, k))}</span></button>`; };
  open(`${title('Start a project')}${say(room > 0 ? `Room for ${room} more. Paid a little each month until it is ready.` : 'There is no room for more right now. A researcher makes room for one more.')}${tip.length && Coach.help(s) !== 'real' ? `<h3>${s.rd ? `${esc(s.rd.name)} would choose` : 'Worth a look'}</h3><section class="pan list" style="--in:54px">${tip.map(x => item(x.key, x.why)).join('')}</section>` : ''}
    <h3>All projects</h3><section class="pan list">${Lab.list(s).map(g => fold(g.title, `<section class="list" style="--in:54px">${g.items.map(k => item(k)).join('')}</section>`, g.items.length > 1 ? `${g.items.length} to choose from` : Lab.name(g.items[0]))).join('')}</section><button class="pri" data-a="edit" data-id="research">Done</button>`);
}
function foundSheet(id) {
  const x = Lab.find(s, id); if (!x) return; const y = Lab.tell(s, x), go = y.links.filter(l => l[1] !== 'country' || Mk.info(l[2])).map(([t, a, i]) => (t ? row({ a, id: i, t }) : row({ ...LINK[i](), icon: '' })));
  open(`${title(Lab.name(x.key))}<section class="pan"><p class="mut sm">${E.dated(x.m)}. Cost ${kr(x.paid)}</p><h2>${y.title}</h2><p style="margin-top:4px">${y.text}</p>${x.sure ? `<p class="mut sm" style="margin-top:8px">${x.sure}</p>` : ''}</section>
    ${y.rows.length ? `<section class="pan list">${y.rows.map(r => fig(r[0], r[1], r[2] || '')).join('')}</section>` : ''}
    ${x.parts?.length ? `<h3>What it builds on</h3><section class="pan list">${x.parts.map(p => fold(T.find(p.id).name, `<div class="row"><span class="t">${p.shows}<small>${p.then}</small><small>${p.sure}</small></span></div>${p.go ? row({ a: p.go[0], id: p.go[1], t: 'Look at it' }) : ''}${row({ a: 'learn', id: p.id, t: 'The theory' })}`, p.shows)).join('')}</section>${x.not ? `<h3>Not used</h3><section class="pan list"><div class="row"><span class="t">${x.not[1]}<small>${x.not[2]}</small></span></div></section>` : ''}` : ''}
    ${x.ids?.length ? `<section class="pan list">${x.ids.filter(i => s.rivals.list.some(v => v.id === i)).map(i => row({ a: 'rival', id: i, t: M.about({ id: i }).name, sub: knows(i).name })).join('')}</section>` : ''}
    ${go.length ? `<h3>What you can do</h3><section class="pan list">${go.join('')}</section>` : ''}<button class="pri" data-a="shut">Done</button>`);
}
const resultsSheet = () => open(`${title('Results')}<section class="pan list">${Lab.results(s).slice().reverse().map(foundRow).join('')}</section>${say('What you found out stays here, also if the department closes.')}<button class="pri" data-a="edit" data-id="research">Done</button>`);
/* What people would buy at different prices, also before the first order. */
const again = f => { const y = dlg.scrollTop; f(); dlg.scrollTop = y; };
/* Another tab in the same sheet: the sheet, its title and the tabs stay where they are, and only the content below changes. */
const turn = (id, f) => setTimeout(() => { if (!up()) return; again(f); dlg.querySelector(`[data-a=seg][data-id="${id}"][aria-pressed=true]`)?.focus({ preventScroll: true }); }, 240);
const pairsIn = ([a, b]) => (a === b ? fmt(a) : `${fmt(a)}\u2013${fmt(b)}`);
const demandWord = () => { const x = Dm.latest(s), p = x?.by[s.plan.quality]?.reduce((a, b) => (Math.abs(b.price - s.plan.price) < Math.abs(a.price - s.plan.price) ? b : a)); return p ? `${pairsIn(p.first.all)} pairs a month at ${kr(p.price)}` : x ? `From ${E.monthName(x.m)} ${E.calendar(x.m)}` : (n => n ? `What people would pay, from ${kr(n)}` : 'A quick study is free')(Dm.cost(s, 'quick')); };
const demandRow = icon => row({ a: 'demand', id: '', icon, t: Dm.latest(s) ? 'Demand report' : 'Find out the demand', sub: demandWord() });
/* The report that comes every month: what it says now, how the last ones did and who uses it. */
function demandEach() {
  const on = Dm.standing(s), kind = on || ui.dmev || Dm.KINDS[1], n = Dm.monthly(s, kind), x = Dm.thisMonth(s), d = Dm.moved(s), l = Dm.kept(s), boss = E.has(s, 'production') && s.plan.follow;
  return `<h3>A report every month</h3>${seg('dmev', Dm.KINDS.map(k => [k, C.demand.kinds[k].name]), kind, 'Kind of report')}<section class="pan list"><button class="row" role="switch" aria-checked="${!!on}" data-a="dmeach"><span class="t">${on ? 'Comes every month' : 'Get it every month'}<small>${n ? `${kr(n)} a month, half the price of one` : 'Free'}</small></span><i class="sw"></i></button>${x ? wline(`Orders in ${E.monthName(s.month)}`, pairsIn(x.range), d === null ? 'With your plan now' : Math.abs(d) < 0.01 ? 'About as many as last time, season left out' : `${pctf(Math.abs(d) * 100)} ${d > 0 ? 'more' : 'fewer'} than last time, season left out`) : ''}${l.length ? fold('How it has done', l.map(y => wline(E.dated(y.m), `${fmt(y.want)} ordered`, `The report said ${pairsIn(y.said)}`)).join(''), `${l.filter(y => y.want >= y.said[0] && y.want <= y.said[1]).length} of the last ${l.length} were inside the range`) : ''}</section>
    <p class="mut sm wnote">${boss ? 'Your production manager plans the number of pairs by it, and reads it by how it turned out before.' : 'A production manager who sets the number of pairs plans by it.'}${seller() ? ' Your sales manager sees what other prices would give.' : ''}</p>`;
}
function demandOrder(first) {
  const left = Dm.KINDS.filter(k => !Dm.done(s, k)); if (!left.length) return ''; if (!left.includes(ui.dmkind)) ui.dmkind = left[0]; const n = Dm.cost(s, ui.dmkind);
  return `${first ? '' : '<h3>Order a new report</h3>'}<section class="pan list" style="--in:54px" role="radiogroup" aria-label="Reports">${Dm.KINDS.map(k => { const x = C.demand.kinds[k], had = Dm.done(s, k), c = Dm.cost(s, k); return `<button class="row" role="radio" aria-checked="${k === ui.dmkind}" data-a="dmkind" data-id="${k}" ${had ? 'disabled' : ''}>${ck()}<span class="t">${x.name}<small>${had ? 'Done this month' : x.note}</small></span><span class="v">${c ? kr(c) : 'Free'}</span></button>`; }).join('')}</section>
    <button class="${first ? 'pri' : 'sec'}" data-a="dmorder">${n ? `Order for ${kr(n)}` : 'Order for free'}</button><p class="mut sm wnote">You get it at once, and pay when you close ${E.monthName(s.month)}.</p>`;
}
/* The market as a whole, and how much of it that would be the player's own. */
function marketPart(x, view, q, p, near) {
  const m = x.market?.[view]; if (!m) return ''; const own = p[view].all, part = Dm.part(m.all, own), pc = n => String(n), help = helped(), most = part[1];
  return `<h3>The whole market, pairs a month</h3><section class="pan list">${wline('All sneakers', pairsIn(m.all), 'Sold by all companies together')}${m[q] ? wline(`${C.qualities.find(y => y.id === q).name} sneakers`, pairsIn(m[q]), q === s.plan.quality ? 'The kind you sell' : 'One of the three kinds') : ''}${wline('Your part', `${pc(part[0])}\u2013${pc(part[1])}%`, `Of all sneakers, at ${kr(p.price)}`, 'sum')}</section>${help === 'real' ? '' : `<p class="mut sm" style="padding-inline:16px">${most < 15 ? 'Most people buy from somebody else, so you grow by winning customers from the others.' : most < 40 ? 'You would be one of the larger companies. You can still win customers from the others.' : 'You would have a large part of the market already, so it gets harder to grow here.'}</p>`}`;
}
function demandSheet() {
  { const k = Dm.due(s); if (k) { Dm.file(s, Dm.make(s, k, true)); ui.dm = Dm.reports(s).length - 1; save(); } }
  const l = Dm.reports(s), x = l[ui.dm] || l.at(-1); if (!x) { open(`${toolTop('demand')}${say('People who buy shoes are asked what they would pay for yours. The report says how many pairs a month they would order at different prices, who they are and how it changes over the year.')}${demandOrder(true)}${demandEach()}`); sheet.demand = true; return; }
  const qs = Object.keys(x.by), q = qs.includes(ui.dmq) ? ui.dmq : qs.includes(s.plan.quality) ? s.plan.quality : qs[0], view = ui.dmview || 'first', rows = x.by[q], top = Math.max(...rows.map(p => p[view].all[1])), near = rows.reduce((a, b) => (Math.abs(b.price - x.price) < Math.abs(a.price - x.price) ? b : a)), p = rows.find(y => y.price === ui.dmp) || near, name = id => C.qualities.find(y => y.id === id).name;
  const aim = helped() === 'learn' && q === s.plan.quality && G.meet(asPlanned());
  open(`${toolTop('demand')}<p class="mut sm" style="padding-inline:16px">${C.demand.kinds[x.kind].name}, ${E.monthName(x.m)} ${E.calendar(x.m)}${lands().length ? '. Sweden only' : ''}</p>${demandEach()}<h3>${x === l.at(-1) ? 'The latest report' : 'The report from that month'}</h3>
    ${qs.length > 1 ? seg('dmq', qs.map(k => [k, name(k)]), q, 'Material') : ''}${seg('dmview', Dm.PERIODS, view, 'View')}
    ${marketPart(x, view, q, p, near)}<h3>Only from you, pairs a month</h3><section class="pan list dm">${rows.map(y => { const [a, b] = y[view].all; return `<button class="row" aria-pressed="${y === p}" data-a="dmprice" data-id="${y.price}"><span class="dp">${kr(y.price)}</span><span class="db" aria-hidden="true"><i style="left:${a / top * 100}%;width:${Math.max(2, (b - a) / top * 100)}%"></i></span><span class="v">${pairsIn(y[view].all)}</span></button>`; }).join('')}</section>
    <p class="mut sm" style="padding-inline:16px">${view === 'first' ? `Each month from ${E.monthName(x.m)} to ${E.monthName(x.m + 2)}, on average.` : `An ordinary month, if ${C.demand.known} of 100 knew the brand and liked it. Getting there takes time and ads.`} Tap a price to see who would buy.${aim ? ` By the estimate, most money is left somewhere between ${kr(aim.price[0])} and ${kr(aim.price[1])}.` : ''}</p>
    <h3>Who would buy from you at ${kr(p.price)}</h3><section class="pan list">${p[view].shops[1] ? `<div class="row"><span class="t">Online<small>These kinds of buyers together</small></span><span class="a">${pairsIn([0, 1].map(j => G.round2(Dm.WHO.reduce((a, [k]) => a + (k === 'shops' ? 0 : p[view][k][j]), 0))))}</span></div>` : ''}${Dm.WHO.filter(([k]) => k !== 'shops' || p[view].shops[1]).map(([k, t, note]) => `<div class="row"><span class="t">${t}<small>${note}</small></span><span class="a">${pairsIn(p[view][k])}</span></div>`).join('')}</section>
    <h3>Demand over the year</h3><section class="pan"><div class="chart" id="dm-c"></div></section><p class="mut sm" id="dm-t" style="padding-inline:16px"></p>
    ${x.model ? `<h3>A new model</h3><section class="pan list"><div class="row"><span class="t">Change in orders<small>When people have seen it, if they like it</small></span><span class="a">${x.model.map(n => `${n > 0 ? '+' : ''}${n}`.replace('-', '\u2212')).join(' to ')}%</span></div></section>` : ''}
    <h3>How it was counted</h3><section class="pan list"><div class="row"><span class="t">Ads a month</span><span class="a">${kr(x.ads)}</span></div><div class="row"><span class="t">Sales team</span><span class="a">${x.reps || 'None'}</span></div></section><p class="mut sm" style="padding-inline:16px">With enough pairs in stock, and nothing unexpected. It can be wrong, also outside the range.</p>
    ${l.length > 1 ? `<h3>Your reports</h3><section class="pan list">${l.map((y, i) => [y, i]).reverse().filter(([y]) => y !== x).map(([y, i]) => row({ a: 'demand', id: i, t: C.demand.kinds[y.kind].name, sub: `${E.monthName(y.m)} ${E.calendar(y.m)}` })).join('')}</section>` : ''}
    ${demandOrder()}`); sheet.demand = true;
  const at = s.month % 12, text = i => slot('dm-t', (n => `${E.monthName(i)}: ${Math.abs(n) < 3 ? 'about an ordinary month' : `about ${Math.abs(n)}% ${n > 0 ? 'more' : 'fewer'} pairs than an ordinary month`}`)(x.season[i] - 100)); chart($('dm-c'), { type: 'bar', data: x.season.map((y, i) => ({ x: mlabel(i), y })), label: 'Demand each month, where 100 is an ordinary month', onPick: i => text(i ?? at) }); text(at);
}
const rivalsOn = () => s.rivals.list.filter(v => !v.closed);
const effect = f => { const n = Math.round((f - 1) * 100); return Math.abs(n) < 3 ? 'About the same orders as in a normal market' : n < 0 ? `Fewer orders than in a normal market` : n > 0 ? `More orders than in a normal market` : 'No effect to speak of'; };
const homeMarket = () => { const m = Rs.market(s) && last()?.market; if (!m) return `${rivalsOn().length} companies sell to the same customers`; return `You are ${nth(m.rank)} of ${rivalsOn().length + 1} in sales`; };
const nearPrices = () => { const l = rivalsOn().filter(v => Rs.quality(s, v) === s.plan.quality).map(v => `${M.about(v).name} asks ${kr(M.shelf(v))}`); return l.length ? ` For a similar shoe, ${l.join(' and ')}.` : ''; };
/* Another country, dressed up as the company, so the same views can show it. */
let mine = null; const abroad = (id, f) => { const mk = id && Mk.get(s, id); if (!mk) return f(); const home = mine = s; s = Mk.view(s, mk); try { return f(); } finally { s = home; mine = null; } };
const landOf = id => C.markets.find(x => [...x.rivals, ...x.newcomers].some(y => y.id === id))?.id, landNow = () => { const mk = Mk.get(s, ui.land); return mk && !mk.wait ? ui.land : ''; }, shownLand = () => tab === 'strategy' && ui.page === 'market' && landNow();
const landSeg = () => { const l = lands().filter(x => !x.wait); return l.length ? seg('land', [['', C.country], ...l.map(x => [x.id, { uk: 'UK', us: 'USA' }[x.id] || Mk.info(x.id).name])], landNow(), 'Country') : ''; };
const times10 = v => v >= 0.995 ? `${v.toFixed(1).replace('.0', '')} times` : `${Math.round(v * 100)}%`;
const rateText = id => { const x = Mk.info(id), v = Mk.rate(s, id), w = s.world[id].rates, was = w[Math.max(0, w.length - 7)], d = Math.round((s.world[id].rate / was - 1) * 100); return [`${v.toFixed(2)}${NB}kr`, w.length < 3 ? `For one ${x.cur}` : `For one ${x.cur}. ${d ? `${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)}% in half a year` : 'About the same as half a year ago'}`]; };
function marketsSheet() {
  open(`${title('Other countries')}${say('The shoes, the premises, the production and the managers are shared, so every country needs its part of the pairs. The customers, the competitors and the price are its own.')}<section class="pan list icons">${row({ a: 'policy', icon: 'doc', t: 'Company policy', sub: 'Rules for the country managers' })}</section>
    ${[...C.markets].sort((a, b) => !!Mk.get(s, b.id) - !!Mk.get(s, a.id)).map(x => `<section class="pan list icons">${row({ ...landRow(x.id), t: `<b class="fb">${x.name}</b>` })}<div class="row"><span class="t mut sm">${x.note}</span></div></section>`).join('')}
    ${(s.left || []).length ? `<h3>Countries you have left</h3><section class="pan list">${s.left.map(x => `<div class="row"><span class="t">${Mk.info(x.id).name}<small>${E.monthName(x.since)} ${E.calendar(x.since)}, to ${E.monthName(x.m)} ${E.calendar(x.m)}</small></span><span class="a ${x.total < 0 ? 'neg' : ''}">${kr(x.total)}</span></div>`).join('')}</section>` : ''}`);
}
function countrySheet(id) {
  const x = Mk.info(id), mk = Mk.get(s, id), [rate, moved] = rateText(id), eco = s.world[id].eco.hist.at(-1).mood, line = (t, v, sub = '', c = '') => `<div class="row ${c}"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`, p1 = v => Math.round(v * 100) + '%';
  const terms = `<h3>What it takes</h3><section class="pan list">${line('Freight', kr(Pay.cost(s, x.freight)), 'For each pair')}${line('Customs', x.duty ? p1(x.duty) : 'None', x.duty ? 'Of the price' : '')}${line('Pairs sent back', p1(x.returns), `Each costs ${kr(Pay.cost(s, x.back))}`)}${line('Office and customer service', kr(Mk.office(s, id)), 'A month')}${fig('Exchange rate', rate, moved)}${line('Household confidence', eco, '100 is ordinary')}</section>`;
  if (!mk) {
    const cost = Mk.entry(s, id), on = s.plan.enter === id, other = s.plan.enter && !on ? Mk.info(s.plan.enter).in : null, has = s.b.cash + s.plan.loan, lack = Math.ceil(Math.max(0, cost - has) / 10000) * 10000, room = E.loanLimit(s) - s.b.loan - s.plan.loan;
    return open(`${title(x.name)}<section class="pan"><p>${x.note}</p></section><section class="pan list">${line('Buyers', times10(x.size), 'Compared with Sweden')}${line('What people pay for shoes', x.dear > 1.03 ? `${Math.round((x.dear - 1) * 100)}% more` : x.dear < 0.97 ? `${Math.round((1 - x.dear) * 100)}% less` : 'About the same', 'Compared with Sweden')}</section>
      ${(f => (f ? `<section class="pan list">${row({ a: 'found', id: foundId(f), t: Lab.tell(s, f).title, sub: `Studied in ${E.dated(f.m)}` })}</section>` : s.rd ? `<section class="pan list icons">${row({ a: 'projects', icon: 'pen', t: 'Let R&D study it first', sub: 'What could be sold, and what would be left' })}</section>` : ''))(Lab.studied(s, id))}<h3>Who will run it</h3>${landRowOf(id)}${cares(id)}${terms}<h3>Competitors</h3><section class="pan list">${x.rivals.map(y => line(y.name, kr(y.price))).join('')}</section>
      <section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${on}" data-a="openland" data-id="${id}" ${!on && lack ? 'disabled' : ''}>${ck()}<span class="t">Open in ${x.in}<small>${!on && lack ? `It costs ${kr(cost)}, and you have ${kr(has)}` : `${kr(cost)}, paid when the month closes. The shop is ready in ${E.monthName(s.month + x.wait + 1)}${on ? '' : other ? `. You can start in one country a month, so this replaces ${other}` : ''}`}</small></span></button></section>
      ${on ? say(`You start in ${x.in} when you close ${E.monthName(s.month)}. You can change your mind until then.${s.plan.loan > 0 ? ` You borrow ${kr(s.plan.loan)}.` : ''}`) : lack ? room >= lack ? `<section class="pan list icons">${row({ a: 'lend', id, icon: 'bank', t: `Borrow ${kr(lack)} and open`, sub: `The bank lends up to ${kr(room)} more, at ${pctf(E.rate(s) * 100)} a year` })}</section>` : say(`The bank lends ${room >= 10000 ? `only ${kr(room)}` : 'nothing'} more now. ${s.history.length ? 'Better results and more money in the account change that.' : ''}`) : ''}
      ${say('Nobody there knows the brand from the start, and that takes ads and time to change. You can leave again, but what it has cost doesn\u2019t come back.')}<button class="pri" data-a="shut">Done</button>`);
  }
  const l = Mk.past(s, id), h = l[l.length - 1], q = l.slice(-3), sum = k => q.reduce((a, y) => a + y[k], 0), said = Voice.voices(s).filter(v => v.link[0] === 'country' && v.link[1] === id), [lo, hi, step] = Mk.priceRange(s, id), out = s.plan.exit === id, runs = mk.boss && !mk.wait, shut2 = `<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${out}" data-a="leave" data-id="${id}">${ck()}<span class="t">Leave ${x.in}<small>${kr(Mk.closing(s, id))} to close${Ld.notice(s, id) ? `, with ${esc(mk.boss.name)}\u2019s notice` : ''}, paid when the month closes. The customers and the name are lost</small></span></button></section>`;
  const range2 = (k, a, b, st, v, l1, l2) => `<input type="range" data-far="${k}" data-id="${id}" aria-label="${k === 'price' ? 'Price' : 'Ad spend'} in ${x.in}" min="${a}" max="${b}" step="${st}" value="${v}"><div class="ends"><span>${l1}</span><span>${l2}</span></div>`;
  open(`${title(x.name)}
    ${mk.wait ? `<section class="pan"><h2>Opens in ${opensIn(mk)}</h2><p class="mut" style="margin-top:4px">The company and the shop are being prepared. You can set the price and the ads now, and there have to be shoes in stock when it opens.</p></section>` : ''}
    ${h ? `<section class="pan"><p class="mut sm" id="fa-t"></p><p class="val" id="fa-n" style="text-align:left"></p>${l.length > 1 ? '<div class="chart" id="fa-c"></div>' : ''}</section>` : ''}
    ${landRowOf(id)}
    ${said.length ? `<section class="pan list">${said.map(v => `<div class="row adv"><span class="tile">${ic(by(v.who).icon)}</span><span class="t"><small>${by(v.who).name}</small><b class="fb">${v.title}</b><small>${v.text}</small></span></div>`).join('')}</section>` : ''}
    ${runs ? `<h3>Decided by ${esc(mk.boss.name)}</h3><section class="pan list">${fig('Price there', Mk.money(id, mk.price), `${kr(Mk.inKr(s, mk))} today`)}${fig('Ads there', kr(mk.ads), 'A month')}${fig('Shops', mk.agent ? 'Through an agent' : 'None', mk.agent ? `Keeps ${p1(x.agent)} of what they buy` : '')}</section><details class="pan list fd own1"><summary class="row"><span class="t">Change it yourself<small>Then they leave it alone for three months</small></span>${ic('go', 'go')}</summary><div>` : '<h3>Decisions</h3>'}<section class="pan ads"><div class="adr"><div class="ch"><span class="t">Price<small id="fa-pn"></small></span><b id="fa-pv"></b></div>${range2('price', lo, hi, step, mk.price, Mk.money(id, lo), Mk.money(id, hi))}</div>
      <div class="adr"><div class="ch"><span class="t">Ad spend<small id="fa-an"></small></span><b id="fa-av"></b></div>${range2('ads', 0, Mk.mostAds(id), 5000, mk.ads, '0', kr(Mk.mostAds(id)))}</div></section>
    <section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${mk.agent}" data-a="agent" data-id="${id}">${ck()}<span class="t">Sell to shops through an agent<small>The agent finds shops and keeps ${p1(x.agent)} of what they buy. Shops pay ${Math.round(C.wholesaleShare * 100)}% of the price</small></span></button></section>${runs ? '</div></details>' : ''}
    ${h ? `<h3>${q.length > 1 ? `The last ${q.length} months` : E.monthName(h.m)}</h3><section class="pan list">${line('Sales', kr(sum('rev')), `${fmt(sum('sold'))} pairs${sum('shops') ? `, ${fmt(sum('shops'))} of them to shops` : ''}`)}${line('Goods', kr(-sum('goods')))}${line('Freight and customs', kr(-sum('sent') - sum('duty')))}${line('Pairs sent back', kr(-sum('back')))}${sum('agent') ? line('The agent', kr(-sum('agent'))) : ''}${line('Ads', kr(-sum('adCost')))}${line('Office', kr(-sum('office') + q.reduce((a, y) => a + (y.boss || 0), 0)))}${q.some(y => y.boss) ? line('Country manager', kr(-q.reduce((a, y) => a + (y.boss || 0), 0))) : ''}${line('Left for the company', kr(sum('left')), 'Before shared costs, interest and tax', 'sum')}</section>
    <h3>Where you stand</h3><section class="pan list">${line('People who know the brand', `${h.aware} of 100`)}${line('Reputation', h.brand, 'Out of 100')}${line('Customer satisfaction', h.sat, 'Out of 100')}${mk.agent || h.stores ? line('Shops', Math.round(h.stores)) : ''}${line('Orders missed', fmt(h.missed), h.missed ? 'There were not enough pairs for all countries' : `In ${E.monthName(h.m)}`)}${h.market ? `<button class="row" data-a="farmarket" data-id="${id}"><span class="t">Competitors<small>${mk.rivals.list.filter(v => !v.closed).length} others sell shoes there</small></span>${abroad(id, () => Rs.market(s)) ? `<span class="v">Your share ${abroad(id, () => shareIn(h.rev / Math.max(1, h.market.all) * 100))}</span>` : ''}${ic('go', 'go')}</button>` : ''}${line('Since the start', kr(mk.total), 'What it has given, minus what it cost to open', mk.total < 0 ? '' : '')}</section>` : ''}
    ${cares(id)}${terms}${shut2}<button class="pri" data-a="shut">Done</button>`);
  sheet.far = id; paintFar();
  if (h) { const show = i => { const y = l[i]; slot('fa-t', `Left after its own costs, ${E.monthName(y.m)}`); slot('fa-n', kr(y.left)); $('fa-n').classList.toggle('neg', y.left < 0); }, c = l.slice(-12); show(l.length - 1); if (l.length > 1) chart($('fa-c'), { type: 'bar', data: c.map(y => ({ x: mlabel(y.m), y: y.left })), label: `Left in ${x.in}`, axis: v => short(v), onPick: i => show(i === null ? l.length - 1 : l.length - c.length + i) }); }
}
function paintFar() {
  const id = sheet?.far, mk = id && Mk.get(s, id); if (!mk || !$('fa-pv')) return;
  slot('fa-pv', Mk.money(id, mk.price)); slot('fa-pn', `${kr(Mk.inKr(s, mk))} today. ${last()?.abroad ? usualText(Mk.view(s, mk)).replace(/^C/, 'C') : ''}`); slot('fa-av', kr(mk.ads)); slot('fa-an', `${Math.round(mk.aware)} of 100 know the brand. Shared out by a local agency`);
  dlg.querySelectorAll('input[data-far]').forEach(r => { r.style.setProperty('--p', (r.value - r.min) / Math.max(1, r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', $(r.dataset.far === 'price' ? 'fa-pv' : 'fa-av').textContent); });
}
const inM = n => (Math.abs(n) >= 1e6 ? short2(n) + NB + 'kr' : kr(n)), pcsM = n => (Math.abs(n) >= 1e5 ? short(n) : fmt(n));
const marketRows = months => { const l = Mk.byMarket(months); if (l.length < 2) return ''; const ebt = months.reduce((a, h) => a + h.pl.pretax, 0), left = l.reduce((a, x) => a + x.left, 0);
  return `<h3>By country</h3><div class="cols bcols"><span></span><span>Sales</span><span>Left</span></div><section class="pan list">${l.map(x => { const b = `<span class="t">${x.name}<small>${fmt(x.sold)} pairs</small></span><span class="a">${inM(x.rev)}</span><span class="bd ${x.left < 0 ? 'neg' : ''}">${inM(x.left)}</span>`; return x.id === 'se' || !Mk.get(s, x.id) ? `<div class="row">${b}</div>` : `<button class="row" data-a="country" data-id="${x.id}">${b}</button>`; }).join('')}<div class="row"><span class="t">Shared costs<small>Premises, managers, office and interest</small></span><span class="a"></span><span class="bd">${inM(ebt - left)}</span></div><div class="row sum"><span class="t">EBT</span><span class="a">${inM(l.reduce((a, x) => a + x.rev, 0))}</span><span class="bd">${inM(ebt)}</span></div></section>${say('Left is what remains after goods, delivery, ads, shops and the costs of the country itself.')}`; };
const RANK = { share: ['Share', x => x.share, 'pct'], price: ['Price', x => x.price, 'kr'], brand: ['Reputation', x => x.brand, 'n'], margin: ['Margin', x => x.margin, 'pct'] };
/* The competitors as you know them: ranges for what is uncertain, nothing for what isn't known. */
const asKnown = k => M.table(s).map(x => { if (x.closed || k === 'price' || x.you && k !== 'share') return x; if (x.you) return { ...x, range: x.share && Rs.about(s, 'market', x.share, 0.12, 0.2, 100) }; const e = Rs.est(s, x.v, k === 'share' ? 'rev' : k), p = k === 'share' ? 100 / (last()?.market?.all || 1) : 1; return { ...x, [k]: e ? e.mid * p : null, range: e && { lo: e.lo * p, hi: e.hi * p } }; });
const marketView = () => landSeg() + abroad(landNow(), () => marketOf());
function marketOf() {
  const known = Rs.market(s), any = rivalsOn().some(v => Rs.level(s, v.id) > 1), played = !!last()?.market, k = !any ? 'price' : played ? ui.rank : ['share', 'margin'].includes(ui.rank) ? 'price' : ui.rank, [, of, f] = RANK[k], h = M.shares(s), m = last()?.market;
  const list = asKnown(k).sort((a, b) => a.closed - b.closed || (of(b) ?? -999) - (of(a) ?? -999)), top = Math.max(1, ...list.map(x => of(x) || 0)), before = h[Math.max(0, h.length - 4)], diff = h.length > 1 ? h[h.length - 1].y - before.y : 0;
  const moves = Rs.movesIn(s, s.month - 1), pr = m?.factor;
  return `${played && !known ? '' : played ? `<section class="pan hero"><p class="mut sm">Your share of sales</p><p class="big" style="margin-top:2px">${shareIn(shareNow())}</p>
      <p class="mut sm" id="ms-t">About ${nth(m.rank)} of ${rivalsOn().length + 1}${h.length > 1 ? `, ${Math.abs(diff) < Math.max(0.2, shareNow() * 0.05) ? 'much the same' : diff > 0 ? 'up' : 'down'} since ${E.monthName(before.m)}` : ''}</p><div class="chart" id="ms-c"></div></section>`
    : `<section class="pan"><h2>You are not alone</h2><p class="mut" style="margin-top:4px">These companies sell to the same customers. Your share of the market is shown here after ${E.monthName(s.month)}.</p></section>`}
    ${pr && (any || m.you !== undefined) ? `<section class="pan list icons">${m.you === undefined ? row({ a: 'pressure', icon: 'gauge', t: `Effect on your orders in ${E.monthName(s.month - 1)}`, sub: effect(pr), v: guess('toll', (pr - 1) * 100, 0.2, 1, Math.round, '%') }) : row({ a: 'where', icon: 'people', t: 'Where customers go', sub: whereText() })}${s.abroad ? '' : row({ a: 'watch', icon: 'copy', t: 'Competitors and your profit', sub: E.has(s, 'marketing') ? 'What their moves cost, and what to do' : 'Work out what their moves cost you' })}</section>` : ''}
    ${s.abroad ? `<section class="pan list icons">${row({ a: 'country', id: s.abroad, icon: 'globe', t: 'Price, ads and result', sub: `Your decisions in ${Mk.info(s.abroad).in}` })}</section>` : ''}
    ${played ? `<section class="pan list icons">${s.abroad ? '' : row({ a: 'detail', id: 'supply', icon: 'bars', t: 'Supply and demand', sub: marketState() })}${row({ a: 'economy', icon: 'gauge', t: 'The economy', sub: moodText(), v: s.eco.hist.at(-1).mood })}</section>` : ''}
    ${s.abroad || !known ? '' : matrix()}
    <h3>Competitors</h3>${!any ? '' : seg('rank', Object.entries(RANK).filter(([id]) => played || !['share', 'margin'].includes(id)).map(([id, x]) => [id, x[0]]), k, 'Compare by')}
    <section class="pan list comp">${list.map(x => { const v = of(x), body = `<span class="t"><b>${x.you ? esc(x.name) : x.name}</b>${x.closed ? `<small>${x.bought ? 'Bought by you' : 'Closed'}</small>` : `<span class="meter"><i style="width:${Math.max(0, v || 0) / top * 100}%"></i></span>`}</span><span class="a ${v < 0 ? 'neg' : ''}">${x.closed || v === null ? '\u2013' : x.range ? rng(x.range, n => n.toFixed(k === 'share' && n < 10 ? 1 : 0), k === 'brand' ? '' : '%') : num(`c-${k}-${x.id}`, v, f)}</span>`; return x.you ? `<div class="row me">${body}<span class="gap"></span></div>` : `<button class="row" data-a="rival" data-id="${x.id}">${body}${ic('go', 'go')}</button>`; }).join('')}</section>
    ${k === 'margin' ? '<p class="mut sm" style="padding-inline:16px">Margin before tax over the last 12 months.</p>' : k === 'price' ? '<p class="mut sm" style="padding-inline:16px">The price in the shops now. Tap a company to read its yearly report.</p>' : ''}${list.some(x => !x.you && !x.closed && of(x) === null) ? '<p class="mut sm" style="padding-inline:16px">A dash means that you don\u2019t know.</p>' : ''}
    <section class="pan list icons">${row({ ...LINK.rivalwatch(), sub: 'Find out what they sell, cost and plan' })}</section>
    ${played && any ? `<h3>What they did in ${E.monthName(s.month - 1)}</h3><section class="pan list icons">${moves.length ? moves.map(x => row({ a: 'rival', id: x.id, icon: x.icon, t: x.text, sub: x.name })).join('') : '<div class="row"><span class="t mut">Nothing that you know of</span></div>'}</section>` : ''}`;
}
const BCG = {
  star: { name: 'Star', icon: 'star', say: 'Largest in a growing market. It earns well, but growth takes most of the cash.', do: 'Keep investing so you are still the largest when the market slows down. Then it can become a cash cow.' },
  question: { name: 'Question mark', icon: 'gauge', say: 'Small in a growing market. It needs cash, and nobody knows yet if it pays off.', do: 'Choose: invest to become the largest, or find a small, profitable corner such as premium. In between is expensive.' },
  cow: { name: 'Cash cow', icon: 'coins', say: 'Largest in a market that has stopped growing. It should bring in more cash than it needs.', do: 'Protect the share and margin, avoid new production lines, and use the cash for dividends, loans or the next model.' },
  dog: { name: 'Dog', icon: 'box', say: 'Small in a market that has stopped growing. Growth has to be taken from someone else.', do: 'Cut costs and earn on a narrow group of customers, or take share from a weak competitor.' },
};
const cells = now => `<div class="bcg" role="img" aria-label="Your position: ${BCG[now].name}"><span class="y">Market grows</span>${['star', 'question', 'cow', 'dog'].map(k => `<div class="${k === now ? 'on' : ''}"><b>${BCG[k].name}</b>${k === now ? '<small>You are here</small>' : ''}</div>`).join('')}<span class="y low">Slow market</span><span class="x">Largest</span><span class="x">Smaller</span></div>`;
const matrix = () => { const p = M.position(s); return p ? `<h3>Position in the market</h3><button class="pan posi" data-a="position">${cells(p.id)}<p class="mut sm">${BCG[p.id].say}</p></button>` : ''; };
function positionSheet() {
  const p = M.position(s), x = BCG[p.id], line = (t, sub, v) => `<div class="row"><span class="t">${t}<small>${sub}</small></span><span class="a">${v}</span></div>`;
  open(`${title(x.name)}<section class="pan">${cells(p.id)}</section><section class="pan"><p>${x.say}</p><p class="mut" style="margin-top:8px">${x.do}</p></section>
    <h3>Measured over ${p.months < 6 ? `${p.months} ${p.months > 1 ? 'months' : 'month'}` : 'the last 6 months'}</h3><section class="pan list">${line('Relative market share', `Your sales against ${p.rival}, the largest competitor`, guess('lead', p.lead, 0.12, 0.05, v => v.toFixed(p.lead < 0.5 ? 2 : 1), '\u00d7'))}${line('Market growth', p.growth === null ? 'Needs the same months a year earlier. Until then it counts as growing' : `Against the same months last year. ${M.GROWING}% or more counts as growing`, p.growth === null ? '\u2013' : guess('growth', p.growth, 0.2, 2, Math.round, '%'))}${line('Cash from operations', `${pctf(p.cashShare)} of sales, before investments and loans`, kr(Math.round(p.cash / 1000) * 1000))}</section>
    ${p.id === 'cow' && p.cash <= 0 ? say('A cash cow should bring in cash, but yours does not right now. Look at stock, unpaid invoices and costs.') : ''}
    <h3>The four positions</h3><section class="pan list">${Object.values(BCG).map(b => `<div class="row"><span class="t">${b.name}<small>${b.say}</small></span></div>`).join('')}</section>${say('This is the growth-share matrix from Boston Consulting Group, usually called the BCG matrix. Companies often use it for their products.')}`);
}
const drawShare = () => abroad(landNow(), () => drawShares());
const drawShares = () => { const el = $('ms-c'), h = M.shares(s); if (!el || h.length < 2) return; const text = $('ms-t').textContent; chart(el, { type: 'line', data: h.map(x => ({ x: mlabel(x.m), y: x.y })), label: 'Your share of sales', axis: v => Math.round(v) + '%', onPick: i => { slot('ms-t', i === null ? text : `${shareIn(h[i].y)} in ${E.monthName(h[i].m)}, about ${nth(h[i].rank)} in sales`); } }); };
/* Business theory about the player's own company. The words and figures are in theory.js, and this turns its blocks into rows, boxes and charts. */
const GO = {
  risk: ['shield', 'Risk'], pressure: ['gauge', 'What the competitors do to your orders'], watch: ['copy', 'Competitors and your profit'], position: ['star', 'Position in the market'], markets: ['globe', 'Other countries'], figures: ['bars', 'Key figures'], numbers: ['bars', 'Your numbers'],
  even: ['tag', 'Break-even and price'], economy: ['gauge', 'The economy'], dupont: ['coins', 'DuPont formula, step by step'], supply: ['bars', 'Supply and demand', 'detail'], pricing: ['gauge', 'Costs and price', 'detail'], cash: ['coins', 'Cash', 'detail'], tips: ['horn', 'Your channels compared', 'detail', 'adtips'], ltv: ['people', 'Your customers', 'detail', 'customers'],
};
const theoryView = () => `<p class="mut thint">${T.THEORIES.length} ideas from business school, written about ${esc(s.name)} as it is now.</p>${T.GROUPS.map(([id, t]) => `<h3>${t}</h3><section class="pan list ths">${T.THEORIES.filter(x => x.of === id).map(x => `<details class="fd th" data-th="${x.id}"${ui.theory.has(x.id) ? ' open' : ''}><summary class="row"><span class="t">${esc(x.name)}<small>${esc(x.ask)}</small></span>${ic('go', 'go')}</summary><div class="thb"></div></details>`).join('')}</section>`).join('')}`;
const openTheories = () => document.querySelectorAll('.th[open]').forEach(paintTheory);
const dots = d => { // who stands where: one dot for each company, with its name beside it
  const W = 320, H = 230, xs = d.list.map(p => p.x), ys = d.list.map(p => p.y), x0 = Math.min(...xs) - 8, x1 = Math.max(...xs) + 8, pad = Math.max(60, (Math.max(...ys) - Math.min(...ys)) * 0.15), y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad, X = v => 14 + (v - x0) / (x1 - x0) * (W - 28), Y = v => 14 + (1 - (v - y0) / (y1 - y0)) * (H - 44);
  const l = d.list.map(p => ({ ...p, px: X(p.x), py: Y(p.y) })).sort((a, b) => a.py - b.py); const put = []; // each name takes the first free place beside its dot, inside the map
  const free = b => b.x >= 0 && b.x + b.w <= W && b.y > 0 && b.y + 14 < H - 24 && !put.some(q => b.x < q.x + q.w && q.x < b.x + b.w && Math.abs(b.y - q.y) < 14) && !l.some(q => q.px + 6 > b.x && q.px - 6 < b.x + b.w && q.py + 5 > b.y && q.py - 5 < b.y + 14);
  for (const p of [...l].sort((a, b) => !!b.you - !!a.you)) { const w = p.name.length * 7.6, sides = p.px > W * 0.6 ? [true, false] : [false, true], all = [0, 15, -15, 30, -30].flatMap(dy => sides.map(end => ({ end, dy, x: end ? p.px - 11 - w : p.px + 11, w, y: p.py - 7 + dy }))), b = all.find(free) || all.find(q => q.x >= 0 && q.x + w <= W) || all[0]; put.push(b); p.end = b.end; p.ty = p.py + 4 + b.dy; }
  return `<svg class="dots" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d.list.map(p => `${p.name}: ${d.y.toLowerCase()} ${fmt(p.y)}, ${d.x.toLowerCase()} ${p.x}`).join('. '))}"><path d="M8 8V${H - 24}H${W - 8}" fill="none" stroke="var(--line)"/>${l.map(p => `<circle cx="${p.px}" cy="${p.py}" r="${p.you ? 7 : 5}" fill="var(--${p.you ? 'accent' : 'mute'})"/><text x="${p.px + (p.end ? -11 : 11)}" y="${p.ty}" ${p.end ? 'text-anchor="end"' : ''} class="${p.you ? 'you' : ''}">${esc(p.name)}</text>`).join('')}<text x="14" y="16" class="ax">${d.y} \u2191</text><text x="${W - 8}" y="${H - 8}" text-anchor="end" class="ax">${d.x} \u2192</text></svg>`;
};
const FORCE = ['Weak', 'Medium', 'Strong'];
function block(b) {
  if (typeof b === 'string') return `<p>${esc(b)}</p>`;
  if (b.h) return `<h4>${esc(b.h)}</h4>`;
  if (b.rows) return `<div class="thr">${b.rows.map(([t, v, sub, c]) => `<div class="row ${c || ''}"><span class="t">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${v ? `<span class="a">${esc(v)}</span>` : ''}</div>`).join('')}</div>`;
  if (b.four) return `<div class="four">${b.four.cells.map(([t, l]) => `<div><b>${esc(t)}</b><ul>${l.filter(Boolean).map(y => `<li>${esc(y)}</li>`).join('') || '<li>Nothing yet</li>'}</ul></div>`).join('')}</div>`;
  if (b.force) return `<div class="thr">${b.force.map(([t, n, why]) => `<div class="row"><span class="t">${esc(t)}<small>${esc(why)}</small></span><span class="pow l${n}"><i></i><i></i><i></i><small>${FORCE[n]}</small></span></div>`).join('')}</div>`;
  if (b.bars) { const top = Math.max(...b.bars.map(y => Math.abs(y[1]))); return `<div class="thbars">${b.bars.map(([t, v, text], i) => `<div class="${i === b.bars.length - 1 ? 'end' : ''}${v < 0 ? ' neg' : ''}"><span>${esc(t)}</span><b>${esc(text)}</b><i style="width:${Math.max(1, Math.abs(v) / top * 100)}%"></i></div>`).join('')}</div>`; }
  if (b.table) return `<div class="inv avg"><table><thead><tr>${b.table.head.map(y => `<th scope="col">${esc(y)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(l => `<tr>${l.map((y, i) => i ? `<td>${esc(y)}</td>` : `<th scope="row">${esc(y)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (b.dots) return dots(b.dots);
  if (b.lines) return '<p class="mut sm" data-read></p><div class="chart" data-lines></div>';
  return '';
}
function paintTheory(el) {
  const t = T.find(el.dataset.th), box = el.querySelector('.thb'), l = T.here(s, t.id), to = [...(t.links || []).filter(exists).map(k => LINK[k]()), ...(t.go || []).filter(k => GO[k]).map(k => { const [icon, name, a, id] = GO[k]; return { a: a || k, id: a ? id || k : '', icon, t: name }; })].filter(Boolean);
  box.innerHTML = `${t.idea.map(p => `<p>${esc(p)}</p>`).join('')}<h4 class="now">${esc(s.name)} now</h4>${l.map(block).join('')}<h4>How to use it</h4><p>${esc(t.use)}</p><h4>Where it falls short</h4><p>${esc(t.but)}</p>${to.length ? `<div class="list icons thl">${to.map(x => row(x)).join('')}</div>` : ''}`;
  const c = l.find(b => b.lines)?.lines, c1 = box.querySelector('[data-lines]'); if (!c || !c1) return;
  const at = c.list[0][1](Math.max(c.at, c.from)), text = box.querySelector('[data-read]');
  curves(c1, { from: c.from, to: c.to, at: c.at, top: at * 2, label: c.read(Math.round(c.at)), list: c.list.map(([name, of, col, dash]) => ({ name, of, c: col, dash })), onPick: v => { text.textContent = c.read(Math.round(v ?? c.at)); } });
}
/* What the competitors' moves do to your profit. The marketing manager's view when there is one, and the sums to do yourself either way. */
const manual = () => { const u = W.left(s), l = s.history.slice(-3); return u === null || !l.length ? null : { unit: u, sold: l.reduce((a, h) => a + h.sold, 0) / l.length, want: l.reduce((a, h) => a + h.want, 0) / l.length, profit: l.reduce((a, h) => a + h.pl.pretax, 0) / l.length, months: l.length }; };
const hundred = n => fmt(Math.abs(n) >= 100 ? Math.round(n / 10) * 10 : Math.round(n)), thousand = n => kr(Math.round(n / 1000) * 1000);
function watchSheet() {
  const x = E.has(s, 'marketing') ? W.view(s) : null, m = manual(), t = E.role(s, 'marketing')?.name || 'Marketing manager';
  if (!m) return open(`${title('Competitors and your profit')}${say('This needs a closed month with sales.')}<button class="pri" data-a="shut">Done</button>`);
  const p = l => l.effect < 0 ? 'neg' : '', c = Rs.copies(s), rows = x ? x.rows : [];
  open(`${title('Competitors and your profit')}
    ${x ? `<section class="pan"><p class="mut sm">Your ${t.toLowerCase()}</p><h2 style="margin-top:2px">${x.big ? `They cost us about ${thousand(x.money)} a month` : x.money < -Math.max(8000, x.rev * 0.03) ? 'They are weaker than usual' : 'Nothing out of the ordinary'}</h2><p style="margin-top:6px">${x.big && x.rise > x.money * 0.25 ? 'That is more than it was three months ago. ' : x.big && x.rise < -x.money * 0.25 ? 'That is less than it was three months ago. ' : ''}${x.advice}</p></section>
      <h3>A month, over the last ${x.months > 1 ? `${x.months} months` : 'month'}</h3><section class="pan list comp wt">${rows.map(r => { const v = s.rivals.list.find(y => y.id === r.id), w = W.cause(s, v); if (r.dark) return `<button class="row" data-a="rival" data-id="${r.id}"><span class="t"><b>${r.name}</b><small>We don\u2019t know what they take</small></span><span class="a">\u2013</span>${ic('go', 'go')}</button>`; return `<button class="row" data-a="rival" data-id="${r.id}"><span class="t"><b>${r.name}</b><small>${v.closed ? 'Closed' : v.copy ? `Sells a copy of your shoe for ${kr(v.copy.price)}` : w ? `${w.text}, ${E.monthName(w.m)}` : 'Nothing new'}</small></span><span class="a ${r.money > 500 ? 'neg' : ''}">${r.money > 0 ? '\u2212' : '+'}${kr(Math.abs(Math.round(r.money / 1000) * 1000))}<small>${Math.round(Math.abs(r.orders))} ${r.orders > 0 ? 'orders lost' : 'orders more'}</small></span>${ic('go', 'go')}</button>`; }).join('')}</section>
      ${say('Compared with an ordinary market. The manager multiplies the orders by what a pair leaves after goods and delivery, and leaves out those you couldn\u2019t have delivered. It is a judgement, and other things move too.')}
      ${x.dark ? linkRows([LINK.rivalwatch()]) : ''}
      ${x.best ? links([x.best.id === 'model' ? 'model' : 'service']) : ''}` : `<section class="pan"><h2>Work it out yourself</h2><p class="mut" style="margin-top:4px">A marketing manager follows this for you. Until then, you have your own books, their prices and their yearly reports.</p></section>
      ${c.length ? `<h3>They sell a shoe like yours</h3><section class="pan list">${c.map(v => fig(M.about(v).name, kr(v.copy.price), `Since ${whenOf(v.copy.m)}. Yours costs ${kr(s.plan.price)}`)).join('')}</section>` : ''}`}
    <h3>1. What a pair leaves</h3><section class="pan list">${fig('Contribution per pair', kr(Math.round(m.unit)), `Sales less goods, production and delivery, per pair sold in the last ${m.months > 1 ? `${m.months} months` : 'month'}`)}</section>
    <h3>2. What lost orders cost</h3><section class="pan"><div class="top"><span class="t">Orders you lose a month</span><b id="wt-n"></b></div><input type="range" data-wt="lose" id="wt-lose" aria-label="Orders you lose a month" min="0" max="${Math.max(50, Math.ceil(m.want * 0.6 / 10) * 10)}" step="${m.want > 400 ? 10 : 1}" value="0"><p id="wt-lost" aria-live="polite" style="margin-top:10px"></p></section>
    ${linkRows([{ a: 'pressure', icon: 'gauge', t: 'How many do they take?', v: '' }])}
    <h3>3. What a lower price demands</h3><section class="pan"><div class="top"><span class="t">Lower your price by</span><b id="wt-c"></b></div><input type="range" data-wt="cut" id="wt-cut" aria-label="Lower your price by, percent" min="0" max="40" step="1" value="0"><p id="wt-need" aria-live="polite" style="margin-top:10px"></p></section>
    <h3>4. What a new model has to give</h3><section class="pan list">${fig('A new model costs', kr(E.modelCost(s)), 'Copies look old next to a new model')}${fig('Pairs it has to add', m.unit > 0 ? fmt(Math.ceil(E.modelCost(s) / m.unit)) : '\u2013', `${kr(E.modelCost(s))} \u00f7 ${kr(Math.round(m.unit))}, before it has paid for itself`)}</section>
    <button class="pri" data-a="shut">Done</button>`);
  sheet.wt = { lose: 0, cut: 0 }; paintWatch();
}
function paintWatch() {
  const q = sheet?.wt, m = manual(); if (!q || !m) return; for (const k of ['lose', 'cut']) { const i = $('wt-' + k); i.style.setProperty('--p', q[k] / i.max * 100 + '%'); }
  const cost = q.lose * m.unit, off = s.plan.price * q.cut / 100, need = W.needed(s.plan.price, m.unit, q.cut / 100);
  slot('wt-n', fmt(q.lose)); slot('wt-c', `${q.cut}%`);
  slot('wt-lost', q.lose ? `${fmt(q.lose)} \u00d7 ${kr(Math.round(m.unit))} is <b>${kr(Math.round(cost))}</b> a month. Your profit before tax was ${kr(Math.round(m.profit))} a month on average.` : '<span class="mut">Lost orders cost what each pair would have left, not the whole price.</span>');
  slot('wt-need', !q.cut ? '<span class="mut">A price cut is paid on every pair, also those you would have sold anyway.</span>' : need === null ? `At ${kr(Math.round(s.plan.price - off))} a pair leaves nothing, so no number of pairs makes up for it.` : `At ${kr(Math.round(s.plan.price - off))} a pair leaves ${kr(Math.round(m.unit - off))}. You need <b>${Math.round(need * 100)}% more pairs</b>, ${hundred(m.sold * (1 + need))} instead of ${hundred(m.sold)}, to earn the same as now.`);
}
/* Who those who could have bought from you choose instead, and why. Shares come from the last closed month and are only as sharp as what you know about each company. */
const whereList = () => (last()?.market?.parts || []).map(p => ({ ...p, v: s.rivals.list.find(y => y.id === p.id) })).filter(p => p.v && !p.v.closed && p.to !== undefined).map(p => { const lv = Rs.level(s, p.id), half = lv > 2 ? 0.12 : lv > 1 ? 0.25 : 0; return { ...p, lv, half, mid: half ? p.to * (Rs.off(s, p.v, 'to')) : null }; }).sort((a, b) => (b.mid ?? -1) - (a.mid ?? -1) || M.shelf(a.v) - M.shelf(b.v));
const whereText = () => { const l = whereList(), x = l[0]; return x?.mid ? `Most choose ${M.about(x.v).name}` : 'Who they choose instead of you'; };
/* Each reason in words. n is how much it pulls towards them. What it takes to know it: 1 is what anyone can see. */
const REASON = {
  price: [1, 'Price', (v, me) => { const d = M.shelf(v) - me.price; return d ? `${kr(Math.abs(d))} ${d < 0 ? 'cheaper than yours' : 'dearer than yours'}` : 'The same as yours'; }], shoe: [2, 'The shoe', v => `${M.matter(v).name}, and yours is ${E.quality(s).name.toLowerCase()}`], known: [2, 'How known they are', (v, me, n) => (n > 0 ? 'More people have heard of them' : 'Fewer people have heard of them')],
  shops: [2, 'Shops', (v, me, n) => (n > 0 ? 'Easier to find in a shop' : 'Harder to find in a shop')], new: [2, 'The model', (v, me, n) => (n > 0 ? 'Feels newer than yours' : 'Feels older than yours')], name: [3, 'The name', (v, me, n) => (n > 0 ? 'People think better of it' : 'People think less of it')], service: [3, 'Delivery and service', (v, me, n) => (n > 0 ? 'Their customers are more pleased' : 'Their customers are less pleased')],
};
function whereSheet() {
  const m = last().market, l = whereList(), top = Math.max(1, m.you, ...l.map(x => x.mid || 0)), share = (n, w) => `<span class="meter"><i style="width:${Math.max(0, n || 0) / top * 100}%"></i></span>`, dark = l.some(x => x.mid === null);
  open(`${title('Where customers go')}<p class="mut" style="padding-inline:16px">Of 100 who could have bought from you in ${E.monthName(s.month - 1)}${s.abroad ? ` in ${Mk.info(s.abroad).in}` : ''}</p>
    <section class="pan list comp"><div class="row me"><span class="t"><b>${esc(s.name)}</b>${share(m.you)}</span><span class="a">${guess('to-you', m.you, 0.12, 0.6, m.you < 10 ? dec1 : v => String(Math.round(v)), '', 100)}</span><span class="gap"></span></div>
    ${l.map(x => `<button class="row" data-a="reasons" data-id="${x.id}"><span class="t"><b>${M.about(x.v).name}</b>${x.mid === null ? '' : share(x.mid)}</span><span class="a">${x.mid === null ? '\u2013' : rng(Rs.about(s, 'to' + x.id, x.to, x.half, 1, 100), v => String(Math.max(0, Math.round(v))))}</span>${ic('go', 'go')}</button>`).join('')}
    ${dark ? '' : `<div class="row"><span class="t"><b>Nobody</b><small>They wait, or buy something else</small></span><span class="a">${guess('to-none', m.none, 0.12, 1, v => String(Math.round(v)), '', 100)}</span><span class="gap"></span></div>`}</section>
    ${say(dark ? 'Tap a company to see why somebody would choose it. A dash means that you don\u2019t know how many do. Market research tells you more.' : 'Tap a company to see why they choose it. Some would never have picked you, so not all of them are lost.')}
    <section class="pan list icons">${l.some(x => x.lv > 1) ? row({ a: 'pressure', icon: 'gauge', t: 'Effect on your orders', sub: effect(m.factor) }) : ''}${row({ a: 'learn', id: 'ripe', icon: 'layers', t: 'How a market grows up' })}${row(LINK.research())}</section>`);
}
/* One theory by itself, for links from the pages it explains. */
function learnSheet(id) { open(`${title(T.find(id).name)}<section class="pan ths"><div data-th="${id}"><div class="thb"></div></div></section>`); paintTheory(dlg.querySelector('[data-th]')); }
/* What buyers in a country care about, compared with home. Known after a customer survey there, or half a year of sales with somebody in charge of them. */
const CARES = [['price', 'The price', p => p.price * (p.mix.low / p.mix.high) ** 0.35], ['fine', 'A finer shoe', p => (p.mix.high / p.mix.low) ** 0.5], ['name', 'The name', p => p.name], ['service', 'Delivery and service', p => p.service], ['habit', 'The brand they already have', p => p.habit]];
const caresKnown = id => !!Lab.studied(s, id) || Mk.info(id).rivals.some(v => s.know?.[v.id]?.asked) || Coach.help(s) === 'learn' || (E.has(s, 'sales') || E.has(s, 'marketing')) && Mk.past(s, id).length >= 6;
const cares = id => `<h3>What buyers care about</h3><section class="pan list">${caresKnown(id) ? CARES.map(([, t, f]) => { const n = f(Prefs(id)) / f(C.prefs); return `<div class="row"><span class="t">${t}</span><span class="a">${n > 1.45 ? 'Much more' : n > 1.12 ? 'More' : n < 0.65 ? 'Much less' : n < 0.88 ? 'Less' : 'The same'}</span></div>`; }).join('') : `<div class="row"><span class="t mut">Not known. ${Mk.get(s, id) ? 'A customer survey there tells you' : 'You find out when you are there'}</span></div>`}</section>${caresKnown(id) ? say(`Compared with buyers in ${C.country}.`) : ''}`;
function reasonSheet(id) {
  const v = s.rivals.list.find(x => x.id === id), lv = Rs.level(s, id), was = { ...s, plan: { ...s.plan, price: (s.abroad ? null : last().price) ?? s.plan.price, promo: 'none' } }, me = { price: E.shelfPrice(was) }, q = Rs.quality(s, v), l = M.reasons(was, v).filter(x => Math.abs(x.n) >= 0.04).map(x => ({ ...x, r: REASON[x.id] })), shown = l.filter(x => lv >= x.r[0] || x.id === 'shoe' && q).sort((a, b) => b.n - a.n), part = x => `<div class="row"><span class="t">${x.r[1]}<small>${x.r[2](v, me, x.n)}</small></span><span class="a">${Math.abs(x.n) > 0.5 ? 'Much' : Math.abs(x.n) > 0.18 ? 'Some' : 'A little'}</span></div>`, f = shown.filter(x => x.n > 0), a = shown.filter(x => x.n < 0).reverse(), more = lv < 3;
  open(`${title(`You or ${M.about(v).name}`)}${f.length ? `<h3>Speaks for them</h3><section class="pan list">${f.map(part).join('')}</section>` : ''}${a.length ? `<h3>Speaks for you</h3><section class="pan list">${a.map(part).join('')}</section>` : ''}
    ${say(`How much each thing weighs for those who could buy from you${s.abroad ? ` in ${Mk.info(s.abroad).in}` : ''}.${more ? ' There are more reasons that you can\u2019t see yet.' : ''} Many also buy where they bought last time.`)}<section class="pan list icons">${row({ a: 'rival', id, icon: 'store', t: `More about ${M.about(v).name}` })}${more ? row(LINK.research()) : ''}</section>`);
}
function pressureSheet() {
  const p = last().market;
  open(`${title(`Effect on your orders in ${E.monthName(last().m)}`)}<section class="pan list comp">${p.parts.map(x => { const v = s.rivals.list.find(y => y.id === x.id), dark = !v.closed && Rs.level(s, x.id) < 2, n = Math.round(x.effect * (v.closed ? 1 : Rs.off(s, v, 'toll')) * 10) / 10; return dark ? `<div class="row"><span class="t"><b>${M.about(x).name}</b><small>Not known</small></span><span class="a">\u2013</span></div>` : `<div class="row"><span class="t"><b>${M.about(x).name}</b>${v.closed ? `<small>${v.bought === undefined ? 'Closed, so its customers buy elsewhere' : 'Bought by you, and those who didn\u2019t stay buy elsewhere'}</small>` : `<small>${n < -0.4 ? 'Stronger than usual' : n > 0.4 ? 'Weaker than usual' : 'About as usual'}${v.sale ? ', has a sale' : ''}${v.copy ? `. Sells a copy of your shoe for ${kr(v.copy.price)}` : ''}</small>`}</span><span class="a">${Math.abs(n) < 0.4 ? 'Hardly any' : guess('toll' + x.id, n, 0.25, 0.5, dec1, '%')}</span></div>`; }).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${guess('toll', (p.factor - 1) * 100, 0.2, 1, Math.round, '%')}</span></div></section>
    ${say('Compared with a normal market. A competitor pulls more customers when its reputation, marketing or number of shops grows, when it cuts the price or when it has a new model. Those with the same kind of shoe as you matter most, and those who copy yours take orders straight from you. It works both ways: when you do well, they sell less. The total comes from your own orders and the size of the market, and what each one took is an estimate.')}${p.parts.some(x => Rs.level(s, x.id) < 2) ? linkRows([LINK.rivalwatch()]) : ''}`);
}
const signed1 = v => (v >= 0.05 ? '+' : '') + (Math.abs(v) < 0.05 ? '0.0%' : pctf(v));
function rivalSheet(id) {
  const v = s.rivals.list.find(x => x.id === id), x = M.about(v), l = last(), me = M.table(s).find(y => y.you), part = l?.market?.parts?.find(y => y.id === id), lv = Rs.level(s, id), e = part && lv > 1 ? part.effect * Rs.off(s, v, 'toll') : undefined, g = k => Rs.est(s, v, k), did = Rs.moves(s, v), plans = Rs.warnings(s, v), w = Rs.why(s, v), torn = s.know?.[id]?.torn;
  const line = (t, a, b) => `<div class="row"><span class="t">${t}</span><span class="a">${a}</span><span class="bd">${b}</span></div>`, when = k => { const y = g(k); return y?.m === undefined ? '' : `<small>From ${E.monthName(y.m)}</small>`; }, money = (k, f = short) => g(k) ? `${rng(g(k), f)}${NB}kr` : '\u2013', live = l?.market && v.hist.length;
  const q = Rs.quality(s, v), books = An.theirs(v), few = n => guess('toll' + id, n, 0.25, 0.5, v => String(Math.max(0, Math.round(v * 2) / 2)), '%');
  open(`${title(x.name)}${lv > 1 ? `<section class="pan"><p class="idea">${x.idea}</p><p class="mut" style="margin-top:4px">${x.plan}</p></section>` : ''}
    ${v.bought !== undefined ? `<section class="pan list icons">${row({ a: 'deal', id, icon: 'store', t: 'Bought by you', sub: `${E.monthName(v.bought)} ${E.calendar(v.bought)}` })}</section>` : v.closed ? '<section class="pan"><h2>Closed</h2><p class="mut" style="margin-top:4px">It no longer sells shoes. Someone may buy the name and start again.</p></section>' : `<h3>What you know</h3><section class="pan list"><div class="row"><span class="t">${knows(id).name}<small>${knows(id).note}</small></span>${pips(id)}</div></section><div class="cols bcols"><span></span><span>Them</span><span>You</span></div><section class="pan list">
      ${line('Price online', kr(M.shelf(v)), kr(E.shelfPrice(s)))}${lv > 1 || q ? line('Material', q ? M.matter(v).name : '\u2013', E.quality(s).name) : ''}${lv > 1 ? line('Shops', guess('shops' + id, v.shops, lv > 2 ? 0.08 : 0.2, 2), Math.round(s.retailers)) : ''}
      ${lv < 2 && !(s.know?.[id]?.told || s.know?.[id]?.asked || torn) ? '' : `${live ? `${line('Pairs sold' + when('sold'), rng(g('sold')), fmt(l.sold))}${line('Sales' + when('rev'), money('rev'), short(l.pl.revenue) + NB + 'kr')}` : ''}${line('Ad spend', money('ads'), short(Ads.total(s.plan.ads)) + NB + 'kr')}
      ${line('Reputation' + when('brand'), rng(g('brand'), Math.round), Math.round(s.brand))}${line('Customer satisfaction' + when('sat'), rng(g('sat'), Math.round), Math.round(s.sat))}${line('Cost per pair' + when('unit'), money('unit', fmt), kr(E.materialCost(mine || s)))}
      ${live ? line('Margin, 12 months', rng(g('margin'), Math.round, '%'), pctf(me.margin)) : ''}${line('Solidity', rng(g('solidity'), Math.round, '%'), pctf(E.solidity(s.b)))}`}</section>
    <h3>Yearly reports</h3>${books.length ? `<section class="pan list icons">${books.slice(0, 3).map(k => row({ a: 'annual', id: `${id}.${k.y}`, icon: 'doc', t: k.y ? `${E.fy(k.y)}` : 'The year before you started', sub: 'Income statement and balance sheet' })).join('')}</section>` : say('None yet. The first one comes when the year is over.')}
    ${plans.length ? `<h3>What they seem to be planning</h3><section class="pan list icons">${plans.map(y => row({ icon: y.icon, t: y.text })).join('')}</section><p class="mut sm wnote">Heard from suppliers and shops. Some of it never happens.</p>` : ''}
    ${v.copy && lv > 1 ? `<h3>Copies you</h3><section class="pan list">${fig('Its copy of your shoe', kr(v.copy.price), `Since ${whenOf(v.copy.m)}. Yours costs ${kr(s.plan.price)}`)}</section>` : ''}
    ${w ? `<h3>Why customers choose them</h3><section class="pan list">${row({ t: 'For', sub: w.good.join(', ') || 'Nothing special' })}${row({ t: 'Against', sub: w.bad.join('. ') || 'Nothing special' })}</section>` : ''}
    ${lv > 2 ? `<h3>Good to know</h3><section class="pan"><p>${x.habit}</p></section>` : ''}
    ${l?.market && e !== undefined ? `<h3>What it does to your orders</h3><section class="pan"><p>${Math.abs(e) < 0.5 ? `It seems to have had its usual effect in ${E.monthName(l.m)}.` : e < 0 ? `In ${E.monthName(l.m)} it seems to have taken ${few(-e)} more of your orders than usual.` : `In ${E.monthName(l.m)} it seems to have been weaker than usual, which gave you ${few(e)} more orders.`}</p></section>` : ''}
    <h3>Find out more</h3><section class="pan list" style="--in:54px">${studyRow('tear', id, C.research.tear.name, torn ? `Last done in ${E.monthName(torn.m)}. ${C.research.tear.note}` : C.research.tear.note, Rs.COSTS.tear(s, v))}</section>${linkRows([LINK.rivalwatch()])}`}
    ${did.length ? `<h3>What they have done</h3><section class="pan list icons">${did.slice(0, 6).map(y => row({ icon: y.icon, t: y.text, sub: `${E.monthName(y.m)} ${E.calendar(y.m)}` })).join('')}</section>` : ''}
    ${v.closed ? '' : s.abroad ? `<h3>Your answer</h3>${linkRows([{ a: 'country', id: s.abroad, icon: 'globe', t: `Price and ads in ${Mk.info(s.abroad).in}`, v: '' }])}` : `<h3>Your answer</h3>${links(['price', 'quality', 'channels', 'delivery'])}<h3>Own a part, or all of it</h3><section class="pan list icons">${row({ a: 'deal', id, icon: 'store', t: ownWord(v) ? ownWord(v).replace(/^\d/, 'You own $&') : 'Shares in the company', sub: 'What the whole of it is priced at', v: kr(Sa.round(Sa.market(v))) })}</section>`}`);
}

/* A competitor's yearly report beside your own for the same year. The figures and nothing more: what they mean is for the reader, except in Learning. */
function annualSheet(ref) {
  const [id, y] = String(ref).split('.'), v = s.rivals.list.find(x => x.id === id), all = An.theirs(v), i = Math.max(0, all.findIndex(x => x.y === +y)), x = all[i], old = all.find(k => k.y === x.y - 1), me = An.yours(s, x.y), name = M.about(v).name, k = ui.annual === 'bs' ? 'bs' : 'pl', [head, groups] = An.PAGES[k], n = z => (z ? fmt(z) : '\u2013');
  const when = `${k === 'bs' ? '31 December' : x.months < 12 ? `The last ${x.months} months of the year` : 'January to December'}, ${x.y ? `${E.fy(x.y)}` : 'the year before you'}`;
  open(`${title(name)}${seg('annual', [['pl', 'Income'], ['bs', 'Balance']], k, 'Report')}
    <section class="rep cmp2 ann"><div class="rh"><p>${name}</p><h2>${head}</h2><div class="rw"><span>${when}</span><button class="round" data-a="annual" data-id="${all[i + 1] ? `${id}.${all[i + 1].y}` : ''}" aria-label="Previous year" ${all[i + 1] ? '' : 'disabled'}>${ic('back')}</button><button class="round" data-a="annual" data-id="${i ? `${id}.${all[i - 1].y}` : ''}" aria-label="Next year" ${i ? '' : 'disabled'}>${ic('go')}</button></div></div>
      <div class="rc"><span>Thousand kr</span><b>Them</b><i>You</i></div>
      ${groups.map(([t, l]) => `<div class="rg"><h3>${t}</h3>${l.map(z => `<button class="rl${An.SUMS.has(z) ? ' sum' : ''}${An.GRAND.has(z) ? ' grand' : ''}" data-a="anline" data-id="${z}"><span>${An.nameOf(z)}</span><b class="${x[z] < 0 && An.SUMS.has(z) ? 'neg' : ''}">${n(Math.round(x[z] / 1000))}</b><i>${me ? n(Math.round(me[z] / 1000)) : '\u2013'}</i></button>`).join('')}</div>`).join('')}
      <p class="rf">Tap a line for an explanation.${me ? '' : ' Your own column is filled in for years you have closed.'}</p></section>
    ${helped() === 'learn' ? `<h3>How to read it</h3><section class="pan list">${An.LEARN.map(([t, d, f]) => { const a = f(x, old), b = me && f(me, An.yours(s, x.y - 1)); return `<div class="row"><span class="t">${t}<small>${d}</small></span><span class="a">${a === null ? '\u2013' : pctf(a)}${b === null || b === undefined ? '' : `<small style="display:block;text-align:right">You ${pctf(b)}</small>`}</span></div>`; }).join('')}</section>` : ''}
    <button class="sec" data-a="rival" data-id="${id}">Back to ${name}</button>`);
  sheet.annual = `${id}.${x.y}`;
}

/* ---------- Companies and shares: a part of a competitor, control over it, or all of it put together with yours ---------- */
const WHYNOT = { home: () => 'It needs a small warehouse. From home there is no place for another company', early: () => 'The owners want to see half a year of your books first', other: () => `You can buy one company a month, and you have chosen ${M.about({ id: s.plan.buy }).name}`, large: v => `The competition authority says no. Together you would have ${Math.round(De.together(s, v).both)}% of the market, and ${C.deals.most}% is the most`, closed: () => 'The company has closed', money: v => `It takes ${kr(De.rest(s, v) + De.joining(v))}, and you have ${kr(s.b.cash + s.plan.loan)}` };
const KIND = { hold: ['a holding', 'Under 20%, a holding. You get your part of the dividends, and the shares are worth what the market gives for them. You have no say.'], assoc: ['an associate', '20 to 50%, an associate. You see more of its books, and your part of its profit is a line in your income statement.'], sub: ['in control', 'Over 50%, control. You decide what it pays out, it stops working against you, and it is added in full to the group\u2019s reports.'] };
const ownWord = v => { const p = De.held(s, v.id); return s.plan.buy === v.id ? 'Yours when the month ends' : s.plan.stake?.id === v.id ? `${s.plan.stake.to > p ? 'Buy' : 'Sell'} ${Math.abs(s.plan.stake.to - p)}% when the month ends` : p ? `${p}%, ${KIND[Sa.kindOf(p)][0]}` : ''; };
const dealRow = v => row({ a: 'deal', id: v.id, icon: 'store', t: M.about(v).name, sub: v.bought !== undefined ? `Bought in ${E.monthName(v.bought)} ${E.calendar(v.bought)}` : v.closed ? 'Closed' : ownWord(v) || mnaWord(v) || (Rs.level(s, v.id) > 1 ? M.about(v).idea : `${kr(M.shelf(v))} in the shops`), v: v.closed ? '' : short(De.held(s, v.id) ? s.shares[v.id].book : Sa.market(v)) + NB + 'kr' });
const mnaWord = v => { const x = Mn.view(s, v); return x ? `${Mn.word(x)}${x.best ? `, worth ${short(x.best.worth)}${NB}kr` : ''}` : ''; };
/* What the M&A manager says about one company: the opinion first, the sums behind it a tap down. */
const gainRows = (g, k = 1) => g.list.map(([n, m, , sub]) => fig(n, kr(Math.round(m * k / 100) * 100), sub)).join('') + (g.list.length > 1 ? `<div class="row sum"><span class="t">A month</span><span class="a">${kr(Math.round(g.sum * k / 1000) * 1000)}</span></div>` : '');
function mnaView(v) {
  const x = Mn.view(s, v); if (!x) return ''; const big = n => `${short(Math.round(n / 10000) * 10000)}${NB}kr`, name = y => y.id === 'join' ? 'All, joined with yours' : `${y.to}%${y.to > 50 ? ', control' : ''}`;
  return `<h3>Your M&amp;A manager</h3><section class="pan"><p>${Mn.say(s, x)}</p></section><section class="pan list">${fold('What it is worth to us', x.list.map(y => fig(name(y), big(Math.max(0, y.worth)), `Costs ${big(y.price)}`)).join(''), 'The most to pay for each part')}${fold('What we can do together', x.gains.list.length ? gainRows(x.gains) : '', x.gains.sum > 0 ? `About ${kr(Math.round(x.gains.sum / 1000) * 1000)} a month, with control` : '')}${fold('Risks', x.risks.map(y => `<div class="row"><span class="t mut">${y}</span></div>`).join(''), `${x.risks.length} to think about`)}</section>`;
}
/* Companies you control can work together with yours. */
function teamView(v) {
  const x = s.shares[v.id], n = Mn.cost(v), on = s.plan.team === v.id, g = Mn.gains(s, v), k = Mn.degree(s, x), lack = !on && s.b.cash + s.plan.loan < n;
  return x.team ? `<h3>Working together</h3><section class="pan list">${fold(`${kr(Math.round(g.sum * k / 1000) * 1000)} a month now`, gainRows(g, k), k < (s.mna ? 1 : C.together.alone) ? 'It grows for half a year' : s.mna ? 'All of it is there' : 'An M&amp;A manager gets more out of it')}</section>` : `<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${on}" data-a="team" data-id="${v.id}" ${lack ? 'disabled' : ''}>${ck()}<span class="t">Work together<small>${kr(n)} once. You buy as one, share office and shops</small></span></button></section>`;
}
function companiesSheet() {
  const l = s.rivals.list.filter(v => v.bought === undefined), mine = l.filter(v => De.held(s, v.id)), rest = l.filter(v => !De.held(s, v.id) && !v.closed), got = Sa.list(s).reduce((a, x) => a + (x.got || 0), 0);
  open(`${title('Companies and shares')}${mine.length ? `<h3>Your shares</h3><section class="pan list icons">${mine.map(dealRow).join('')}</section>${got ? `<section class="pan list">${fig('Dividends so far', kr(got))}</section>` : ''}<h3>Other companies</h3>` : say('Buy a small part and share the profit, or enough to decide. The figure is what the whole company is priced at.')}
    <section class="pan list icons">${rest.map(dealRow).join('')}</section>${s.deals.length ? `<h3>Put together with yours</h3><section class="pan list icons">${s.deals.map(d => dealRow(De.find(s, d.id))).join('')}</section>` : ''}<button class="pri" data-a="shut">Done</button>`);
}
const outside = (v, sure) => (n, key, least = 0) => { const m = n * Rs.off(s, v, key), half = Math.max(Math.abs(m) * (sure ? 0.06 : 0.3), least), step = Math.max(10000, 10 ** Math.floor(Math.log10(Math.max(1, half)))), to = y => Math.round(y / step) * step; return `${rng({ lo: to(m - half), hi: Math.max(to(m + half), to(m - half) + step) }, short)}${NB}kr`; };
const companyFigs = (v, about, sure) => { const t = De.value(v), id = v.id; return `<section class="pan list">${fig('Sales a year', about(t.sales, 'rev'))}${fig('EBITDA a year', about(t.ebitda, 'profit', t.sales * (sure ? 0.01 : 0.05)))}${fig('Cash less loans', about(t.net, 'cash', 200000))}${fig('Shops', Rs.level(s, id) > 1 ? guess('shops' + id, v.shops, sure ? 0.08 : 0.2, 2) : '\u2013')}${fig('Reputation', rng(Rs.est(s, v, 'brand'), Math.round), 'Out of 100')}${fig('Customer satisfaction', rng(Rs.est(s, v, 'sat'), Math.round), 'Out of 100')}</section>`; };
function dealSheet(id) {
  const v = De.find(s, id), x = M.about(v), d = s.deals.find(y => y.id === id);
  if (d) return open(`${title(x.name)}<section class="pan list">${fig('Paid', kr(d.price), `${E.monthName(d.m)} ${E.calendar(d.m)}`)}${fig('Goodwill then', kr(d.goodwill), 'Paid beyond what can be counted')}${fig('Goodwill left', kr(d.left), d.left < d.goodwill ? `${kr(d.goodwill - d.left)} has been written down` : 'Tested in June and December')}${fig('Joining the companies', kr(d.joining || 0))}</section>
    <h3>What came with it</h3><section class="pan list">${fig('Shops', fmt(d.shops))}${d.lines ? fig('Production lines', d.lines) : ''}${d.people ? fig('Production staff', people(d.people)) : ''}${fig('Loans you took over', kr(d.loan))}</section>
    ${d.flaw && d.flaw.at < s.month ? `<h3>What nobody had told</h3><section class="pan list">${fig(`${d.flaw.text[0].toUpperCase()}${d.flaw.text.slice(1)}`, kr(d.flaw.cost), d.flaw.known ? `${d.flaw.by === 'you' ? 'You' : d.flaw.by === 'mna' ? 'Your M&amp;A manager' : 'Your CFO'} had found it and lowered the price` : 'A CFO goes through the books before a purchase')}</section>` : ''}<button class="pri" data-a="shut">Done</button>`);
  if (v.closed) return open(`${title(x.name)}${say('The company has closed.')}<button class="pri" data-a="shut">Done</button>`);
  const merge = ui.owns === 'merge';
  open(`${title(x.name)}${seg('owns', [['part', 'Own a part'], ['merge', 'Join with yours']], merge ? 'merge' : 'part', 'How to buy')}${merge ? mergeView(v) : partView(v)}<button class="pri" data-a="shut">Done</button>`); sheet.deal = id;
  if (!merge) { paintStake(); requestAnimationFrame(paintStake); }
}
/* Owning a part: one slider from nothing to everything, and what the part means. */
function partView(v) {
  const id = v.id, own = De.held(s, id), y = s.shares?.[id], sure = Rs.level(s, id) > 2, about = outside(v, sure), all = De.value(v), kind = Sa.kindOf(own);
  return `<section class="pan hero"><p class="mut sm">${own ? 'You own' : 'The shares price the whole company at'}</p><p class="big" style="margin-top:2px">${own ? own + '%' : kr(Sa.round(Sa.market(v)))}</p><p class="mut sm">${own ? `${kr(-Sa.price(s, v, 0))} if you sell today` : all.worth < 0 ? 'It owes more than it owns, so the shares are cheap. If it closes they are worth nothing.' : all.weak ? 'It earns too little, so it is priced for its customers, shops and name.' : all.worth <= all.own ? 'It earns too little, so it is priced by what it owns.' : `The owners want ${short(De.ask(s, v))}${NB}kr for all of it, from ${E.dec(all.times)} times a year\u2019s EBITDA. A small part is cheaper, because it decides nothing.`}</p></section>
    <section class="pan"><p class="mut sm">Your part after ${E.monthName(s.month)}</p><p class="val" id="sk-v"></p><input type="range" data-stake="${id}" id="sk" aria-label="Your part of ${M.about(v).name}, percent" min="0" max="100" step="1" value="${stakeTo(id)}"><div class="zones" aria-hidden="true"><i style="flex:20" data-z="hold">Holding</i><i style="flex:30" data-z="assoc">Associate</i><i style="flex:50" data-z="sub">Control</i></div><p class="mut sm" id="sk-k" style="margin-top:10px"></p></section>
    <section class="pan list" id="sk-f"></section><section class="pan list" style="--in:54px" id="sk-b"></section><div id="sk-n"></div>
    ${y ? `<h3>Your shares</h3><section class="pan list">${fig('Paid', kr(y.paid))}${fig('In your balance sheet', kr(y.book), kind === 'hold' ? 'What they are worth now' : 'What you paid, and your part of the profit since')}${fig('Dividends so far', kr(y.got || 0))}${y.year?.length ? fig(`Result, ${y.year.length > 1 ? `last ${y.year.length} months` : 'last month'}`, kr(y.year.reduce((a, n) => a + n, 0)), kind === 'hold' ? 'Dividends and the change in value' : 'Your part of its profit') : ''}</section>` : ''}
    ${kind === 'sub' ? `${teamView(v)}<section class="pan list icons"><button class="row" role="switch" aria-checked="${!!v.pays}" data-a="ownpays" data-id="${id}"><span class="tile">${ic('coins')}</span><span class="t">Pay out spare cash<small>It keeps ${kr(C.shares.pays)}</small></span><i class="sw"></i></button></section>` : ''}
    ${own ? '' : say('The shares follow how the company does. If you win its customers, they fall.')}${mnaView(v)}<h3>The company</h3>${companyFigs(v, about, sure)}${linkRows([{ a: 'rival', id, icon: 'gauge', t: sure ? 'More about them' : 'You know little about them', sub: sure ? 'Reports, shoes and moves' : 'The figures are what can be judged from outside', v: '' }])}`;
}
const stakeTo = id => ui.stake?.id === id ? ui.stake.to : s.plan.stake?.id === id ? s.plan.stake.to : De.held(s, id);
const SHAREVIEW = { cash: () => 'It would leave too little for the bills. I would buy less, or wait.', loss: () => 'It loses money. You pay for what it owns and for the hope that it turns.', peak: () => 'Its last year was unusually good, and the price follows the last year. If it falls back, so do the shares.', falling: () => 'It earns much less than a year ago. That makes it cheaper, but only good if it comes back.', pays: x => `It gives more than the ${pctf(x.loan)} a loan costs. The value can still go either way.`, thin: x => `It gives less than the ${pctf(x.loan)} a loan costs, so I would only use money we have over.` };
function paintStake() {
  const id = sheet?.deal, el = $('sk'); if (!id || !el) return; const v = De.find(s, id), own = De.held(s, id), to = stakeTo(id), n = to - own, on = s.plan.stake?.id === id && s.plan.stake.to === to, kind = Sa.kindOf(to), cost = Sa.price(s, v, to), why = n ? Sa.stop(s, v, to) : null, x = Sa.view(s, v, to), sure = Rs.level(s, id) > 2, y = Sa.gives(s, v, to).net - (n > 0 ? Sa.gives(s, v, own).net : 0), about = outside(v, sure);
  el.style.setProperty('--p', to + '%'); el.setAttribute('aria-valuetext', `${to}%`); slot('sk-v', `${to}<small>%</small>`); dlg.querySelectorAll('.zones i').forEach(z => z.classList.toggle('on', z.dataset.z === kind)); slot('sk-k', kind ? KIND[kind][1] : 'You own nothing in it.');
  slot('sk-f', n > 0 ? `${fig(`Price for ${n}%`, kr(cost), to > 50 ? 'The main owners want more for the shares that give control' : 'With the broker\u2019s fee')}${fig('Your part of the profit', about(y, 'profit', Math.abs(cost) * 0.005), 'A year, by the last 12 months')}${x ? fig('Return a year', pctf(x.back), Math.abs(x.usual - x.back) > 1 ? `${pctf(x.usual)} as the last two years` : 'Before the value changes') : ''}` : n < 0 ? `${fig(`You get for ${-n}%`, kr(-cost), 'After the broker\u2019s fee. Many at once lower the price')}${fig('In your balance sheet', kr(s.shares[id].book * -n / own), 'The difference is a gain or a loss')}` : ''); $('sk-f').hidden = !n;
  const lack = Math.ceil(Math.max(0, cost - (s.b.cash + s.plan.loan - De.planned(s))) / 10000) * 10000, room = E.loanLimit(s) - s.b.loan - s.plan.loan, off = why && { ...WHYNOT, money: () => `You have ${kr(Math.max(0, s.b.cash + s.plan.loan - De.planned(s)))}` }[why](v);
  slot('sk-b', n ? `<button class="row" role="checkbox" aria-checked="${on}" data-a="stake" data-id="${id}" ${off && !on ? 'disabled' : ''}>${ck()}<span class="t">${n > 0 ? 'Buy' : 'Sell'} ${Math.abs(n)}%<small>${off && !on ? off : `${n > 0 ? 'Paid' : 'Done'} when you close ${E.monthName(s.month)}`}</small></span></button>${why === 'money' && lack > 0 && room >= lack ? row({ a: 'lendstake', id, t: `Borrow ${kr(lack)} and buy`, sub: `${pctf(E.rate(s) * 100)} interest a year` }) : ''}` : ''); $('sk-b').hidden = !n;
  slot('sk-n', x ? `<h3>Your CFO\u2019s view</h3><section class="pan"><p>${SHAREVIEW[x.verdict](x)}</p></section>` : '');
}
/* Joining the two companies: theirs disappears, and what stays of its customers, shops and people is yours. */
function mergeView(v) {
  const id = v.id, x = M.about(v), own = De.held(s, id);
  const t = De.terms(s, v), g = t.gets, why = De.stop(s, v), on = s.plan.buy === id, all = t.price + t.joining, has = s.b.cash + s.plan.loan, lack = Math.ceil(Math.max(0, all - has) / 10000) * 10000, room = E.loanLimit(s) - s.b.loan - s.plan.loan, a = De.advise(s, v), off = !on && why;
  const sure = Rs.level(s, id) > 2, about = outside(v, sure);
  const kind = g.far ? `Their shoes are another kind than yours, so ${g.far > 1 ? 'very few' : 'fewer'} of the customers and shops stay, and the stock is sold off.` : 'They sell the same kind of shoe as you, so more of the customers and shops stay.';
  return `<section class="pan hero"><p class="mut sm">${own ? `For the ${100 - own}% you don\u2019t own` : 'The owners want'}</p><p class="big" style="margin-top:2px">${kr(t.price)}</p><p class="mut sm">${t.weak && sure ? `They ${v.red > 3 ? 'have lost money for months' : 'earn too little'}, so this is for the customers and the name.${De.bidders(s, v).length ? ` ${De.bidders(s, v).length > 1 ? `${De.bidders(s, v).length} others want it too` : 'Somebody else wants it too'}.` : ''}` : v.red > 3 && sure ? 'They have lost money for months and are glad to sell.' : `About ${Math.round(t.price / Math.max(1, t.sales * Rs.off(s, v, 'rev')) * 10) * 10}% of a year\u2019s sales.`}</p></section>
    <h3>The company</h3>${companyFigs(v, about, sure)}<h3>What you pay for</h3><section class="pan list">${fig('Cash in the bank', about(g.cash, 'cash'))}${fig('Stock', about(g.stock, 'stock'), g.units ? sure ? `${guess('units' + id, g.units, 0.08, 5)} pairs move to your storage` : 'The pairs move to your storage' : 'Sold off at a lower value')}${fig('Production lines', about(g.gear, 'gear'), g.make ? `${g.lines}, with ${people(g.people)}` : 'Sold, because a supplier makes your shoes')}${fig('Their loans', !g.loan ? sure ? 'None' : 'None known' : about(-g.loan, 'loan'), 'You take them over')}${fig(t.price + t.had >= t.assets ? 'Goodwill' : 'Paid less than it holds', about(Math.abs(t.price + t.had - t.assets), 'goodwill'), t.price + t.had >= t.assets ? 'The name and the customers' : 'Counts as a gain')}${t.had ? fig('Your shares today', kr(-t.had), 'Already paid') : ''}<div class="row sum"><span class="t">Price</span><span class="a">${kr(t.price)}</span></div></section>
    <section class="pan list">${fig('Joining the companies', kr(t.joining), 'New signs, systems and lawyers. A cost at once')}${g.reps ? fig('Sales team', people(g.reps), `Come with the shops, ${kr(g.reps * Pay.rep(s))} a month`) : ''}</section>
    ${say(`${kind} Goodwill is written down if the business later earns too little.`)}
    <h3>${E.has(s, 'cfo') ? 'Your CFO\u2019s view' : a ? 'Your M&amp;A manager\u2019s view' : 'Before you decide'}</h3>${a ? `<section class="pan"><p>${BUYVIEW[a.verdict](a)}</p></section><section class="pan list">${fig('Worth to us', De.span(a), 'Over a few years, if fewer or more customers stay')}${fig('What it adds a month', kr(Math.round(a.gain / 1000) * 1000), a.full ? 'You lack the capacity for all their customers' : `After ${kr(a.fixed)} in new fixed costs`)}${fig('Left for bills', kr(Math.round(a.left / 1000) * 1000), 'After the purchase and what falls due')}${a.flaw ? fig('Found in the books', kr(a.flaw.cost), `${a.flaw.text[0].toUpperCase()}${a.flaw.text.slice(1)}. The price is lower because of it`) : fig('Found in the books', 'Nothing', 'Tax, returns and leases have been checked')}</section>` : say(E.has(s, 'cfo') ? 'The CFO needs a few closed months to value it.' : 'You only see what the owners tell you. A CFO goes through the books, finds what they haven\u2019t mentioned and works out what the company is worth to you.')}${!a && t.flaw ? `<section class="pan list">${fig('Found by your research', kr(t.flaw.cost), `${t.flaw.text[0].toUpperCase()}${t.flaw.text.slice(1)}. The price is lower because of it`)}</section>` : ''}
    <section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${on}" data-a="buyco" data-id="${id}" ${off ? 'disabled' : ''}>${ck()}<span class="t">Join ${x.name} with yours<small>${off ? WHYNOT[why](v) : `${kr(all)}, paid when you close ${E.monthName(s.month)}`}</small></span></button></section>
    ${on ? say(`It is yours when you close ${E.monthName(s.month)}. You can change your mind until then.${s.plan.loan > 0 ? ` You borrow ${kr(s.plan.loan)}.` : ''} The others will answer, and somebody new may see an opening.`) : why === 'money' ? room >= lack ? `<section class="pan list icons">${row({ a: 'lendco', id, icon: 'bank', t: `Borrow ${kr(lack)} and buy`, sub: `The bank lends up to ${kr(room)} more, at ${pctf(E.rate(s) * 100)} a year` })}</section>` : say(`The bank lends ${room >= 10000 ? `only ${kr(room)}` : 'nothing'} more now.`) : ''}`;
}
const BUYVIEW = { yes: a => `I would buy it. It is worth more to us than they ask, if enough of the customers stay${a.back ? `, and the money is back in about ${a.back} months` : ''}.`, even: () => 'The price is about what it is worth to us. It can go either way, so it depends on how much you want to grow.', cash: () => 'It is worth the price, but it would leave too little for the bills. I would wait, or borrow first.', no: a => a.gain <= 0 ? 'I wouldn\u2019t. It would cost us more a month than it brings in.' : 'I wouldn\u2019t at this price. It is worth less to us than they ask.' };

/* ---------- Sheet ---------- */
const dlg = $('sheet');
const title = (t, x = true) => `<div class="top"><h2 id="sheet-title" tabindex="-1">${t}</h2>${x ? `<button class="round" data-a="shut" aria-label="Close">${ic('x')}</button>` : ''}</div>`;
/* The page stays where it is while a sheet or the welcome screen covers it. iOS scrolls a body with overflow: hidden anyway, so the body is pinned and put back. */
let pinned = null;
const toTop = () => { if (pinned === null) scrollTo(0, 0); else { pinned = 0; document.body.style.top = '0px'; } };
let sliding = 0; const up = () => dlg.open && !sliding; // open, and not on its way out
function pin(on = up() || !$('welcome').hidden && !$('welcome').classList.contains('out')) {
  const h = document.documentElement, b = document.body.style; if (on === (pinned !== null)) return;
  if (on) { pinned = scrollY; h.style.setProperty('--hh', document.querySelector('header').offsetHeight + 'px'); h.classList.add('held'); b.top = -pinned + 'px'; }
  else { const y = pinned; pinned = null; h.classList.remove('held'); b.top = ''; scrollTo({ top: y, behavior: 'instant' }); }
}
{ // A drag that the sheet can't use must not reach the page behind it, or the app around the page. Sliders and charts look after sideways drags themselves
  let x0 = 0, y0 = 0; addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => {
    if (pinned === null || !e.cancelable || e.touches.length > 1) return; const box = up() ? dlg : $('welcome'), dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
    if (Math.abs(dx) > Math.abs(dy) && e.target !== box) return;
    const inside = box.contains(e.target) && (e.target !== dlg || dy === 0), most = box.scrollHeight - box.clientHeight;
    if (!inside || most < 1 || dy > 0 && box.scrollTop <= 0 || dy < 0 && box.scrollTop >= most - 1) e.preventDefault();
  }, { passive: false }); }
function open(html, after = sheet?.after) { sheet = { after }; dlg.style.setProperty('--dy', '0px'); dlg.classList.toggle('tabs', /data-id="(tool|annual|dmview|mspan|owns)"/.test(html)); $('sheet-body').innerHTML = html; roll($('sheet-body')); const back = sliding; stopLeaving(); if (!dlg.open) dlg.showModal(); if (back) draw(); pin(); dlg.scrollTop = 0; $('sheet-title')?.focus({ preventScroll: true }); }
/* The sheet slides away before it is really closed. Safari takes a closed one off the screen at once, so it can't be left to the browser. What was under it is drawn first, and nothing waits for the slide. */
const stopLeaving = () => { clearTimeout(sliding); sliding = 0; dlg.classList.remove('bye'); };
const gone = () => { const f = sheet?.after; sheet = null; w = null; draw(); if (!$('welcome').hidden) welcome(); f?.(); };
const shut = () => { if (!up()) return; Cl.use(s);  dlg.classList.add('bye'); sliding = setTimeout(() => { stopLeaving(); dlg.close(); }, calmly() === 'auto' ? 0 : 300); pin(); setTimeout(() => { if (sliding) gone(); }, 0); };
dlg.addEventListener('close', () => { dlg.classList.remove('wiz'); pin(); });
dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
{ let y0 = null; const g = $('grab');
  g.onpointerdown = e => { y0 = e.clientY; g.setPointerCapture(e.pointerId); dlg.classList.add('drag'); };
  g.onpointermove = e => { if (y0 !== null) dlg.style.setProperty('--dy', Math.max(0, e.clientY - y0) + 'px'); };
  g.onpointerup = g.onpointercancel = e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; dlg.classList.remove('drag'); if (d > 90) shut(); else dlg.style.setProperty('--dy', '0px'); }; }

const range = (key, min, max, step, val, a, b) => `<div><input type="range" id="r-${key}" data-k="${key}" aria-label="${key}" min="${min}" max="${max}" step="${step}" value="${val}"><div class="ends"><span>${a}</span><span>${b}</span></div></div>`;
const stepper = (key, val, name) => `<section class="pan step"><button class="round" data-a="nudge" data-id="${key}" data-v="-1" aria-label="Fewer">${ic('minus')}</button><p class="val" id="val" aria-live="polite">${val}</p><button class="round" data-a="nudge" data-id="${key}" data-v="1" aria-label="More">${ic('plus')}</button></section>`;
const picks = (key, list, on, right, multi) => `<section class="pan list" style="--in:54px" role="${multi ? 'group' : 'radiogroup'}">${list.map(x => `<button class="row" role="${multi ? 'checkbox' : 'radio'}" aria-checked="${on(x)}" data-a="pick" data-id="${key}" data-v="${x.id}">${ck()}<span class="t">${x.name}<small>${x.note}</small></span><span class="v">${right(x)}</span></button>`).join('')}</section>`;
const say = t => `<p class="mut sm" style="padding-inline:16px" id="say">${t}</p>`;
/* What customers are used to paying, against the price chosen now. */
const usualText = (v = s, price = v.plan.price) => { if (!v.history.length || !v.crowd && !v.held) return ''; const u = Math.round(Pc.usual(v) / 10) * 10, d = Math.round(Pc.jump(v, price) * 100); return Math.abs(d) < 1 ? `Customers are used to about ${kr(u)}` : `${Math.abs(d)}% ${d > 0 ? 'above' : 'below'} the ${kr(u)} customers are used to`; };
const crowdRows = (v = s) => Object.entries(Pc.GROUPS).map(([k, x]) => fig(x.name, Math.round(Pc.crowd(v).mix[k] * 100) + '%', x.note)).join('');
const EDIT = {
  price: () => [ 'Price', `${`<section class="pan"><p class="val" id="val"></p>${range('price', C.price.min, E.topPrice(s), C.price.step, s.plan.price, C.price.min + ' kr', fmt(E.topPrice(s)) + ' kr')}</section>`}${say('')}<section class="pan list icons">${priceRow()}</section>`],
  source: () => ['Where the shoes come from', sourcePicks() + say('') + oneMore('dear') + (ownNext() ? `<h3>Your own production</h3>${linkRows([LINK.workers(), LINK.lines(), LINK.fill()])}` : '') + linkRows([LINK.place()])],
  research: () => ['R&amp;D', labBody()],
  rivalwatch: () => ['Competitors', rivalsBody()],
  fill: () => ['Buy what you can\u2019t make', fillPicks() + say('') + linkRows([LINK.make()])],
  drop: () => ['How online orders are sent', dropPicks() + say('') + linkRows([LINK.delivery(), LINK.make()])],
  place: () => ['Premises', picks('place', homes(), x => x.id === s.plan.place, x => rentWord(x)) + say('') + `<h3>Bookkeeping and systems</h3><section class="pan list">${homes().map(x => `<div class="row"><span class="t">${x.name}</span><span class="a">${kr(x.admin)}</span></div>`).join('')}</section>` + linkRows([LINK.source()])],
  make: () => [pairsWord(), `<section class="pan"><p class="val" id="val"></p>${range('make', E.least(s), E.capacity(s), makeStep(), s.plan.make, lowest(), fmt(E.capacity(s)) + ' at most')}${s.notice === 'follow' ? `<p class="mut sm">Following the orders is the ${E.role(s, 'production').name.toLowerCase()}\u2019s job, and you don\u2019t have one. The number stays until you change it.</p>` : ''}<div class="two"><button class="sec" data-a="numbers">Your numbers</button><button class="sec" data-a="makemax">${buys() || E.filler(s) ? 'As many as fit' : 'Full capacity'}</button></div></section>${say('')}${pairsBy('mk-f', 'row') && `<section class="pan list" style="--in:54px">${pairsBy('mk-f', 'row')}</section>`}<section class="pan list icons">${demandRow('people')}</section>`],
  quality: () => [buys() ? 'Quality' : 'Material', picks('quality', C.qualities, x => x.id === s.plan.quality, x => fmt(E.pairPrice(s, x)) + ' kr') + shoeRow() + shiftRow() + say(`${buys() ? 'The supplier\u2019s price for a finished pair, with freight and customs.' : 'Material is the largest cost in each pair.'} Customers believe in a better one after some months, and notice a worse one sooner. Changing affects the pairs you ${buys() ? 'order' : 'make'} from now on.`)],
  model: () => ['New model', `<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${s.plan.model || !!s.model}" data-a="model" ${s.model ? 'disabled' : ''}>${ck()}<span class="t">${s.model ? 'Work is under way' : buys() ? 'Pick a new model from the supplier' : 'Design a new model'}<small>${C.model.months} months, ${kr(E.modelCost(s) / C.model.months)} a month</small></span></button></section>${`${say(`Interest in the current one is ${Math.round(s.fresh * 100)}, where 100 is ordinary. A new model starts low, because few have seen it, and grows for some months if people like it. Then it gets old. Some never catch on, and one straight after the last gives little. The larger the company, the more a new model costs.${s.units ? ` When the new one is ready, the old pairs that are left go to an outlet for ${Math.round(C.outlet.price * 100)}% of what they cost.` : ''}`)}`}`],
  workers: () => ['Production staff', ways('workers') + say('') + goList('workers') + oneMore('worker') + `<section class="pan list">${wagesFold('worker')}${fold('Notice and contracts', `<div class="row"><span class="t mut">${rule('workers')}</span></div>`)}</section>` + linkRows([LINK.lines()])],
  lines: () => ['Production lines', stepper('lines', s.lines + s.plan.lines) + '<section class="pan list icons" data-fill hidden></section>' + say('') + oneMore('line') + linkRows([{ a: 'detail', id: 'assets', icon: 'factory', t: 'Every line, with its value', v: '' }, LINK.place()])],
  reps: () => ['Sales team', '<div data-team></div>' + ways('reps') + say('') + goList('reps') + oneMore('rep') + `<section class="pan list">${fold('Notice and payment', `<div class="row"><span class="t mut">${rule('reps')} Shops buy at a lower price than your own customers, and pay ${['on delivery', 'after 30 days', 'after 60 days'][S.choice(s, 'terms').months]}.</span></div>`)}</section>`],
  channels: () => ['Ad spend', `<section class="pan"><p class="mut sm">Together a month</p><p class="val" id="ad-sum" style="text-align:left">${kr(adsCost())}</p></section><section class="pan ads">${adRows()}</section>${say('')}${oneMore('ad')}${last() ? linkRows([{ a: 'detail', id: 'ads', icon: 'bars', t: 'Results from the ads', v: '' }]) : ''}${linkRows([LINK.camps()])}` ],
  camps: () => ['Large campaigns', campSheet()],
  managers: () => ['Managers', bossRows() + say('') ],
  promo: () => ['Promotion', picks('promo', C.promos, x => x.id === s.plan.promo, x => x.cut ? fmt(s.plan.price * (1 - x.cut)) + ' kr' : kr(s.plan.price)) + say('Applies to online sales. Shops keep paying their usual price.')],
  loan: () => ['Bank loan', `<section class="pan"><p class="val" id="val"></p>${range('loan', 0, Math.max(s.b.loan, E.loanLimit(s)), 10000, s.b.loan + s.plan.loan, '0', fmt(Math.max(s.b.loan, E.loanLimit(s))) + ' kr')}</section>${say('')}`],
};
/* One more of something: what it brings in and what it costs. Drawn below the choice, and follows it. */
const oneMore = k => `<div data-one="${k}"></div>`, NEXT = {
  worker: x => ['One more employee', x.full ? '' : x, x.full ? 'There is no use for more people with these lines. Another line gives them places.' : `${kr(x.cost)} is the whole cost, with fees. ${pairsMore(x)}`, 'a month'],
  line: x => ['One more line', x, `The cost is rent, wear and ${x.crew} people to run it. ${pairsMore(x)}`, 'a month'],
  rep: x => ['One more in the sales team', x, `Room for about ${Math.round(x.n)} more shops, if they buy as much as those you have. It takes months to find them.`, 'a month'],
  ad: x => ['One more krona of ads', x, 'From your own months with more and less spent. The first kronor bring in more than the last ones.', ''],
  dear: x => [`One more pair from another supplier`, x, `${x.name} costs ${kr(x.cost - x.was)} more a pair. Worth it for a pair you would otherwise be without, not for one you can get cheaper in time.`, ''],
}, pairsMore = x => (x.short >= 1 ? `It could make ${fmt(x.n)} pairs more, and ${fmt(x.short)} orders a month were turned away.` : 'Nobody was turned away lately, so more pairs would need a lower price.');
/* How many the shops you have need, with one tap to get there. Follows the stepper above the sheet's text. */
const paintTeam = () => { const e = dlg.querySelector('[data-team]'); if (!e) return; const n = Math.round(s.retailers), need = E.repsFor(s), now = s.plan.reps, room = E.shopRoom(s, now), t = !n ? `A team of ${now || 1} has time for about ${E.shopRoom(s, now || 1)} shops. You have none yet.` : now < need ? `You need ${need} for your ${fmt(n)} shops. ${now} ${now === 1 ? 'has' : 'have'} time for ${fmt(room)}.` : `${now} ${now === 1 ? 'is' : 'are'} enough for your ${fmt(n)} shops, with time for ${fmt(Math.max(0, room - n))} more.`;
  const html = `<section class="pan"><p>${t}</p>${n && now < need ? `<button class="sec" style="margin-top:12px" data-a="setteam" data-id="${need}">Set to ${need}</button>` : ''}</section>`; if (e._t !== html) { e._t = html; e.innerHTML = html; } };
const paintOne = () => { const l = dlg.querySelectorAll('[data-one]'); if (!l.length) return; const all = G.next(asPlanned()); l.forEach(e => { const x = all[e.dataset.one], k = e.dataset.one; if (!x) { e.innerHTML = ''; return; } const [t, y, why, per] = NEXT[k](x), f = k === 'ad' ? n => `${E.dec(n)}${NB}kr` : kr;
  e.innerHTML = `<h3>${t}</h3>${y ? `<section class="pan list">${wline('Brings in', y.gain[0] === y.gain[1] ? f(y.gain[0]) : `${f(y.gain[0]).replace(/\u00a0kr$/, '')} to ${f(y.gain[1])}`, per && 'After goods')}${wline('Costs', f(y.cost), per && 'A month')}</section>` : ''}<p class="mut sm" style="padding-inline:16px">${why}</p>`; }); };
const stRange = (k, max, step) => `<section class="pan"><p class="val" id="val"></p><input type="range" id="r-${k}" data-st="${k}" aria-label="${k}" min="0" max="${max}" step="${step}" value="${s.strategy[k]}"><div class="ends"><span>None</span><span>${max}%</span></div></section>${say('')}`;
Object.assign(EDIT, {
  delivery: () => ['Delivery time', picks('delivery', S.options(s, 'delivery'), x => x.id === s.strategy.delivery, x => x.cost + ' kr') + say('')],
  service: () => ['Customer service', picks('service', S.options(s, 'service').map(x => x.people ? { ...x, note: `${x.note}. ${x.people > 1 ? `${x.people} people` : St.partly(s, 1) < 1 ? `One person at ${St.partly(s, 1) * 100}%` : 'One person'} with your orders` } : x), x => x.id === s.strategy.service, x => x.cost ? kr(x.cost) : 'Free') + say('') + (St.target(s, 'service') ? `<h3>The people</h3>${ways('service')}` : '') + goList('service') + (St.target(s, 'service') ? `<section class="pan list">${fold('Notice and contracts', `<div class="row"><span class="t mut">${rule('service')}</span></div>`)}</section>` : '')],
  terms: () => ['Payment terms for shops', picks('terms', C.terms, x => x.id === s.strategy.terms, x => x.lift === 1 ? '' : `${x.lift > 1 ? '+' : '\u2212'}${Math.round(Math.abs(x.lift - 1) * 100)}%`) + say('')],
  insure: () => ['Credit insurance', picks('insure', [{ id: 'no', name: 'No insurance', note: 'A shop that closes costs all it owed' }, { id: 'yes', name: 'Insured', note: `Pays ${Math.round(C.credit.cover * 100)}% of what a closed shop owed, after three months` }], x => (x.id === 'yes') === Cr.insured(s), x => x.id === 'yes' ? kr(Cr.price(s)) : '') + say('') + linkRows([LINK.terms()])],
  dividend: () => ['Dividend to you', stRange('dividend', 100, 5)],
  payout: () => { const top = Math.floor(Math.max(0, Math.min(S.free(s), s.b.cash)) / 10000) * 10000; return ['Extra dividend', `${top ? `<section class="pan"><p class="val" id="val"></p>${range('payout', 0, top, 10000, s.plan.payout || 0, '0', fmt(top) + ' kr')}</section>` : ''}${say('')}${linkRows([LINK.dividend()])}`]; },
  buffer: () => ['Safety stock', stRange('buffer', 50, 5)],
  raise: () => ['Pay review', `<section class="pan"><p class="val" id="val"></p><input type="range" id="r-raise" data-st="raise" aria-label="Raise compared with the trade, in percentage points" min="-3" max="3" step="0.5" value="${s.strategy.raise}"><div class="ends"><span>3 points less</span><span>3 points more</span></div></section>${say('')}<h3>Your salaries</h3>${payRows()}`],
  bonus: () => ['Bonus', `${stRange('bonus', 30, 5)}<section class="pan list" style="--in:54px"><button class="row" role="checkbox" aria-checked="${!!s.strategy.bonusAll}" data-a="bonusall">${ck()}<span class="t">Include all staff<small>Otherwise only managers can get a bonus</small></span></button></section>${bonusNow() ? linkRows([{ a: 'detail', id: 'bonus', icon: 'bars', t: 'How it stands this year', v: kr(bonusNow()) }]) : ''}<h3>What each one is judged on</h3><section class="pan list">${[...C.managers.map(x => [E.role(s, x.id).name, Bon.RULES[x.id]]), ['The staff', Bon.RULES.staff]].map(x => `<div class="row"><span class="t">${x[0]}<small>${x[1]}</small></span></div>`).join('')}</section><h3>What it does to their advice</h3><section class="pan list">${[['sales', 'Prefers a lower price, since more pairs count'], ['marketing', 'More careful with the ads'], ['production', 'Keeps less safety stock'], ['cfo', 'More careful with loans']].map(x => `<div class="row"><span class="t">${E.role(s, x[0]).name}<small>${x[1]}</small></span></div>`).join('')}</section><p class="mut sm" style="padding-inline:16px">The larger the bonus, the more it shows.</p>`],
});
const heading = () => `Customer satisfaction is ${Math.round(s.sat)} now. Your target is ${s.want.satisfaction}.`;
// Salaries and bonuses
/* What a person costs, in parts, and what that is in the money of the first year. */
const wagesFold = k => { const w = Pay[k](s), x = Pay.made(s, w), y = E.yearOf(0); return fold('What a person costs', `${fig('Salary before tax', kr(x.salary), Pay.prices(s) > 1.02 ? `Like ${kr(x.today)} in ${y}` : '')}${fig('Employer\u2019s fees', kr(x.fees), 'With pension and holiday')}${fig('Together', kr(w), 'A month')}${k === 'worker' && !buys() ? fig('A pair takes', kr(E.labour(s)), `In wages, at ${E.output(s)} pairs a month${Pay.skill(s) > 1.005 ? `. People get ${Math.round((Pay.skill(s) - 1) * 100)}% more done than in ${y}` : ''}`) : ''}`, `${kr(x.salary)} in salary, and fees`); };
const pts = v => `${v > 0 ? '+' : '\u2212'}${Math.abs(v)}`, raiseWord = () => { const v = s.strategy.raise; return !v ? 'As the trade' : `${pts(v)} ${Math.abs(v) === 1 ? 'point' : 'points'}`; };
const bonusWord = () => s.strategy.bonus ? `Up to ${s.strategy.bonus}%` : 'None', bonusNow = () => Bon.standing(s).reduce((a, x) => a + x.amount, 0), january = () => s.month > 0 && s.month % 12 === 0;
const payRows = () => `<section class="pan list">${s.pay.last ? fig('Last pay review', pctf(s.pay.last.own), `The trade raised salaries by ${pctf(s.pay.last.trade)}, and its prices by ${pctf(s.pay.last.prices)}`) : ''}${fig('Compared with the trade', Math.abs(Pay.gap(s)) < 0.05 ? 'The same' : (Pay.gap(s) > 0 ? '+' : '') + pctf(Pay.gap(s)))}${s.plan.place === 'factory' ? fig('Production staff', kr(Pay.worker(s)), 'Each, a month') : ''}${s.plan.place === 'home' ? '' : fig('Sales team', kr(Pay.rep(s)), 'Each, a month')}</section>`;
const bonusRow = x => `<div class="row"><span class="t"><b class="fb">${x.name}</b>${x.parts.map(y => `<small>${y.name} ${y.value}. ${y.want}</small>`).join('') || '<small>Nothing to judge yet</small>'}<span class="meter" style="display:block"><i style="width:${x.score * 100}%"></i></span></span><span class="a">${kr(x.amount)}<small class="mut" style="display:block;font-weight:400">of ${kr(x.most)}</small></span></div>`;
function bonusSheet() {
  const now = Bon.standing(s), old = s.bonus.last, due = s.bonus.due;
  open(`${title('Bonuses')}${now.length ? `<h3>So far in ${E.fy(E.yearOf(s.month))}</h3><section class="pan list">${now.map(bonusRow).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${kr(bonusNow())}</span></div></section>${say(`Up to ${s.bonus.rule.cap}% of the salaries paid this year. It follows the closed months and can go up or down until December. The cost is already in the income statement, and the money is paid in January.`)}`
    : say(s.bonus.rule.cap ? 'The first figures come when a month of the year is closed.' : s.strategy.bonus ? 'The bonus starts with the month you close next.' : 'You don\u2019t pay any bonuses.')}
    ${old ? `<h3>${E.fy(old.year)}</h3><section class="pan list">${old.rows.map(bonusRow).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${kr(old.total)}</span></div></section>${due ? say(`${kr(due)} is paid this month.`) : ''}` : ''}<h3>Decisions</h3>${linkRows([LINK.bonus(), LINK.raise()])}`);
}
const facts = {
  raise: () => [january() ? `+${Pay.raise(s).toFixed(1)}<small>%</small>` : raiseWord(), `${january() ? `This is the pay review. The trade raises salaries by ${pctf(Pay.agreed(s))}, and yours go up by ${pctf(Pay.raise(s))} from February.` : 'Salaries are reviewed every January, and the new ones start in February. The trade agrees on a figure then, usually around 3%, and you decide if yours are higher or lower.'} People who are paid less than elsewhere get less done and may leave. Those who are paid more get a little more done. A raise can\u2019t be taken back.`],
  bonus: () => [s.strategy.bonus ? `${s.strategy.bonus}<small>% at most</small>` : 'None', `The highest bonus, as a share of the year\u2019s salary. How much of it each one gets depends on their results. A bonus within reach makes people do more. ${s.bonus.rule.cap && (s.bonus.rule.cap !== s.strategy.bonus || s.bonus.rule.all !== !!s.strategy.bonusAll) ? `This year it is ${s.bonus.rule.cap}%${s.bonus.rule.all ? ' for everyone' : ' for managers'}, because the rule can\u2019t be changed during a year. Your new rule starts in January.` : 'The rule holds for the whole year once it has started.'}`],
  delivery: () => [0, `The cost is for each pair sold online. ${heading()}`],
  service: () => [0, `The cost is for each month. ${heading()}`],
  insure: () => [0, `Shops owe you ${kr(s.b.receivables)}. The price is ${pctf(Cr.rate(s) * 100)} of what shops buy on credit, at least ${kr(Pay.cost(s, C.credit.fee))} a month. It is dearer with few shops and in bad times. It covers shops that close from next month on, not one that already has.`],
  terms: () => [0, `The figure is how much more or less shops order. Shops owe you ${kr(s.b.receivables)} right now. Longer terms tie up more cash in unpaid invoices.`],
  buffer: () => [`${s.strategy.buffer}<small>%</small>`, `${E.has(s, 'production') ? '' : 'You set the number of pairs yourself, so this is not in use now. '}A ${E.role(s, 'production').name.toLowerCase()} takes last month\u2019s orders, moves them to this month\u2019s season and to the ads, price and promotion you plan, adds this share and subtracts what is in stock.${E.has(s, 'production') && s.plan.follow && last() ? `${planned()} Now: ${safety()[0].toLowerCase()}${safety().slice(1)}.` : ''} More means fewer missed orders and more money tied up in stock.`],
  dividend: () => { const y = E.yearOf(s.month), first = s.month % 12 === 0 && s.month > 0, net = first ? s.lastYear : s.history.slice(s.month - s.month % 12).reduce((a, h) => a + h.pl.net, 0); return [s.strategy.dividend ? `${s.strategy.dividend}<small>%</small>` : 'None', `A share of the year\u2019s net profit, paid the January after. The profit in ${first ? E.fy(y - 1) : `${E.fy(y)} so far`} is ${kr(net)}. Profits kept in the company are ${kr(s.b.retained)}, and the law doesn\u2019t let you take out more than that.${bankRule()} A dividend is not a cost, but it lowers cash and equity.`]; },
  payout: () => [`${fmt(s.plan.payout || 0)}<small>kr</small>`, `Paid to you when the month closes. You can take out profits kept from earlier years, ${kr(S.free(s))} now, as long as the money is in the account.${bankRule()} This year\u2019s profit can be paid in January. Afterwards the account would hold ${kr(s.b.cash - (s.plan.payout || 0))}, and the fixed costs are ${kr(Cash.bills(s))} a month.`],
  source: () => [0, ownNext() ? s.place === 'factory' ? 'If you go back to a supplier, all lines are sold and the staff in production leave. You then move to the large warehouse.' : `You buy a production line for ${kr(E.lineCost(s))}, paid now, and it is ready next month in a factory building. Then you make the shoes yourself, but staff, rent and office have to be paid every month. You can go on buying from a supplier until you make enough.` : `${(x => x.min > (E.placeOf(s.plan).room || 0) ? `Your premises hold ${fmt(E.placeOf(s.plan).room)} pairs, so the smallest order of ${fmt(x.min)} doesn\u2019t fit. ` : x.lead ? 'Pairs on their way need room next to those you are selling, and the first ones can be sold next month. ' + (s.units ? `Until then you have the ${fmt(s.units)} pairs in stock to sell. ` : 'You have none in stock, so there is nothing to sell until then. ') : '')(E.supplier({ ...s, place: 'home' }))}You can change supplier every month. Large orders lower the price from all of them.`],
  fill: () => [0, `${fillNote()}.${E.filler(s) && !fillWhy() ? (g => ` A bought pair costs ${kr(g.cost)} and leaves ${kr(g.web)} online${g.sells ? ` and ${kr(g.shops)} in shops` : ''}.`)(E.gains(s)) : ''} You only buy pairs that bring in more than they cost to buy and send. The number you choose under Pairs to make and buy comes from your own lines first, and the rest from the supplier.`],
  drop: () => [0, `${dropNote()}. From stock a pair costs ${kr(E.materialCost(s))} and ${kr(S.choice(s, 'delivery').cost)} to send. The supplier is paid for each order, after the customer has paid you. ${s.plan.drop === 'rest' ? 'About half of those who find the shelf empty' : `About ${Math.round((1 - C.drop.stay.all) * 100)} in 100 customers`} don\u2019t want to wait that long, and those who do are less satisfied and come back less often.`],
  place: () => [0, { home: `${books()} At home you pay no rent and do everything yourself.`, store: `${books()} ${s.place === 'home' ? `Moving costs ${kr(C.move.store)}, paid now, and it is ready next month.` : 'Here you can hire people for sales and management.'} A supplier makes the shoes.`, depot: `${books()} ${s.place === 'depot' ? 'There is storage for ' + fmt(here().room) + ' pairs.' : `Moving costs ${kr(C.move.depot)}, paid now, and it is ready next month.`} A supplier makes the shoes.`, factory: s.place === 'factory' ? `${books()} Lines and staff are paid on top. If you go back to a supplier, all lines are sold and the staff in production leave.` : `You buy a production line for ${kr(E.lineCost(s))}, paid now, and it is ready next month. Then you make the shoes yourself instead of buying them: ${fmt(E.quality(s).material)} kr of material a pair instead of ${fmt(E.quality(s).buy)} kr from the supplier, but staff, rent and office have to be paid every month.` }[s.plan.place]],
  price: () => [`${fmt(s.plan.price)}<small>kr</small>`, `${usualText() ? usualText() + '. ' : ''}${s.place === 'home' ? '' : `Shops pay ${fmt(s.plan.price * C.wholesaleShare)} kr. `}${buys() ? 'You pay the supplier' : 'The material in a pair costs'} ${fmt(E.materialCost(s))} kr${buys() ? ' for a pair' : ''}.${last() ? ` In ${E.monthName(last().m)} ${fmt(last().want)} pairs were ordered at ${kr(last().price)}.` : ''}${(x => x && x.state !== 'unclear' ? ` Your last price change gave a price elasticity of ${x.e.toFixed(1)}.` : '')(Eco.elasticities(s).pop())}${nearPrices()} A new price applies at once, in the shops too.`],
  make: () => [`${fmt(s.plan.make)}<small>pairs</small>`, `${byOffer()}You have ${fmt(s.units)} pairs in stock and storage for ${fmt(E.storage(s))}${E.space(s) ? '' : ', so nothing more fits'}.${E.space(s) && !E.capacity(s) && buys() ? ` ${noRoom()}.` : ''}${last() ? ` In ${E.monthName(last().m)} ${fmt(last().want)} pairs were ordered and ${fmt(last().sold)} sold.` : ''} ${buys() ? `The supplier\u2019s invoice will be ${kr(s.plan.make * E.materialCost(E.bought(s)))}, ${payWhen()}.${comes() || ' The pairs are sold from stock during the month.'}` : `${makeCost() ? `${makeCost()} ${kr(Up.pairs(s).v)} in all.` : `Material for this month costs ${kr(s.plan.make * E.materialCost(E.bought(s)))}, ${E.bought(s).materials.prepay ? 'paid now' : 'paid next month'}.`} Wages are the same whatever you make.`}${putOff()}`],
  workers: () => [s.plan.workers, `${placesText()}. Together they can make ${fmt(canMake())} pairs a month. Each costs ${kr(Pay.worker(s))} a month and makes up to ${E.output(s)} pairs, and it takes ${E.crew(s)} to use the lines fully.${goSay('workers')}`],
  lines: () => [s.lines + s.plan.lines, `A line costs ${kr(E.lineCost(s))}, paid now, plus ${kr(E.lineRent(s))} rent a month. It is ready next month, has ${C.line.seats} places and makes up to ${C.line.capacity} pairs. A factory building has room for ${C.hall.lines} lines, and another one costs ${kr(E.hallOnce(s))} and ${kr(Pay.cost(s, C.hall.rent + C.hall.admin))} a month.${lineStop() && `${lineStop()}.`} ${s.plan.lines < 0 ? `${saleText()}.${leaveText() && `${leaveText()}.`}` : s.plan.lines ? `You are buying ${s.plan.lines}.` : ''}${s.lines === 1 && s.plan.lines === 0 ? ' To sell the only line, go back to a supplier under Premises.' : ''}`],
  reps: () => [s.plan.reps, `Each costs ${kr(Pay.rep(s))} a month.${s.plan.reps >= C.rep.most ? ` ${C.rep.most} people reach every shop worth a visit.` : ''}${goSay('reps')}${P.free(s, 'sales') && P.get(s, 'sales')?.rest?.reps > s.month ? ` The sales manager leaves it as you set it for three months.` : ''}`],
  managers: () => [0, `The cost is for each month, and changes start next month. ${kr(E.managerCost(s, s.plan.managers))} a month with these choices. Somebody employed who is let go leaves at once, with six months\u2019 wages. Nobody on contract has notice.`],
  channels: () => [0, `${last() ? `In ${E.monthName(last().m)} ${last().aware} of 100 people in your market knew the brand.` : `${Math.round(s.awareness)} of 100 people in your market know the brand.`} It fades when you stop. Twice the money doesn\u2019t reach twice as many: the more you spend in a channel, the more each click costs.`],
  loan: () => { const v = s.b.loan + s.plan.loan; return [`${fmt(v)}<small>kr in all</small>`, `${loanWord()} Interest is ${(E.rate(s) * 100).toFixed(1)}% a year, about ${kr(v * E.rate(s) / 12)} a month. ${limitText()} Below ${C.bank.solid}% solidity new loans are dearer. What you already owe keeps its terms. An overdraft costs ${E.OVERDRAFT_RATE * 100}%.`]; },
};
/* A number the owner sets is left alone for three months by a manager with free rein. */
const leaveIt = key => { const p = key === 'reps' && P.free(s, 'sales') && P.get(s, 'sales'); if (p) (p.rest ??= {}).reps = s.month + 3; };
const rule = k => { const w = St.one(s, k), old = (s.staff?.[k] || []).some(x => !x.c && x.n === undefined); return `An employee has three months\u2019 notice, so letting one go costs ${kr(w * C.hire.staff)}. They work until they leave, and you can take it back until then.${old ? ' Whoever was hired before this rule keeps one month, and one more for each full year, at most three.' : ''} Somebody on contract costs ${Math.round((C.hire.temp - 1) * 100)}% more and leaves when the month closes.`; };
/* A team has two kinds of people, with one number each. */
const ways = k => { const w = St.one(s, k), set = (a, v) => `<span class="cnt"><button class="round" data-a="${a}" data-id="${k}" data-v="-1" aria-label="Fewer, ${v}">${ic('minus')}</button><b id="${a}-${k}" aria-live="polite"></b><button class="round" data-a="${a}" data-id="${k}" data-v="1" aria-label="More, ${v}">${ic('plus')}</button></span>`;
  return `<section class="pan list">${k === 'service' ? `<div class="row"><span class="t">Employed<small>${kr(w)} full time, 3-month notice</small></span><b class="a" id="employ-${k}"></b></div>` : `<div class="row"><span class="t">Employed<small>${short(w)}${NB}kr, 3-month notice</small></span>${set('employ', 'employed')}</div>`}<div class="row"><span class="t">On contract<small>${short(Pay.temp(w))}${NB}kr, leave at once</small></span>${set('temp', 'on contract')}</div></section>`; };
const paintWays = () => { for (const k of St.TEAMS) { const e = $('temp-' + k); if (!e) continue; const t = St.temps(s, k), n = St.target(s, k); slot('temp-' + k, t); slot('employ-' + k, n - t); const full = k === 'workers' ? n >= E.seats(s) : k === 'reps' ? n >= Math.max(C.rep.most, s.reps) : t >= n;
  dlg.querySelectorAll('[data-a="employ"],[data-a="temp"]').forEach(b => { b.disabled = b.dataset.v === '1' ? full : !(b.dataset.a === 'temp' ? t : n - t); }); } };
function edit(key) { requestAnimationFrame(paintAds); const [t, body] = EDIT[key](); open(`${title(t)}${body}<button class="pri" data-a="shut">Done</button>`); sheet.key = key; paintEdit(); paintCrew(); tip(key, dlg.querySelector('.top')); }
function paintEdit() {
  if (!up()) return; paintOne(); paintTeam(); paintWays();
  const f = facts[sheet?.key]; if (f) { const [v, t] = f(); slot('val', v); slot('say', ['place', 'source'].includes(sheet.key) && s.plan.lines < 0 ? `${saleText()}. ${goText('workers', 'Nobody works in production')}. ${t}` : t); }
  const r = dlg.querySelector('input[data-k],input[data-st],input[data-tg]'); if (r && $('val')) { r.style.setProperty('--p', (r.value - r.min) / Math.max(1, r.max - r.min) * 100 + '%'); r.setAttribute('aria-valuetext', $('val').textContent); }
}
/* Draws an open sheet again where it was, so what you just pressed stays in view. */
const stay = f => { const y = dlg.scrollTop; changed(); draw(); f(); dlg.scrollTop = y; };
const changed = () => { delete ui.tp; E.cleanPlan(s); if (s.plan.follow) s.plan.make = E.followed(s); if (E.has(s, 'production')) $('mk-f')?.setAttribute('aria-checked', !!s.plan.follow); slot('mk-f-n', pairsNote()); save(); paintEdit(); paintTool(); paintAreas(); paintAds(); paintCrew(); };

// The fair comparison in a business with seasons: the same month a year before
const lastYear = (x, of) => { const y = s.history.find(z => z.m === x.m - 12); if (!y || !of(y)) return ''; const d = Math.round((of(x) / of(y) - 1) * 100); return `. Same month last year ${fmt(of(y))}${d ? `, ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}%` : ''}`; };
const trend = (name, of, note, type = 'bar', more) => {
  const h = s.history.slice(-12);
  open(`${title(name)}${h.length ? `<section class="pan"><p class="val" id="ts-n" style="text-align:left"></p><p class="mut sm" id="ts-t"></p><div class="chart" id="ts-c"></div></section>` : ''}${note ? say(note) : ''}${more ? `<h3>Decisions</h3>${links(more)}` : ''}`);
  const at = i => { const x = h[i ?? h.length - 1]; slot('ts-n', fmt(of(x))); slot('ts-t', `${E.monthName(x.m)} ${E.calendar(x.m)}${lastYear(x, of)}`); };
  if (h.length > 1) chart($('ts-c'), { type, data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: name, onPick: at }); else if (h.length) at();
};
const lineOf = k => { const H = ledger(); return x => R.valueOf(R.withYear(x, H), k); };
/* One line of a statement: twelve months, what it was made of, and somebody to ask: the CFO, or FP&A when there is none. They read the same books. */
function lineSheet(k) {
  const H = ledger(), at = ui.at ?? H.length - 1, h = H.slice(Math.max(0, at - 11), at + 1), of = lineOf(k), bs = ui.report === 'bs', ask = inGroup() ? [] : E.has(s, 'cfo') ? [['cfo', 'Ask your CFO', 'What it is, and what we can do']] : s.analyst ? [['fpa', 'Ask FP&A', 'What it is, against the budget']] : []; let i = h.length - 1;
  open(`${title(R.nameOf(k))}<section class="pan"><p class="val" id="ts-n" style="text-align:left"></p><p class="mut sm" id="ts-t"></p><div class="chart" id="ts-c"></div></section><div id="ln-p" class="lnx"></div>
    ${ask.length ? `<section class="pan list icons">${ask.map(([id, t, sub]) => row({ a: 'lineask', id, icon: 'chat', t, sub })).join('')}</section><div id="ln-a" class="lnx" role="status"></div>` : ''}${say(R.textOf(k) + (ask.length || inGroup() ? '' : ' A CFO or an FP&A manager can explain what moved it.'))}`);
  const at_ = j => { i = j ?? h.length - 1; const x = h[i], m = ['gross', 'contribution', 'ebitda', 'ebit', 'pretax', 'net'].includes(k) && x.pl.revenue ? `. ${pctf(share(x.pl[k], x.pl.revenue))} of sales` : '', p = ui.report === 'pl' && x.what?.[k] || []; sheet.line = { k, i: at - h.length + 1 + i }; slot('ts-n', fmt(of(x))); slot('ts-t', `${E.monthName(x.m)} ${E.calendar(x.m)}${m || lastYear(x, of)}`); slot('ln-a', '');
    slot('ln-p', p.length ? `<h3>${E.dated(x.m)}</h3><section class="pan list">${p.map(([t, v]) => `<div class="row"><span class="t">${esc(t)}</span><span class="a">${way(v)}${NB}kr</span></div>`).join('')}</section>` : ''); };
  if (h.length > 1) chart($('ts-c'), { type: bs || k === 'open' || k === 'close' ? 'line' : 'bar', data: h.map(x => ({ x: mlabel(x.m), y: of(x) })), label: R.nameOf(k), onPick: at_ }); at_();
}
function lineAnswer(who) {
  const { k, i } = sheet.line, pl = ui.report === 'pl', x = pl ? Fa.explain(s, i, k, R.nameOf(k), R.valueOf, who) : Fa.explainHeld(s, i, k, R.nameOf, (y, z) => lineOf(z)(y)), h = s.history[i], go = pl ? x.link?.[2] : x.link && exists(x.link) && x.link;
  slot('ln-a', `<h3>${who === 'cfo' ? 'Your CFO' : 'FP&A'} on ${E.dated(h.m)}</h3><section class="pan list"><div class="row"><span class="t">${esc(x.text)}</span></div>${x.rows.filter(y => !pl || !(h.what?.[k] || []).some(z => z[0] === y[0])).map(([t, v]) => `<div class="row"><span class="t">${esc(t)}</span><span class="a">${esc(String(v))}</span></div>`).join('')}</section>${go ? linkRows([LINK[go]()]) : ''}`);
}
/* From one page over the screen to another, and back: the cross becomes an arrow, and closing in any way leads back too. */
function backTo(f) { if (!sheet) return; sheet.after = f; const x = dlg.querySelector('.top .round'); if (x) { x.dataset.a = 'stepback'; x.innerHTML = ic('back'); x.ariaLabel = 'Back'; x.parentNode.prepend(x); x.parentNode.classList.add('step'); } }
/* A statement for the month that has just closed, over the page with the result. Its lines work as in Reports. */
function statementSheet(k, hit, y) {
  ui.report = k; ui.span = 'month'; ui.at = null; ui.books = 'own'; const [name, groups, names] = REPORT[k], d = reportData(), pl = k === 'pl', two = pl || !!d.old;
  open(`${title(name)}<section class="rep${two ? ' cmp2' : ''}"><div class="rh"><div class="rw"><span>${d.when}</span></div></div><div class="rc"><span>Amounts in kr</span><b>${d.head}</b>${two ? `<i>${pl ? '% of sales' : d.oldHead}</i>` : ''}</div>${reportTable(d, pl, two, hit)(groups, names, 's-')}<p class="rf">Tap a line for an explanation.</p></section>`);
  sheet.stmt = [k, hit]; backTo(() => result(true)); if (y !== undefined) dlg.scrollTop = y; else dlg.querySelector('.rl.hit')?.scrollIntoView({ block: 'center' });
}
/* What a figure on the page with the result leads to: a statement and a line in it, or the page that explains it. */
const FIGAT = { revenue: 'pl:revenue', costs: 'pl:pretax', ebitda: 'pl:ebitda', net: 'pl:net', margin: 'pl:pretax', cash: 'bs:cash', want: 'demand', sold: 'stock' };
function figureAt(id) {
  ui.back_ = { y: dlg.scrollTop, more: !!dlg.querySelector('details.fd[open]') }; const [k, line] = id.split(':'); if (line) return statementSheet(k, line);
  ({ demand: volumeSheet, stock: stockSheet, buyers: customerSheet, estimate: estimateSheet })[k](); backTo(() => result(true));
}
/* Who bought online, who came back and who left. Only closed months. */
function customerSheet() {
  const h = s.history.slice(-12).filter(x => x.base !== undefined), l = h[h.length - 1], line = (t, v, sub) => `<div class="row"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
  const cost = list => { const ads = -list.reduce((a, x) => a + x.pl.marketing, 0), won = list.reduce((a, x) => a + x.online - x.again, 0); return won ? kr(ads / won) : '\u2013'; };
  const left = l?.online ? l.pl.online / l.online + (l.pl.material + l.pl.making) / l.sold + l.pl.shipping / l.online : null;
  open(`${title('Customers')}<section class="pan"><p class="mut sm" id="cu-t">Customer base</p><p class="val" id="cu-n" style="text-align:left">${fmt(K.size(s.customers))}</p><div class="chart" id="cu-c"></div></section>
    ${say('People who have bought in your online shop and may come back. The happier they are, the longer they stay. Customers of the shops belong to the shops, so they are not counted.')}
    ${l ? `<h3>In ${E.monthName(l.m)}</h3><section class="pan list">${line('New customers', fmt(l.online - l.again), 'Bought from you for the first time')}${line('Returning customers', fmt(l.again), l.online ? `${pctf(share(l.again, l.online))} of the pairs sold online` : '')}${line('Lost customers', fmt(l.lost), 'Went elsewhere, or met an empty shelf')}${line('Customer satisfaction', `${Math.round(l.sat)} of 100`)}</section>
    <h3>What a new customer costs</h3><section class="pan list">${line(`In ${E.monthName(l.m)}`, cost([l]), 'Marketing divided by new customers')}${h.length > 1 ? line(`Last ${h.length} months`, cost(h)) : ''}${left === null ? '' : line('Left on a pair sold online', kr(left), `In ${E.monthName(l.m)}, after ${buys() ? 'the supplier' : 'material, production staff'} and delivery`)}</section>
    ${say('Those who come back buy without marketing. So a new customer can be worth more than the first pair leaves, if they return.')}` : s.history.length ? say('New, returning and lost customers are counted from the next month you close. The base so far is worked out from what you have sold online.') : ''}
    ${K.size(s.customers) ? `<h3>Who they are</h3><section class="pan list">${crowdRows()}</section><p class="mut sm wnote">The price and the shoe decide who you draw. ${usualText()}. They get used to a new price little by little.</p>` : ''}
    <h3>What makes them stay</h3>${links(['delivery', 'service', 'quality', 'price', 'make'])}`);
  if (h.length > 1) chart($('cu-c'), { type: 'line', data: h.map(x => ({ x: mlabel(x.m), y: x.base })), label: 'Customer base', axis: v => fmt(v), onPick: i => { const x = h[i ?? h.length - 1]; slot('cu-n', fmt(x.base)); slot('cu-t', `Customer base, end of ${E.monthName(x.m)}`); } });
}
/* Pairs in and out, month by month. Tap a month in the chart or the table to see it in full. */
function stockSheet(id = 'main') {
  const x = itemsOf().find(y => y.id === id), h = x.months.slice(-12), line = (t, v, sub, c = '') => `<div class="row ${c}"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
  open(`${title(x.name)}<section class="pan"><p class="mut sm" id="st-t">In stock now</p><p class="val" id="st-n" style="text-align:left">${fmt(x.units)}</p>${h.length > 1 ? '<div class="chart" id="st-c"></div>' : ''}</section>
    <section class="pan mg"><div><span>Storage used</span><b>${fmt(s.units)} of ${fmt(E.storage(s))}</b></div><div class="bar2"><i class="${s.units > E.storage(s) ? 'missed' : ''}" style="width:${Math.min(100, s.units / E.storage(s) * 100)}%"></i></div><p>${s.units > E.storage(s) ? `${fmt(s.units - E.storage(s))} pairs too many. You keep them, but nothing more fits until they are sold or you move` : `Room for ${fmt(E.space(s))} more. Stock and a new order have to fit together`}</p></section>
    ${h.length ? `<div id="st-m"></div><h3>Month by month</h3><section class="pan inv"><table><thead><tr><th scope="col">Month</th><th scope="col">${h.every(f => f.own) ? 'Made' : h.some(f => f.own) ? 'In' : 'Bought'}</th><th scope="col">Sold</th><th scope="col">Missed</th><th scope="col">Left</th></tr></thead><tbody>${h.map((f, i) => `<tr data-a="stockm" data-id="${i}"><th scope="row"><button>${mlabel(f.m)}</button></th><td>${pcsM(f.made)}</td><td>${pcsM(f.sold)}</td><td class="${f.missed > 0 ? 'neg' : 'mut'}">${pcsM(f.missed)}</td><td>${pcsM(f.left)}</td></tr>`).reverse().join('')}</tbody></table></section>` : say('Bought, sold and missed pairs show here once you have closed a month.')}
    ${say('Stock ties up cash, but empty shelves lose sales and reputation.')}<h3>Decisions</h3>${links(['make', 'price', 'channels'])}`);
  if (!h.length) return;
  const show = i => {
    const f = h[i], d = Stock.days(h.slice(Math.max(0, i - 2), i + 1)), all = f.sold + f.direct, each = all ? f.revenue / all : 0, m = E.monthName(f.m);
    slot('st-n', fmt(f.left)); slot('st-t', `In stock, end of ${m}`);
    slot('st-m', `<h3>${m}</h3><section class="pan list">${line('In stock at the start', fmt(f.open))}${line(cameIn(f), '+' + fmt(f.made))}${line('Sold', '\u2212' + fmt(f.sold), soldTo(f))}${f.aged ? line('To an outlet', '\u2212' + fmt(f.aged.n), `${f.aged.end ? 'The old model' : 'Had stood too long'}. ${kr(f.aged.lost)} less than they cost`) : ''}${line('In stock at the end', fmt(f.left), `Worth ${kr(f.worth)}`, 'sum')}</section>
      <section class="pan list">${f.direct ? line('Sent straight by the supplier', fmt(f.direct), 'Never in your stock') : ''}${line('Sales', kr(f.revenue), all ? `${kr(each)} a pair on average` : 'Nothing sold')}${line('Orders missed', fmt(f.missed), f.missed > 0 ? 'There were no pairs left' : 'Everyone got their shoes')}${line('Time in stock', d === null ? '\u2013' : `${fmt(d)} days`, `Average stock against pairs sold, ${i ? `last ${Math.min(3, i + 1)} months` : 'this month'}`)}</section>`);
    dlg.querySelectorAll('.inv tr[data-id]').forEach(e => e.classList.toggle('on', +e.dataset.id === i));
  };
  sheet.month = i => { show(+i); $('st-t').scrollIntoView({ block: 'center', behavior: calmly() }); };
  if (h.length > 1) chart($('st-c'), { type: 'bar', data: h.map(f => ({ x: mlabel(f.m), y: f.left })), label: 'Pairs in stock', axis: v => fmt(v), onPick: i => { if (i !== null) show(i); } });
  show(h.length - 1);
}
/* What the marketing manager has seen in the closed months. */
const tipsNow = () => Ads.advice(s, kr, E.monthName);
function tipsSheet() {
  const x = tipsNow(), l = [...new Set(['channels', 'promo', ...x.map(y => y.link)])], b = Adv.adBudget(s);
  open(`${title('Your marketing manager\u2019s view')}${b ? `<section class="pan"><p class="mut sm">Recommended ad budget</p><h2>${b.title}</h2><p style="margin-top:4px">${b.why}</p>${b.to !== adsCost() ? `<button class="sec" data-a="usebudget" data-id="${b.to}" style="margin-top:12px">Use ${kr(b.to)} a month</button>` : b.act === 'none' ? '' : `<p class="mut sm" style="margin-top:8px">This is your budget now.</p>`}</section>${b.figures.length ? `<section class="pan list">${b.figures.map(f => fig(f[0], f[1], '', '', f[2] ? 'sum' : '')).join('')}</section>` : ''}<h3>What the months show</h3>` : ''}<section class="pan list">${x.map(y => `<div class="row"><span class="t"><b class="fb">${y.t}</b><small>${y.sub}</small></span></div>`).join('') || '<div class="row"><span class="t">Nothing stands out<small>The ads did about what they usually do</small></span></div>'}</section>
    ${say('From the last three closed months. The manager judges by what has worked, and can be wrong when the market changes.')}<h3>Decisions</h3>${links(l)}${linkRows([{ a: 'detail', id: 'ads', icon: 'bars', t: 'Results from the ads', v: '' }])}`);
}
/* What the ads gave, month by month. The orders are a part of the pairs sold online, so everything adds up. */
/* The latest month beside the averages, in total and for each channel. */
function adAverages() {
  const all = adMonths(12).length, spans = [1, Math.min(3, all), all].filter((n, i, a) => n && a.indexOf(n) === i); if (spans.length < 2) return '';
  const sums = id => spans.map(n => [Ads.sum(adMonths(n), id), adMonths(n).length]), dash = (v, f) => (v === null ? '\u2013' : f(v)), one = v => v.toFixed(1);
  const tr = (name, list, f) => `<tr><th scope="row">${name}</th>${list.map(([t, n]) => `<td>${f(t, n)}</td>`).join('')}</tr>`;
  const table = T => `<section class="pan inv avg"><table><thead><tr><th scope="col"></th>${spans.map(n => `<th scope="col">${n === 1 ? mlabel(last().m) : `${n} months`}</th>`).join('')}</tr></thead><tbody>${tr('Sales per krona', T, t => dash(t.roas, one)) + tr('Orders a month', T, (t, n) => fmt(t.orders / n)) + tr('Cost per click', T, t => dash(t.cpc, v => one(v) + NB + 'kr')) + tr('Conversion', T, t => dash(t.rate, pctf)) + tr('Spend a month', T, (t, n) => short(t.spend / n))}</tbody></table></section>`;
  const ran = C.channels.filter(c => c.ctr && adMonths(all).some(x => x.ads.some(y => y.id === c.id && y.spend)));
  return `<h3>Latest month and averages</h3>${table(sums())}${ran.length > 1 ? ran.map(c => `<h3>${c.name}</h3>${table(sums(c.id))}`).join('') : ''}
    ${say('An average is all sales from the ads divided by all spend, so a large month counts more than a small one.')}`;
}
function adsSheet() {
  const h = s.history.slice(-12).filter(x => x.ads), line = (t, v, sub, c = '') => `<div class="row ${c}"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
  const pc = v => (v === null ? '\u2013' : pctf(v));
  open(`${title('Results from the ads')}${h.length ? `<section class="pan"><p class="mut sm" id="ad-t"></p><p class="val" id="ad-n" style="text-align:left"></p>${h.length > 1 ? '<div class="chart" id="ad-c"></div>' : ''}</section>${adAverages()}${dimRows()}<div id="ad-m" class="flat"></div>
    <h3>Month by month</h3><section class="pan inv"><table><thead><tr><th scope="col">Month</th><th scope="col">Spend</th><th scope="col">Clicks</th><th scope="col">Orders</th><th scope="col">Per krona</th></tr></thead><tbody>${h.map((x, i) => { const t = Ads.sum([x]); return `<tr data-a="stockm" data-id="${i}"><th scope="row"><button>${mlabel(x.m)}</button></th><td>${short(t.spend)}</td><td>${fmt(t.clicks)}</td><td>${fmt(t.orders)}</td><td>${t.roas === null ? '\u2013' : t.roas.toFixed(1)}</td></tr>`; }).reverse().join('')}</tbody></table></section>` : say('Clicks and orders are counted from the next month you close.')}
    ${say('An order counts as coming from an ad when a new customer clicked it and bought the same month. Ads also make more people know the brand, and that gives orders later without a click. Outdoor, events and PR only work that way. Email and displays bring more from those who already buy.')}<h3>Decisions</h3>${links(['channels', 'price', 'make'])}`);
  if (!h.length) return;
  const show = i => {
    const x = h[i], t = Ads.sum([x]), m = E.monthName(x.m), fresh = x.online - x.again, goods = x.sold ? -(x.pl.material + x.pl.making) / x.sold : 0, ship = x.online ? -x.pl.shipping / x.online : 0, left = Math.round(t.sales - t.orders * (goods + ship) - t.clickSpend), lost = x.adsWant - t.orders;
    slot('ad-n', t.roas === null ? '\u2013' : `${t.roas.toFixed(1)}<small>kr</small>`); slot('ad-t', `Sales for each krona of ads (ROAS), ${m}`);
    slot('ad-m', `<h3>${m}</h3><section class="pan list">${line('Ad spend', kr(t.spend), t.spend > t.clickSpend ? `${kr(t.clickSpend)} of it on ads that can be clicked` : '')}${line('Views', fmt(t.views))}${line('Clicks', fmt(t.clicks), t.clicks ? `${kr(t.cpc)} a click` : '')}${line('Orders from clicks', fmt(t.orders), t.clicks ? `${pc(t.rate)} of the clicks (conversion)${lost > 0 ? `. ${fmt(lost)} more wanted to buy, but the shelf was empty` : ''}` : '')}${line('Sales from the ads', kr(t.sales))}${t.clickSpend ? line('Left after shoes, delivery and ads', `<span class="${left < 0 ? 'neg' : ''}">${kr(left)}</span>`, 'Only the ads that can be clicked', 'sum') : ''}</section>
      <h3>New customers online</h3><section class="pan list">${line('Clicked an ad', fmt(t.orders))}${line('Found you without a click', fmt(fresh - t.orders))}${line('Together', fmt(fresh), fresh && x.pl.marketing ? `${kr(-x.pl.marketing / fresh)} of marketing for each` : '', 'sum')}</section>
      ${x.ads.length ? `<h3>By channel</h3><section class="pan list">${x.ads.map(y => { const z = Ads.sum([x], y.id); return line(C.channels.find(c => c.id === y.id).name, kr(z.spend), z.clicks ? `${fmt(z.clicks)} clicks, ${fmt(z.orders)} orders, ${perKr(z.roas)} in sales per krona` : y.more !== undefined ? `About ${fmt(y.more)} more pairs to those who already buy` : y.id === 'pr' ? 'Nobody can count what it gives' : `${z.views ? fmt(z.views) + ' views. ' : ''}Can\u2019t be clicked`); }).join('')}</section>` : ''}`);
    dlg.querySelectorAll('.inv tr[data-id]').forEach(e => e.classList.toggle('on', +e.dataset.id === i));
  };
  sheet.month = i => { show(+i); $('ad-t').scrollIntoView({ block: 'center', behavior: calmly() }); };
  const rest = () => { const l = adMonths(3), t = Ads.sum(l); slot('ad-n', t.roas === null ? '\u2013' : `${t.roas.toFixed(1)}<small>kr</small>`); slot('ad-t', `Sales for each krona of ads (ROAS), ${l.length > 1 ? `average of the last ${l.length} months` : E.monthName(last().m)}`); };
  if (h.length > 1) chart($('ad-c'), { type: 'bar', data: h.map(x => ({ x: mlabel(x.m), y: Ads.sum([x]).roas || 0 })), label: 'Sales for each krona of ads', axis: v => v.toFixed(1), onPick: i => { if (i !== null) show(i); } });
  show(h.length - 1); rest();
}
const calmly = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const DETAIL = {
  customers: () => customerSheet(),
  sold: () => trend('Pairs sold', h => h.sold, 'Online customers are served first, then shops. If stock runs out, sales are lost.'),
  grow: () => growSheet(), assets: () => assetsSheet(), cash: () => cashSheet(), bonus: () => bonusSheet(), supply: () => supplySheet(), volume: () => volumeSheet(), pricing: () => pricingSheet(), stock: () => stockSheet(), adtips: () => tipsSheet(), capital: () => capitalSheet(), ads: () => adsSheet(),
  use: () => trend(buys() ? 'Pairs ordered' : 'Pairs made', h => h.made, buys() ? `There is storage for ${fmt(E.storage(s))} pairs where you are now, and stock and new pairs have to fit together.` : `You can make ${fmt(E.capacity(s))} pairs a month, set by whichever is lower: ${s.lines} ${s.lines > 1 ? 'lines' : 'line'} (${fmt(s.lines * C.line.capacity)}) or ${s.workers} staff (${fmt(s.workers * E.output(s))}).${E.space(s) < E.makes(s) ? ` Now the storage is the limit, with room for ${fmt(E.space(s))} more.` : ''}`, 'bar', ['workers', 'lines', 'make']),
  brand: () => trend('Reputation', h => h.brand, 'Rises with good material, fair prices and community events. Falls with sales and missed deliveries. It lets you charge more. A new company starts at zero, and in the first year customers judge the shoe and the price instead.', 'line'),
};

/* ---------- Closing the month ---------- */
async function closeMonth() {
  if (busy) return; if (s.over) return ending();
  busy = $('view').inert = true; $('closed')?.remove(); const b = $('close'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  for (const id of ui.areas) Voice.hear(s, id);
  Ord.settle(s); Mail.answer(s); const before = s;
  const todo = J.jobs(before), ev = Price.even(s); s = E.step(s); last().said = { need: ev.need, left: Math.round(ev.left), fixed: ev.fixed }; Cri.check(s); Dm.pulse(s); Ord.rein(s); save(); lookAhead(); askReport(); ui.at = null; delete ui.pairs; delete ui.tp;
  b.firstChild.innerHTML = `<span style="display:flex;gap:8px;align-items:center">${ck()}<span>${E.monthName(before.month)} closed</span></span>`;
  requestAnimationFrame(() => requestAnimationFrame(() => b.querySelector('.ck')?.classList.add('on')));
  const wait = new Promise(r => setTimeout(r, calm ? 100 : 720)); weigh(before, todo); await wait;
  busy = $('view').inert = false; if (ordinary()) { draw(true); toTop(); closed(); goodbye(); } else result();
}
/* What each decision was worth is worked out a little at a time, so that the page doesn't stop. A new game or a later month in between makes no difference to what is written down. */
async function weigh(was, todo) {
  const base = {}, mark = () => JSON.stringify(s.history.find(h => h.m === was.month)?.cf), id = mark(); await new Promise(r => setTimeout(r, 120));
  for (const j of todo) { try { const v = j.part ? 0 : J.work(was, j, base); if (mark() !== id) return; J.keep(s, j, v); } catch { /* then it isn't known */ } await new Promise(r => setTimeout(r, 30)); }
  if (todo.length) save();
}
/* The monthly demand report is worked out beside the page. If it isn't ready when somebody opens it, it is made then. */
function askReport() {
  const kind = Dm.due(s); if (!kind || s.over) return; const me = s;
  try { const w = new Worker(new URL('./demand-worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { w.terminate(); if (s === me) { Dm.file(s, e.data); save(); } }; w.onerror = e => { e.preventDefault?.(); w.terminate(); }; w.postMessage({ s, kind }); } catch { /* then it is made when it is opened */ }
}
/* What opens by itself: an emergency meeting that the managers have called, once in a crisis, and a manager who retires and says goodbye. after: what comes when it is closed. */
function goodbye(after) { if (s.over) return after?.(); deliver(); const x = (s.mail || []).filter(y => y.k === 'bye' && y.m === s.month && !y.seen).reverse()[0]; if (!x && s.crisis?.auto && s.crisis.m === s.month && !s.crisis.seen) { s.crisis.seen = 1; save(); crisisSheet(); sheet.after = () => after?.(); return; } if (!x) return after?.(); x.seen = 1; mailSheet(x.id); sheet.after = () => goodbye(after); }
/* A month like any other: nothing opens, and the result is a tap away for a few seconds, and always in Reports. */
const ordinary = () => { const h = last(), a = Mk.all(h); return set.results !== 'always' && !s.over && s.history.length > 12 && s.month % 12 !== 0 && h.pl.net > 0 && !s.under && a.missed < a.want * 0.15 && !s.news?.bank; };
let fading = 0;
/* A short line above the tabs that goes away by itself. Tapping it opens more. */
function toast(title, sub, a) {
  $('closed')?.remove(); clearTimeout(fading);
  const b = document.createElement('button'); b.id = 'closed'; b.dataset.a = a; b.innerHTML = `<span class="t">${title}<small>${sub}</small></span>${ic('go', 'go')}`;
  $('dock').prepend(b); fading = setTimeout(() => { b.classList.add('bye'); setTimeout(() => b.remove(), 300); }, 6000);
}
/* Managers who left when the month closed, and who took over. */
const goneNow = () => (s.gone || []).filter(g => g.m === s.month && g.why !== 'owner').map(g => `${P.farewell(g)}${g.next ? `, ${g.next} takes over` : s.plan.managers[g.id] ? '' : ', the job is empty'}`);
function closed() { const h = last(), was = Dl.before(s.history, h).year, g = goneNow(); toast(g.length ? `${E.monthName(h.m)}, ${kr(h.pl.net)} profit` : E.monthName(h.m), g.length ? g[0] : `${kr(h.pl.net)} profit${was ? `, sales ${dl(h.pl.revenue, was.pl.revenue)}` : ''}`, 'lastresult'); }
function result(again) { // again: back from a statement, so nothing counts up and the page is where it was
  const h = last(), dc = h.b.cash - h.open.cash;
  const why = R.bridge(h).slice(1).filter(x => Math.sign(x[1]) === Math.sign(dc - h.pl.net)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  const line = (t, v, sub, to) => `<button class="row" data-a="figat" data-id="${to}"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span>${ic('go', 'go')}</button>`;
  const table = changeTable(h);
  open(`${title(E.monthName(h.m) + ' result', false)}
   <button class="pan tapn" data-a="figat" data-id="pl:net"><span class="mut sm">Net profit</span><span class="val ${h.pl.net < 0 ? 'neg' : ''}" id="count"></span>${ic('go', 'go')}</button>
   ${goneNow().map(t => `<section class="pan"><p>${t}.</p></section>`).join('')}${table}
   ${table && s.history.length > 12 ? '<details class="fd pan list"><summary class="row"><span class="t">More about the month</span>' + ic('go', 'go') + '</summary><div>' : ''}<section class="pan list">${table ? Mk.all(h).missed > 0 ? line('Orders you couldn\u2019t deliver', fmt(Mk.all(h).missed), whose(h) + (Pn.why(h)?.text || (h.can ? `You ${h.place && h.place !== 'factory' ? 'ordered' : 'made'} ${fmt(h.made)} pairs, and there was room for ${fmt(h.can)}` : '')), 'stock') : '' : line('Pairs sold', fmt(h.sold), h.missed > 0 ? `${fmt(h.missed)} more were wanted` : 'Everyone got their shoes', 'stock')}${B.expected(s, h.m) === null ? '' : `<button class="row" data-a="figat" data-id="estimate"><span class="t">Your estimate<small>${fmt(h.want)} were ordered</small></span><span class="a">${fmt(B.expected(s, h.m))}</span>${ic('go', 'go')}</button>`}${h.late && h.made ? line('Pairs from abroad', fmt(h.made), `To sell from ${E.monthName(h.m + 1)}`, 'stock') : ''}${h.again ? line('Returning customers', fmt(h.again), `Of ${fmt(h.online)} pairs sold online`, 'buyers') : ''}${table ? '' : line('Revenue', kr(h.pl.revenue), '', 'pl:revenue')}${line('Change in cash', signed(dc) + NB + 'kr', why && Math.abs(dc - h.pl.net) > 5000 ? R.because(why) : '', 'cf:change')}${table ? '' : line('Cash now', kr(h.b.cash), '', 'bs:cash')}${h.b.payables && h.place && h.place !== 'factory' ? line('Invoice from the supplier', kr(h.b.payables), `For ${fmt(h.made)} pairs, paid in ${E.monthName(h.m + 1)}`, 'bs:payables') : ''}</section>
   ${verdict(h)}
   ${h.said && h.said.need !== null && (Mk.all(h).sold >= h.said.need) !== (h.pl.pretax >= 0) ? missRows(h) : ''}
   ${h.notes.length ? say(h.notes.join('. ') + '.') : ''}${table && s.history.length > 12 ? '</div></details>' : ''}
   <button class="pri" data-a="next">${s.over ? 'Continue' : 'Start ' + E.monthName(s.month)}</button>${staffed().length && !s.over ? '<button class="sec" data-a="meeting" data-id="1">Call the monthly meeting</button>' : ''}`, () => { toTop(); if (s.over) ending(); else goodbye(() => { if (s.month % 12 === 0) yearReview(); }); });
  setNum($('count'), 'result', h.pl.net, 'bigSigned', again ? undefined : { from: 0 });
  if (again && ui.back_) { if (ui.back_.more) dlg.querySelectorAll('details.fd').forEach(x => { x.open = true; }); dlg.scrollTop = ui.back_.y; }
}
/* The calculation the company was started with, against what happened. */
function estimateSheet() {
  const e = s.estimate, h = s.history.filter(x => x.m < 12), n = e.online + e.shops, back = dlg.querySelector('[data-a=next]');
  const li = (t, v) => `<div class="row"><span class="t">${t}</span><span class="a">${v}</span></div>`, wanted = h.reduce((a, x) => a + x.want, 0), hoped = h.reduce((a, x) => a + B.expected(s, x.m), 0);
  open(`${title('Your estimate', !back)}<section class="pan list">${li('Pairs in an average month', fmt(n))}${li('Fixed costs a month', kr(e.fixed))}${li('Break-even price', kr(e.lowest))}${li('The price you set', kr(e.price))}</section>
    ${h.length ? `<h3>How it went</h3><div class="cols bcols"><span></span><span>Ordered</span><span>Estimate</span></div><section class="pan list">${h.slice().reverse().map(x => `<div class="row"><span class="t">${E.monthName(x.m)}<small>${kr(x.price)}${x.missed ? `, ${fmt(x.sold)} delivered` : ''}</small></span><span class="a">${fmt(x.want)}</span><span class="bd">${fmt(B.expected(s, x.m))}</span></div>`).join('')}<div class="row sum"><span class="t">Together</span><span class="a">${fmt(wanted)}</span><span class="bd">${fmt(hoped)}</span></div></section>` : ''}
    ${say('Busy months get more of the estimate than quiet ones, by the usual season.')}<button class="pri" data-a="${back ? 'back' : 'shut'}">${back ? 'Back' : 'Done'}</button>`);
}
const verdict = h => { const x = B.standing(s, h.m); return x ? `<section class="pan list" style="--in:54px"><div class="row">${ck(x.met === x.of ? 'on draw' : '')}<span class="t">Your targets<small>${x.met} of ${x.of} met so far this year</small></span></div></section>` : ''; };
function yearReview() {
  const x = s.reviews[s.reviews.length - 1]; if (!x) return;
  const final = s.month === E.RUN_MONTHS;
  open(`${title(`${E.fy(x.year)} review`, false)}
   <section class="pan"><p class="mut sm">Net profit for the year</p><p class="val ${x.net < 0 ? 'neg' : ''}" style="text-align:left" id="count"></p></section>
   <section class="pan list" style="--in:54px">${x.rows.map(y => `<div class="row">${ck(y.state === 'met' ? 'on draw' : '')}<span class="t">${y.name}<small>Target ${showT(y, y.want)}</small></span><span class="a">${chip(y)} ${showT(y, y.value)}</span></div>`).join('')}</section>
   ${s.bonus.last?.year === x.year && s.bonus.last.rows.length ? `<h3>Bonuses</h3><section class="pan list">${s.bonus.last.rows.map(bonusRow).join('')}<div class="row sum"><span class="t">Paid in January</span><span class="a">${kr(s.bonus.last.total)}</span></div></section>` : ''}
   ${final || !count(s.managers) && !s.workers && !s.reps ? '' : `<h3>Salaries</h3><section class="pan list">${fig('Raise from February', pctf(Pay.raise(s)), `The trade raises salaries by ${pctf(Pay.agreed(s))}. You can change yours in Plan during January`)}</section>`}
   ${say(`${x.met === x.of ? 'You met every target you set as owner.' : `${x.met} of ${x.of} targets were met.`}${final ? '' : Run.handles(s) ? ' The CEO has approved the new budget.' : E.has(s, 'cfo') ? ` Your CFO has a budget for ${E.fy(x.year + 1)}.` : ` The budget for ${E.fy(x.year + 1)} starts from this year\u2019s result. Change it to what you believe in.`}`)}
   <button class="pri" data-a="shut">${final ? 'Continue' : Run.handles(s) ? 'Done' : E.has(s, 'cfo') ? 'See your CFO\u2019s budget' : `Go to the ${E.fy(x.year + 1)} budget`}</button>${staffed().length ? '<button class="sec" data-a="meeting" data-id="12">Go through the year with your managers</button>' : ''}`, () => { if (final) ending(); else if (Run.handles(s)) toTop(); else if (E.has(s, 'cfo') && Prop.due(s)) proposalSheet(); else A.gobudget(); });
  setNum($('count'), 'review', x.net, 'bigSigned', { from: 0 });
}
/* After a bankruptcy: what stopped it, where the money went, what weighed most and what could have been seen. All of it has happened, so it is told in every mode. */
function twoLines(l) {
  const W = 320, H = 170, B = 22, vals = l.flatMap(x => [x.cash, x.equity, 0]), lo = Math.min(...vals), hi = Math.max(...vals), X = i => 4 + i / Math.max(1, l.length - 1) * (W - 60), Y = v => 10 + (hi - v) / Math.max(1, hi - lo) * (H - B - 20), path = k => l.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x[k]).toFixed(1)}`).join(''), end = l.at(-1);
  let a = Y(end.cash), b = Y(end.equity); if (Math.abs(a - b) < 15) { const mid = (a + b) / 2, s1 = a <= b ? -1 : 1; a = mid + s1 * 7.5; b = mid - s1 * 7.5; } const low = H - B - 4, over = Math.max(0, Math.max(a, b) - low); a -= over; b -= over;
  const name = i => (l[i].m < 0 ? 'Start' : `${mlabel(l[i].m)} ${E.calendar(l[i].m)}`);
  return `<svg class="cvs" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cash and equity from the start to the end. Cash ended at ${kr(end.cash)} and equity at ${kr(end.equity)}"><line x1="0" x2="${W - 52}" y1="${Y(0)}" y2="${Y(0)}" class="z"/><path d="${path('equity')}" class="eq"/><path d="${path('cash')}" class="ca"/><circle cx="${X(l.length - 1)}" cy="${Y(end.equity)}" r="4" class="eqd"/><circle cx="${X(l.length - 1)}" cy="${Y(end.cash)}" r="4" class="cad"/><text x="${W - 46}" y="${a + 4}" class="k">Cash</text><text x="${W - 46}" y="${b + 4}">Equity</text><text x="0" y="${H - 5}">${name(0)}</text><text x="${W - 52}" y="${H - 5}" text-anchor="end">${name(l.length - 1)}</text></svg>`;
}
function bankrupt() {
  const x = Ending.story(s), t = x.road;
  open(`${title('You went bankrupt')}
   <section class="pan"><p class="mut sm">${esc(s.name)}, ${E.monthName(x.m)} ${E.calendar(x.m)}</p><h2 style="margin-top:2px">${x.title}</h2><p style="margin-top:6px">${x.text}</p></section>
   <h3>Cash and equity</h3><section class="pan">${twoLines(x.curve)}<p class="mut sm" style="margin-top:8px">Cash is what the bills are paid with. Equity is what the company owns less what it owes. The line across is zero.</p></section>
   <h3>What weighed most</h3>${x.weights.length ? `<section class="pan list bk">${x.weights.map((w, i) => `<details class="fd"${i ? '' : ' open'}><summary class="row"><span class="t">${w.title}<small>From ${E.monthName(w.m)} ${E.calendar(w.m)}, about ${kr(Math.round(w.cost / 1000) * 1000)}</small></span>${ic('go', 'go')}</summary><div class="bkb"><p>${w.text}</p><p><b>What could have been done.</b> ${w.instead}</p></div></details>`).join('')}</section><p class="mut sm wnote">The sums are estimates from your own reports, and they overlap.</p>` : say('No single decision stands out. The reports show where the money went.')}
   <h3>Where the money went</h3><section class="pan list">${fig(t.from.m < 0 ? 'Cash at the start' : `Cash in ${E.monthName(t.from.m)} ${E.calendar(t.from.m)}`, kr(t.start), t.from.m < 0 ? '' : 'When there was most in the account')}${t.rows.map(([n, v]) => fig(n, kr(v))).join('')}${fig('Cash at the end', kr(t.end), '', '', 'sum')}</section>
   <h3>The signs</h3><section class="pan list">${x.signs.map(y => `<div class="row"><span class="t">${y.title}<small>${y.text}</small></span><span class="v">${y.m < 0 ? '' : `${mlabel(y.m)} ${E.calendar(y.m)}`}</span></div>`).join('')}</section>
   ${marketGo()}<button class="pri" data-a="again">Restart this company</button><button class="sec" data-a="restart">Start a new company</button><button class="sec" data-a="shut">Look at the reports</button>`);
}
/* What kind of market it was. Only when three years have passed or the company is bankrupt, and only when asked. The large change stays a secret for somebody who plays on, until they ask for that too. */
const runOver = () => Cl.own(s) && (s.over || s.finished), marketGo = () => runOver() ? `<section class="pan list icons">${row({ a: 'market', id: 'end', icon: 'globe', t: 'What kind of market it was', sub: 'What was different about it, and why' })}</section>` : '';
let seenFrom = 'end', spoil = '';
function marketSheet(from, all) {
  if (!runOver()) return; if (from) seenFrom = from; const c = s.climate; if (all === 'change') spoil = s.id || c.code; const m = Rv.market(c), x = Rv.change(c), play = !s.over, open_ = x && (x.moved || !play || spoil === (s.id || c.code)), li = y => fig(y.name, y.value, y.usual ? `Ordinarily ${y.usual}` : ''), at = x && (x.moved ? x.m : Math.max(x.m, s.month)), when = x && `${E.monthName(at)} ${E.calendar(at)}`;
  if (all === 'every') return open(`${title('Every figure')}${say('From the start, before the large change. A figure with + or \u2212 is compared with an ordinary market.')}${m.groups.map(g => `<h3>${g.name}</h3><section class="pan list">${g.rows.map(li).join('')}</section>`).join('')}<button class="pri" data-a="market">Back</button>`);
  open(`${title(play ? 'What kind of market it is' : 'What kind of market it was')}
   <section class="pan list">${m.strong.map(y => `<div class="row"><span class="t">${y.title}<small>${y.text}</small></span></div>`).join('')}</section>${say('These are tendencies. Some figures in your market can still have gone the other way.')}
   <h3>Furthest from ordinary</h3><section class="pan list">${m.far.map(li).join('')}${row({ a: 'market', id: 'every', t: 'Every figure', sub: 'Customers, competitors, costs and the rest' })}</section>
   ${x ? `<h3>The large change</h3>${open_ ? `<section class="pan list"><div class="row"><span class="t">${x.now[0]}<small>${x.moved ? `${when}. ` : play ? `Expected around ${when}. ` : `It would have come around ${when}. `}${x.now[1]}</small></span></div>${x.rows.map(y => fig(y.name, y.after, `Before ${y.before[0].toLowerCase()}${y.before.slice(1)}`)).join('')}</section>` : `<section class="pan list">${row({ a: 'market', id: 'change', t: 'It hasn\u2019t come yet', sub: 'Tap to see what it is. If you play on, it is more fun not to know' })}</section>`}` : ''}
   ${say(`Code ${c.code}. The same code gives the same market, so now you know what to expect from it.`)}<button class="pri" data-a="market" data-id="back">Back</button>`);
}
function ending() {
  if (s.over && last()) return bankrupt();
  const v = last().value, start = s.history[0].open.capital;
  const owes = s.cause === 'equity';
  open(`${title(s.over ? 'The bank has said stop' : 'Three years done')}
   <section class="pan"><p class="mut sm">${owes ? 'Equity when it ended' : s.over ? 'Cash when it ended' : 'Company value'}</p><p class="val ${s.over ? 'neg' : ''}" style="text-align:left">${fmt(owes ? E.equity(s) : s.over ? s.b.cash : v)}<small>kr</small></p></section>
   ${say(owes ? `The company has owed more than it owned for ${C.bank.under} months, and the bank doesn\u2019t believe that will change.` : s.over ? `The overdraft limit was ${kr(E.overdraft(s))}. ${last().pl.net > 0 ? 'The last month was profitable. The company ran out of cash, not of profit.' : 'The cash flow report shows where the money went.'}` : `You put in ${kr(start)}${s.paidOut ? ' ' : '. '}${s.paidOut ? `and took ${kr(s.paidOut)} in dividends. ` : ''}In ${E.fy(3)} you met ${s.reviews[s.reviews.length - 1].met} of ${s.reviews[s.reviews.length - 1].of} targets. ${last().market && Rs.market(s) ? `Your share of the market is ${pctf(shareNow())}, ${nth(last().market.rank)} in sales. ` : ''}You can carry on with the same company or start a new one.`)}
   ${s.over ? `<h3>What went wrong</h3><section class="pan list">${findingRows(s, 4, 6)}</section>` : ''}
   ${s.vision && !s.over ? `<h3>${Setup.progress(s).every(a => a.met) ? 'You reached your vision' : 'Your vision'}: ${Setup.vision(s).name.toLowerCase()}</h3><section class="pan list" style="--in:54px">${aimRows().replaceAll('class="ck on"', 'class="ck on draw"')}</section>` : ''}
   ${marketGo()}${s.over ? '' : '<button class="pri" data-a="shut">Carry on</button>'}<button class="${s.over ? 'pri' : 'sec'}" data-a="again">Restart this company</button><button class="sec" data-a="restart">Start a new company</button>${s.over ? '<button class="sec" data-a="shut">Look at the reports</button>' : ''}`);
}

/* ---------- Settings and start ---------- */
const helpNote = () => ({ learn: 'An advisor tells you what stands out and what you could do about it.', normal: 'The managers you hire give advice about their own area.', real: 'No advice or tips from the app. Those you hire can be wrong.' })[helped()] + ' The economy stays as it is.';
const tipsOn = () => set.tips && helped() !== 'real', tipsText = () => (helped() === 'real' ? 'Always off in Real world' : 'A short explanation the first time you open something. Turn them off and on to see them again');
function settings() {
  open(`${title('Settings')}
   <section class="pan list"><label class="row"><span>Company name</span><input type="text" id="name" maxlength="28" value="${esc(s.name)}" autocomplete="off"></label><label class="row"><span>Your name</span><input type="text" id="owner" maxlength="28" value="${esc(s.owner)}" placeholder="Owner" autocomplete="off"></label></section>
   <h3>After each closing</h3>${seg('set-results', [['news', 'When it matters'], ['always', 'Every month']], set.results || 'news', 'When the result is shown')}<p class="mut sm wnote">The result opens by itself after a loss, when orders couldn\u2019t be delivered and at the end of the year. Otherwise it is one tap away.</p>
   <h3>Appearance</h3>${seg('theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']], set.theme, 'Appearance')}
   <h3>Game</h3><section class="pan list"><div class="row"><span class="t">Economy<small>Chosen when the company started</small></span><span class="v">${E.LEVELS[s.level].name}</span></div><div class="row"><span class="t">Market${Cl.own(s) ? `<small>Anyone who starts a company with this code gets the same market.${runOver() ? '' : ' What it is like can be shown after three years, or after a bankruptcy.'}</small>` : ''}</span><span class="v"${Cl.own(s) ? ' style="user-select:all;-webkit-user-select:all"' : ''}>${Cl.own(s) ? s.climate.code : 'Ordinary'}</span></div>${runOver() ? row({ a: 'market', id: 'set', t: s.over ? 'What kind of market it was' : 'What kind of market it is' }) : ''}<div class="row"><span class="t">Three-year run</span><span class="v">${s.month < E.RUN_MONTHS ? `Month ${s.month + 1} of ${E.RUN_MONTHS}` : 'Done'}</span></div></section>
   <section class="pan list icons">${s.history.length ? row({ a: 'again', icon: 'again', t: 'Restart this company', sub: 'Same choices, from January 2027' }) : ''}${row({ a: 'restart', icon: 'plus', t: 'Start a new company', sub: 'Go through the setup again' })}${Keep.earlier().length ? row({ a: 'earlier', icon: 'doc', t: 'Earlier companies', sub: 'Open one you have played before' }) : ''}${row({ a: 'hello', icon: 'home', t: 'Welcome screen' })}</section>
   <section class="pan list icons">${s.history.length ? row({ a: 'file', icon: 'doc', t: 'Save the company as a file', sub: 'To keep it, move it or send it to somebody' }) : ''}${row({ a: 'openfile', icon: 'copy', t: 'Open a company from a file', sub: 'The one you have now is put aside' })}</section>
   <h3>Help</h3>${seg('help', Object.entries(Coach.MODES).map(([k, x]) => [k, x.name]), helped(), 'Help')}<p class="mut sm wnote" id="help-n">${helpNote()}</p><section class="pan list icons"><button class="row" role="switch" id="tips-sw" aria-checked="${tipsOn()}" data-a="tipson" ${helped() === 'real' ? 'disabled' : ''}><span class="tile">${ic('info')}</span><span class="t">Tips<small id="tips-n">${tipsText()}</small></span><span class="sw"></span></button>${row({ a: 'taketour', icon: 'go', t: 'Take the tour', sub: 'The four tabs in half a minute' })}</section>
   <h3>App</h3><section class="pan list icons" id="upd" aria-live="polite"></section>
   <p class="mut sm" style="text-align:center">Manager ${VERSION}. <span id="kept2">${savedText()}</span></p>`);
  paintUpdate();
}
/* Updates. ui.upd is the last answer; manager-update remembers which version a reload was meant to give. */
function paintUpdate() {
  if (!$('upd')) return; const u = ui.upd || {}, r = (icon, t, sub, a) => row({ a, icon, t, sub });
  let tried = null; try { tried = sessionStorage.getItem('manager-update'); if (tried && !U.newer(tried, VERSION)) { sessionStorage.removeItem('manager-update'); tried = null; } } catch { /* private mode */ }
  const stuck = tried && (u.state !== 'new' || u.version === tried);
  slot('upd', u.state === 'busy' ? r('again', 'Looking for a newer version', `You have ${VERSION}`)
    : stuck ? r('again', `Version ${esc(tried)} is out, but ${VERSION} opened again`, 'Close the page completely and open it from the link. Your company is saved', 'check')
    : u.state === 'new' ? r('again', `Update to version ${esc(u.version)}`, `${u.news ? esc(U.brief(u.news)).replace(/([^.!?\u2026])$/, '$1.') + ' ' : ''}Your company is kept`, 'update')
    : u.state === 'same' ? r('check', 'You have the latest version', `Version ${VERSION}. Tap to look again`, 'check')
    : u.state === 'unknown' ? r('again', 'Could not look for a newer version', `You have ${VERSION}. Check your connection and tap to try again`, 'check')
    : r('again', 'Check for update', `You have version ${VERSION}`, 'check'));
}
async function lookForUpdate() { if (ui.upd?.state === 'busy') return; try { sessionStorage.removeItem('manager-update'); } catch { /* private mode */ } ui.upd = { state: 'busy' }; paintUpdate(); const [x] = await Promise.all([U.check(VERSION), new Promise(r => setTimeout(r, 500))]); ui.upd = x; paintUpdate(); }
function update() { save(); try { sessionStorage.setItem('manager-update', ui.upd.version); } catch { /* private mode */ } ui.upd = { state: 'busy' }; paintUpdate(); Keep.refresh(); }
/* ---------- Welcome and restart ---------- */
const clock = at => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
// Said on Home too, but only in the preview: there the company is kept online, and that can fail
const keptText = () => { const c = Keep.cloud; return c.state === 'none' ? '' : c.state === 'wait' ? 'Connecting to the online copy of your company' : c.state === 'on' ? (c.at ? `Saved online at ${clock(c.at)}, ${whenOf(c.month)}` : 'Your company is saved online when you play') : c.state === 'fail' ? 'The last changes aren\u2019t saved online yet. Trying again' : 'Nothing can be saved online here, so this company may be gone when you close the preview. The website keeps yours'; };
const savedText = () => Keep.cloud.state !== 'none' ? `${keptText()}. The website keeps its own company.`.replace('keeps yours. The website keeps its own company.', 'keeps its own.') : Keep.lost() ? 'This browser doesn\u2019t let the app save, so your company is gone when you close the page.' : 'Saved in this browser. A Home Screen icon, another browser and the preview keep their own company.';
const whenOf = m => `${E.monthName(m)} ${E.calendar(m)}`;
/* The company as a file. It leaves the device only if the player sends it. */
const fileName = () => `${(s.name.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'company')}-${E.calendar(s.month)}-${String(s.month % 12 + 1).padStart(2, '0')}.json`.toLowerCase();
function fileSheet() {
  open(`${title('The company as a file')}<section class="pan"><p>The file holds everything in ${esc(s.name)}: every month, every decision, the emails and the names you have written. With it somebody can open the same company and see what happened.</p><p class="mut sm" style="margin-top:8px">It is made here and saved where you choose. The app doesn\u2019t send it anywhere. Only you can do that.</p></section><section class="pan list">${fig('File', fileName())}${fig('Size', `${(JSON.stringify(s).length / 1e6).toFixed(1)} MB`)}</section><button class="pri" data-a="filego">Save or send the file</button><button class="sec" style="margin-top:10px" data-a="shut">Not now</button>`);
}
async function fileGo() {
  const text = JSON.stringify(s), file = new File([text], fileName(), { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return shut(); } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('The file is saved');
}
function fileOpen() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { const f = i.files[0]; if (!f) return; const x = Keep.open(await f.text()); if (x.state !== 'ok') return open(`${title('It can\u2019t be opened')}${say(x.state === 'newer' ? 'It was saved by a later version of the app. Get the latest version and try again.' : 'This doesn\u2019t look like a company from this app.')}<button class="pri" data-a="shut">Done</button>`); Keep.aside(); x.s.begun = true; stored = 'ok'; show(x.s); }; i.click();
}
function earlierSheet() {
  const l = Keep.others(s);
  open(`${title('Earlier companies')}${l.length ? `<section class="pan list icons">${l.map(x => row({ a: 'bring', id: x.key, icon: 'store', t: esc(x.name), sub: `${whenOf(x.month)}. ${x.online ? 'Saved online' : 'Put aside'} ${new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` })).join('')}</section>` : ''}${say(l.length ? `Tap one to go on with it. The company you have now is put here instead.${Keep.cloud.state === 'on' ? '' : ' The latest five are kept.'}` : 'There are none yet. A company you replace is kept here.')}<button class="pri" data-a="shut">Done</button>`);
}
// What the welcome screen says when a company is there but can't be opened by this version, or is kept in the preview
const foundText = () => stored === 'newer' ? `<section class="pan"><h2>Your company is safe</h2><p class="mut" style="margin-top:4px">The browser opened an older version of the app than the one you played last, and it can\u2019t read the company. Get the latest version to go on.</p></section>` : stored === 'broken' ? '<section class="pan"><h2>Your company couldn\u2019t be opened</h2><p class="mut" style="margin-top:4px">It is still kept in this browser. Get the latest version and try again.</p></section>'
  : online ? `<section class="pan"><h2>${esc(online.s.name)}</h2><p class="mut" style="margin-top:4px">Saved online, in ${whenOf(online.s.month)}.</p></section>` : looking ? '<section class="pan"><h2>Looking for your company</h2><p class="mut" style="margin-top:4px">If you have played here before, it is saved online. This can take a few seconds.</p></section>' : '';
const foundGo = () => stored === 'newer' || stored === 'broken' ? '<button class="pri" data-a="latest">Get the latest version</button>' : online ? `<button class="${s.begun ? 'sec' : 'pri'}" data-a="online">Continue with ${esc(online.s.name)}${s.begun ? `, ${whenOf(online.s.month)}` : ''}</button>` : '';
const NEWS = [['doc', 'Three linked reports', 'Every choice shows up in the income statement, balance sheet and cash flow.'], ['target', 'Your own targets', 'Choose a vision, set a budget and decide what margins you require.'], ['store', 'Four competitors', 'They run their own companies. You can read their yearly reports.']];
function welcome(show) {
  const e = $('welcome'), on = s.begun, m = last()?.market;
  e.innerHTML = `<div class="wl"><div class="brand"><span class="mark">${ic('bars')}</span><h1 id="wl-t" tabindex="-1">${on ? 'Welcome back' : 'Manager'}</h1><p class="mut">${on ? esc(s.owner ? `Good to see you, ${s.owner}.` : 'Your company is where you left it.') : 'Run your own company, one month at a time.'}</p></div>
    ${on ? `<section class="pan"><h2>${esc(s.name)}</h2><p class="mut sm" style="margin:2px 0 14px">${s.over ? 'Ended in' : ''} ${E.monthName(s.over ? s.month - 1 : s.month)} ${E.calendar(s.over ? s.month - 1 : s.month)}${Setup.vision(s) ? ` \u00b7 ${Setup.vision(s).name}` : ''}</p>${strip([['Cash', num('wl-cash', s.b.cash, 'short')], ['Company value', num('wl-val', last()?.value ?? E.valuation(s), 'short')], m && Rs.market(s) ? ['Market share', shareIn(shareNow())] : ['Solidity', num('wl-sol', E.solidity(s.b), 'pct')]])}</section>`
    : foundText() || `<div class="feat">${NEWS.map(x => `<div><span class="tile">${ic(x[0])}</span><p><b>${x[1]}</b><span class="mut">${x[2]}</span></p></div>`).join('')}</div>`}
    <div class="go">${on ? `<button class="pri" data-a="enter">${s.over ? 'See how it ended' : 'Continue'}</button>${s.history.length ? '<button class="sec" data-a="again">Restart this company</button>' : ''}<button class="sec" data-a="restart">Start a new company</button>` : ''}${foundGo()}${on ? '' : `<button class="${foundText() ? 'sec' : 'pri'}" data-a="restart">Create ${foundText() ? 'a new' : 'your'} company</button>`}${Keep.others(online && !s.begun ? { ...online.s, begun: true } : s).length ? '<button class="sec" data-a="earlier">Earlier companies</button>' : ''}<p class="mut sm" id="kept3">${savedText()}</p></div></div>`;
  if (show) { e.hidden = false; e.classList.remove('out'); e.scrollTop = 0; for (const x of document.querySelectorAll('header,main,#dock')) x.inert = true; $('wl-t').focus({ preventScroll: true }); pin(); }
}
function enter() {
  const e = $('welcome'); if (e.hidden) return; for (const x of document.querySelectorAll('header,main,#dock')) x.inert = false;
  e.classList.add('out'); pin(); setTimeout(() => { if (e.classList.contains('out')) { e.hidden = true; e.innerHTML = ''; } }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420);
}
function launch(game) { Keep.aside(); if (online) { Keep.aside(online.text); online = null; } stored = 'ok'; Keep.load(); show(game); }
function show(game) { s = game; s.begun = true; Object.assign(ui, { at: null, undo: null, budget: 'follow', page: 'aims', rank: 'share', seen: {}, areas: new Set() }); tab = 'home'; save(); enter(); shut(); draw(true); toTop(); greet(); }
/* A company that already existed when the player came in: what there is to take over, from its own books. */
function takeover() {
  const y = s.history.slice(-12), sum = k => y.reduce((a, h) => a + h.pl[k], 0), who = C.managers.filter(x => E.has(s, x.id)), team = [s.workers && `${s.workers} in production`, s.reps && `${s.reps} in sales`].filter(Boolean).join(', ');
  open(`${title(`You take over ${esc(s.name)}`)}${say(`It is ${E.monthName(s.month)} ${E.calendar(s.month)}. From now on every decision is yours.`)}
    <h3>The last twelve months</h3><section class="pan list">${fig('Revenue', kr(sum('revenue')))}${fig('Net profit', kr(sum('net')))}</section>
    <h3>Today</h3><section class="pan list">${fig('Cash', kr(s.b.cash))}${fig('Loan', kr(s.b.loan))}${fig('Premises', E.placeOf(s).name, s.lines ? `${s.lines} production ${s.lines > 1 ? 'lines' : 'line'}` : 'You buy finished pairs from a supplier')}${team ? fig('Staff', s.workers + s.reps, team) : ''}${fig('Managers', who.length || 'None', who.map(x => E.role(s, x.id).name).join(', '))}</section>
    ${say('Reports has every month since the start. The managers decide nothing on their own unless you give them free rein.')}<button class="pri" data-a="shut">Go to the company</button>`, greet);
}
function againSheet() {
  const n = s.history.length, k = s.setup, name = x => Setup.pickOf(k, x).name;
  open(`${title('Restart this company?')}<section class="pan"><p>${esc(s.name)} goes back to ${E.dated(0)}. The ${n > 1 ? `${n} months` : 'month'} you have played, your budget and your targets are replaced. You find them under Earlier companies in Settings.</p></section>
    <h3>You start with the same choices</h3><section class="pan list">${[...(Setup.vision(s) ? [['Vision', Setup.vision(s).name]] : []), ...(k ? [['Beginning', name('place')], ['Strategy', name('position')], ...(k.place === 'home' ? [] : [['Sales', name('sales')], ['Financing', name('money')]]), ...(s.estimate ? [['First budget', `${fmt(s.estimate.online + s.estimate.shops)} pairs at ${kr(s.estimate.price)}`]] : [])] : []), ['Difficulty', E.LEVELS[s.level].name]].map(x => `<div class="row"><span class="t">${x[0]}</span><span class="v">${x[1]}</span></div>`).join('')}</section>
    ${say('In the same market, customers and costs are what you have learned. Offers, news and what the competitors do will still be different.')}
    <button class="pri" data-a="doagain">Restart in the same market</button><button class="sec" data-a="doagain" data-id="new">Restart in a new market</button><button class="sec" data-a="shut">Cancel</button>`);
}
/* Setting up a company, one question at a time. w holds the answers until the company is created. */
let w = null;
const STEPS = [
  { t: 'Your company', sub: () => s.history.length ? `${esc(s.name)} and its ${s.history.length} ${s.history.length > 1 ? 'months are' : 'month is'} kept under Earlier companies in Settings.` : 'You run a sneaker company one month at a time. Four short steps and you are open.' },
  { k: 'vision', t: 'What is your vision?', sub: () => 'This is what you want the company to be after three years. It sets your first targets.', list: () => Setup.VISIONS },
  { k: 'position', t: 'How will you compete?', sub: () => 'This decides the quality, what a pair costs you and what customers expect.', list: () => C.setup.position },
  { t: 'Cost and price', sub: () => w.months ? 'What a pair cost and what you asked for it in the first January. The company runs from there until you take over.' : `What a pair costs you${w.place === 'home' ? '' : ' to make'}, and what you ask for it.`, view: () => priceStep() },
];
const setupOf = () => ({ place: w.place, vision: w.vision, position: w.position, sales: w.sales, money: w.money, start: w.start });
const draft = () => E.newGame({ seed: 1, level: w.level, name: w.name || C.defaultName, owner: w.owner, setup: setupOf(), climate: climateOf() });
/* Which market the new company starts in. A new one is drawn once, so that the costs shown on the way are the ones it gets. */
const MARKETS = [['new', 'New', 'Other customers, competitors and costs than last time. You find out what they are like as you go: from your orders, the prices in the shops, the yearly reports and the news.'], ['same', 'Ordinary', 'The market the game is explained with. A good place to learn.'], ['code', 'From a code', 'The same market as somebody else. You find the code of yours in Settings.']];
const climateOf = () => { if (w.market === 'same') return Cl.ordinary(); const c = w.market === 'code' ? Cl.read(w.code) : (w.fresh ||= Cl.any()); return c ? (w.climate?.code === c ? w.climate : w.climate = Cl.make(c)) : Cl.ordinary(); };
const marketOk = () => { if (w.i === 0) $('w-next').disabled = w.market === 'code' && !Cl.read(w.code); };
const codeRow = () => w.market === 'code' ? `<label class="fld"><span>Market code</span><input type="text" id="mcode" maxlength="9" value="${esc(w.code)}" placeholder="Six letters and digits" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>` : '';
function start() { w = { i: 0, market: s.history.length || Keep.earlier().length ? 'new' : 'same', climate: null, code: '', name: s.history.length ? '' : s.name, owner: s.owner || '', level: s.history.length ? s.level : 'normal', vision: null, ...Setup.DEFAULT, place: 'home', months: 0, own: {}, start: {} }; wizard(); }
const suits = (k, id) => Setup.VISIONS.find(v => v.id === w.vision)?.suits[k] === id;
const option = (st, x) => { const tip = st.k !== 'vision' && suits(st.k, x.id); return `<button class="opt" role="radio" aria-checked="${w[st.k] === x.id}" data-a="wpick" data-id="${st.k}" data-v="${x.id}"><span class="tile">${ic(x.icon)}</span><span class="t"><b>${x.name}</b><small>${x.note}</small>${x.risk ? `<em class="rk">${x.risk} risk</em>` : ''}${tip ? '<em>Suits your vision</em>' : ''}</span>${ck()}</button>`; };
const strip = list => `<div class="est"${list.length === 1 ? ' style="grid-template-columns:1fr"' : list.length === 2 ? ' style="grid-template-columns:auto auto"' : ''}>${list.map(x => `<span>${x[0]}</span>`).join('')}${list.map(x => `<b>${x[1]}</b>`).join('')}</div>`;
// What the choice on this step leads to
const stageOf = () => Further.STAGES.find(x => x.id === w.months);
function wizFacts() {
  const k = STEPS[w.i].k; if (!k) return '';
  if (k === 'vision') { const v = Setup.VISIONS.find(x => x.id === w.vision); return v ? `<div class="terms">${[['Risk', v.risk], ['Return', v.gain], ['Cash flow', v.cash]].map(x => `<span>${x[0]}</span><b>${x[1]}</b>`).join('')}</div><p class="mut sm" style="margin-top:14px">In three years</p>${v.aims.map(a => `<p class="aim">${ic('flag')}${a.name}</p>`).join('')}` : '<p class="mut sm">Pick one to see what it means in three years.</p>'; }
  const d = draft();
  return strip([[w.place === 'home' ? 'Per pair' : 'Material', num('w-cost', E.materialCost(d), 'kr')], ['Delivery', num('w-del', S.choice(d, 'delivery').cost, 'kr')], ['Reputation in time', num('w-rep', E.quality(d).target)]]);
}
/* The last step: what a pair costs to make, the price, and the start. No estimates here; the break-even sum is in Budget. */
const wline = (t, v, sub, c = '') => `<div class="row ${c}"><span class="t">${t}${sub ? `<small>${sub}</small>` : ''}</span><span class="a">${v}</span></div>`;
const cnt = (k, v, name) => `<span class="cnt"><button class="round" data-a="wadd" data-id="${k}" data-v="-1" aria-label="Fewer, ${name}">${ic('minus')}</button><b id="c-${k}" aria-live="polite">${v}</b><button class="round" data-a="wadd" data-id="${k}" data-v="1" aria-label="More, ${name}">${ic('plus')}</button></span>`;
const staffTime = d => (E.capacity(d) ? d.workers * Pay.worker(d) / E.capacity(d) : 0);
const LIMIT = { workers: [0, 16], lines: [1, 4] };
const MORE = [['sales', 'Where you sell', { online: 'Online', both: 'Both', shops: 'Shops' }], ['money', 'How you pay for it', { own: 'Own money', mix: 'Mixed', bank: 'Loan' }]];
const books = () => 'The figure is the rent a month.';
const here2 = d => E.placeOf(d).admin;
function priceStep() {
  const d = draft(), all = M.known(d).map(v => v.price), near = all.length ? `The other shoes in the shops cost ${kr(Math.min(...all))} to ${kr(Math.max(...all))}. ` : '';
  return `<section class="pan list" id="w-pair" aria-live="polite">${pairCost(d)}</section>
    <h3>Your price</h3><section class="pan"><p class="val" id="w-pv"></p><input type="range" data-w="price" id="w-price" aria-label="Your price" min="${C.price.min}" max="${C.price.max}" step="${C.price.step}" value="${d.plan.price}"><div class="ends"><span>${kr(C.price.min)}</span><span>${kr(E.topPrice(s))}</span></div></section>
    <section class="pan" id="w-res" aria-live="polite"></section>
    ${say(`${near}You can change the price at any time, and the customers answer.`)}
    <details class="more"${ui.more ? ' open' : ''}><summary><span class="t">More choices<small id="w-more"></small></span>${ic('go', 'go')}</summary><div class="gridgap">
      ${E.buys(d) ? '' : `<h3>Production</h3><section class="pan list"><div class="row"><span class="t">Production lines<small id="w-lines"></small></span>${cnt('lines', d.lines, 'production lines')}</div><div class="row"><span class="t">Production staff<small id="w-staff"></small></span>${cnt('workers', d.workers, 'production staff')}</div></section>`}
      ${(E.buys(d) ? [] : MORE).map(([k, t, names]) => `<h3>${t}</h3>${seg('w-' + k, C.setup[k].map(x => [x.id, names[x.id]]), w[k], t)}<p class="mut sm wnote" id="w-n-${k}"></p>`).join('')}
      <section class="pan" id="w-sum">${wizNumbers(d)}</section></div></details>`;
}
const pairCost = d => { if (E.buys(d)) { const ship = S.choice(d, 'delivery').cost; return `${wline('From the supplier abroad', num('w-mat', E.materialCost(d), 'kr'), 'Freight and customs included. The invoice is due after 30 days')}${wline('Delivery to the customer', num('w-time', ship, 'kr'))}${wline('Cost of a pair', num('w-made', E.materialCost(d) + ship, 'kr'), '', 'sum')}`; } const cap = E.capacity(d); return `${wline('Material', num('w-mat', E.materialCost(d), 'kr'), C.qualities.find(q => q.id === d.plan.quality).note)}${wline('Staff time', cap ? num('w-time', staffTime(d), 'kr') : '\u2013', `${kr(d.workers * Pay.worker(d))} a month \u00f7 ${fmt(cap)} pairs`)}${wline('Cost to make a pair', cap ? num('w-made', E.materialCost(d) + staffTime(d), 'kr') : '\u2013', '', 'sum')}`; };
function paintPrice() {
  if (!$('w-pv')) return;
  const d = draft(), p = d.plan.price, i = $('w-price'), cap = E.capacity(d), made = E.materialCost(d) + staffTime(d), ship = S.choice(d, 'delivery').cost, shop = Math.round(p * C.wholesaleShare), pick = k => Setup.pickOf(setupOf(), k);
  i.value = p; slot('w-pv', `${fmt(p)}<small>kr</small>`); i.style.setProperty('--p', (p - i.min) / (i.max - i.min) * 100 + '%'); i.setAttribute('aria-valuetext', kr(p));
  slot('w-pair', pairCost(d));
  if (E.buys(d)) slot('w-res', `${strip([['Left on a pair', num('w-l-on', p - made - ship, 'kr')]])}<p class="mut sm" style="margin-top:10px">It has to cover ${kr(here2(d))} a month for bookkeeping and systems, and any marketing. You take no salary the first year.</p>`);
  else slot('w-res', cap ? `${strip([['Left on a pair online', num('w-l-on', p - made - ship, 'kr')], ...(w.sales === 'online' ? [] : [['Left on a pair to shops', num('w-l-sh', shop - made, 'kr')]])])}<p class="mut sm" style="margin-top:10px">Online you pay ${kr(ship)} for delivery.${w.sales === 'online' ? '' : ` Shops pay ${kr(shop)} a pair.`} What is left has to cover rent, wages for others, marketing and interest.</p>` : '<p class="mut">Nobody works in production, so no shoes are made.</p>');
  if (E.buys(d)) slot('w-more', `${modeOf().name}, ${kr(d.b.cash)} to start with`); else slot('w-more', `${pick('sales').name}, ${pick('money').name.toLowerCase()}, ${modeOf().name.toLowerCase()} mode. You can leave this as it is`);
  slot('w-staff', `${kr(d.workers * Pay.worker(d))} a month. ${d.workers} of ${d.lines * C.line.seats} places filled. Together they can make ${fmt(Math.min(d.lines * C.line.capacity, d.workers * E.output(d)))} pairs`); slot('w-lines', `${C.line.seats} places each. Room for ${fmt(d.lines * C.line.capacity)} pairs. One more costs ${kr(E.lineCost(s))} and ${kr(E.lineRent(s))} a month in rent`);
  slot('c-workers', d.workers); slot('c-lines', d.lines); slot('w-sum', wizNumbers(d));
  for (const [k] of MORE) slot('w-n-' + k, pick(k).note + (suits(k, w[k]) ? ' Suits your vision.' : ''));
  for (const id of ['w-pair', 'w-res', 'w-sum']) roll($(id));
}
const wizNumbers = d => `${strip([['Cash', num('w-cash', d.b.cash)], ['Loan', num('w-loan', d.b.loan)], ['Pairs a month', num('w-can', E.capacity(d))]])}
  <p class="mut sm" style="margin-top:10px">${w.months ? 'This is what the company had in the first January.' : `The shelves are empty, so you ${E.buys(d) ? 'order' : 'make'} the first pairs in January.`} The bank stops at an overdraft of ${kr(E.overdraft(d))}.</p>`;
/* Break-even, in Budget: the player's own count of pairs against today's costs. It starts from what was sold in the last months. */
const clampTo = (x, a, b) => Math.min(b, Math.max(a, x));
function evenSheet() {
  const h = s.history.slice(-3), avg = k => h.length ? Math.round(h.reduce((a, x) => a + x[k], 0) / h.length) : 0, q = { online: avg('online') }; if (s.place !== 'home' && (s.retailers >= 1 || s.reps || avg('wholesale'))) q.shops = avg('wholesale');
  const top = Math.max(1500, Math.ceil(Math.max(...Object.values(q)) * 1.5 / 500) * 500);
  open(`${toolTop('goal')}<p class="mut">What does a pair have to cost to cover everything, and leave what you want? ${h.length ? `It starts from what you sold on average ${h.length > 1 ? `in the last ${h.length} months` : `in ${E.monthName(h[0].m)}`}.` : 'You have not sold anything yet, so try some numbers.'}</p>
    ${Object.keys(q).map(k => { const t = k === 'online' ? 'Pairs sold online' : 'Pairs sold to shops'; return `<section class="pan"><div class="top"><span class="t">${t}</span><b id="q-n-${k}"></b></div><input type="range" data-q="${k}" id="q-${k}" aria-label="${t}, pairs a month" min="0" max="${top}" step="1" value="${q[k]}"></section>`; }).join('')}
    <h3>What you require</h3>${seg('q-kind', [['margin', 'Profit margin'], ['unit', 'Contribution']], 'margin', 'What you require')}<section class="pan"><div class="top"><span class="t" id="q-want-t"></span><b id="q-want-n"></b></div><input type="range" data-q="want" id="q-want" aria-label="What you require" min="0" max="50" step="1" value="0"></section>
    <section class="pan" id="q-res" aria-live="polite"></section><div id="q-set"></div>
    <h3>Costs in a month</h3><section class="pan list" id="q-sum"></section>
    <h3>Costs and sales</h3><section class="pan"><p class="mut sm" id="q-ct"></p><div class="chart" id="q-c"></div></section>${say('The space between Fixed and Total is the variable costs. Sales at your price today cross Total at the break-even point. Goal is sales at the price you would need. Drag to see another volume.')}
    <h3>At your price today</h3><section class="pan" id="q-now"></section>
    <button class="pri" id="q-use" data-a="usesales">Use as sales in the budget</button>${say('An average month, with the costs and price you have today. It becomes your sales budget only if you say so.')}`);
  sheet.q = q; sheet.need = { kind: 'margin', margin: clampTo(Math.round(s.want.l3 || 10), 0, 50), unit: Math.max(50, Math.round((W.left(s) ?? s.plan.price * 0.3) / 10) * 10) }; paintEven();
}
function paintEven() {
  const q = sheet?.q; if (!q) return; const x = Setup.calc(s, q.online, q.shops || 0), y = Setup.at(x, s.plan.price);
  for (const k in q) { const i = $('q-' + k); i.style.setProperty('--p', q[k] / i.max * 100 + '%'); slot('q-n-' + k, fmt(q[k])); }
  const n = sheet.need, unit = n.kind === 'unit', want = n[n.kind], i = $('q-want'), most = unit ? Math.max(1000, Math.ceil(want / 500) * 500) : 50; i.max = most; i.step = unit ? 10 : 1; i.value = want; i.style.setProperty('--p', want / most * 100 + '%');
  slot('q-want-t', unit ? 'Contribution per pair' : 'Profit before tax, share of sales'); slot('q-want-n', unit ? kr(want) : want + '%'); i.setAttribute('aria-valuetext', unit ? kr(want) : want + '%');
  const need = Setup.priceFor(x, n.kind, want), z = need && Setup.at(x, need), variable = x.cover - x.fixed, each = v => (x.pairs ? kr(Math.round(v / x.pairs)) : '\u2013'), to = need && Math.min(E.topPrice(s), Math.ceil(need / C.price.step) * C.price.step), shops = x.shops ? ` Shops pay ${Math.round(C.wholesaleShare * 100)}% of it.` : '';
  slot('q-res', !x.pairs ? '<p class="mut">Move the slider for pairs first. The fixed costs have to be shared by somebody.</p>' : `${strip([['Price you need', num('q-need', need, 'kr')], ['Only covers costs', num('q-low', x.lowest, 'kr')]])}<p class="mut sm" style="margin-top:10px">${x.shops ? '' : unit ? `${kr(Math.round(variable / x.pairs))} variable + ${kr(want)} contribution.` : `(${kr(Math.round(variable / x.pairs))} variable + ${kr(Math.round(x.fixed / x.pairs))} fixed) \u00f7 (1 \u2212 ${want}%).`} It leaves ${kr(z.profit)} a month before tax${unit ? `, a margin of ${pctf(z.revenue ? z.profit / z.revenue * 100 : 0)}` : `, and each pair contributes ${kr(Math.round(z.left))}`}.${unit ? ` The fixed costs are ${kr(Math.round(x.fixed / x.pairs))} a pair.` : ''}${shops}</p>`);
  slot('q-set', !x.pairs ? '' : need > E.topPrice(s) ? say(`That is more than ${kr(E.topPrice(s))}, the highest price you can set. Sell more pairs, lower the costs or require less.`) : to === s.plan.price ? say('That is your price today.') : `<button class="sec" data-a="evenprice" data-id="${to}">Set the price to ${kr(to)}</button>`);
  const cost = (t, v, sub, c) => wline(t, `${fmt(Math.round(v))}<small>${each(v)} a pair</small>`, sub, c);
  slot('q-sum', `${cost('Fixed costs', x.fixed, 'The same however many you sell')}${cost('Variable costs', variable, 'Follow every pair')}${wline(buys() ? 'From the supplier' : 'Material', fmt(x.pairs * x.material), `${fmt(x.pairs)} pairs \u00d7 ${kr(x.material)}`, 'part')}${x.online ? wline('Delivery', fmt(x.online * x.ship), `${fmt(x.online)} online \u00d7 ${kr(x.ship)}`, 'part') : ''}${cost('Total costs', x.cover, '', 'sum')}`);
  slot('q-now', x.pairs ? `${strip([['Profit before tax', num('q-pro', y.profit, 'kr')], ['Break-even', y.even ? num('q-even', y.even) + '<small> pairs</small>' : '\u2013']])}<p class="mut sm" style="margin-top:10px">${y.even ? `At ${kr(s.plan.price)} the contribution per pair is ${kr(y.left)} on average, and ${fmt(y.even)} of them cover the fixed costs.${y.revenue ? ` The margin is ${pctf(y.profit / y.revenue * 100)}.` : ''}` : `At ${kr(s.plan.price)} the contribution per pair is negative, so no number of pairs covers the fixed costs.`}</p>` : '<p class="mut">Nothing sold, so the fixed costs are the loss.</p>');
  const el = $('q-c'), per = x.pairs ? variable / x.pairs : x.material + x.ship, rev = p => (x.pairs ? Setup.at(x, p).revenue / x.pairs : p), end = Math.max(20, Math.ceil(Math.max(x.pairs * 1.6, (y.even || 0) * 1.25 < x.pairs * 4 ? (y.even || 0) * 1.25 : 0) / 10) * 10), sales = v => v * rev(s.plan.price), total = v => x.fixed + v * per;
  curves(el, { from: 0, to: end, at: Math.min(end, x.pairs), top: Math.max(sales(end), total(end), need ? end * rev(need) : 0, 1) * 1.02, right: 50, label: `Fixed costs ${kr(x.fixed)}, total costs ${kr(Math.round(total(x.pairs)))} and sales ${kr(Math.round(sales(x.pairs)))} at ${fmt(x.pairs)} pairs a month`,
    list: [{ name: 'Sales', of: sales, c: 'accent' }, { name: 'Total', of: total, c: 'ink' }, { name: 'Fixed', of: () => x.fixed, c: 'mute' }, ...(need ? [{ name: 'Goal', of: v => v * rev(need), c: 'accent', dash: true }] : [])],
    onPick: v => { const k = Math.round(v ?? x.pairs); slot('q-ct', `${fmt(k)} pairs: sales ${fmt(Math.round(sales(k)))}, fixed ${fmt(x.fixed)}, variable ${fmt(Math.round(k * per))}, left ${fmt(Math.round(sales(k) - total(k)))} kr`); } });
  roll($('q-res')); roll($('q-now')); $('q-use').disabled = !x.pairs;
}
const modeOf = () => Coach.MODES[Coach.byLevel(w.level)];
function wizard(dir = 0) {
  const st = STEPS[w.i], end = w.i === STEPS.length - 1, need = st.k === 'vision' && !w.vision;
  const body = w.i === 0 ? `<label class="fld"><span>Company name</span><input type="text" id="newname" maxlength="28" value="${esc(w.name)}" placeholder="${C.defaultName}" autocomplete="off"></label>
      <label class="fld"><span>Your name</span><input type="text" id="newowner" maxlength="28" value="${esc(w.owner)}" placeholder="Shown at the top of the organisation" autocomplete="off"></label>
      <h3>How do you want to play?</h3>${seg('level', Object.values(Coach.MODES).map(x => [x.level, x.name]), w.level, 'How do you want to play?')}<p class="mut sm wnote" id="w-mode">${modeOf().note}</p>
      <h3>How do you start?</h3><div class="opts" role="radiogroup" aria-label="How do you start?">${C.setup.place.map(x => option({ k: 'place' }, x)).join('')}</div>
      <h3>When do you take over?</h3>${seg('months', Further.STAGES.map(x => [String(x.id), x.name]), String(w.months), 'When do you take over?')}<p class="mut sm wnote" id="w-stage">${stageOf().note}</p>
      <h3>Which market?</h3>${seg('market', MARKETS.map(x => x.slice(0, 2)), w.market, 'Which market?')}<p class="mut sm wnote" id="w-market">${MARKETS.find(x => x[0] === w.market)[2]}</p><div id="w-code">${codeRow()}</div>`
    : st.view ? st.view() : `<div class="opts" role="radiogroup" aria-label="${st.t}">${st.list().map(x => option(st, x)).join('')}</div><section class="pan" id="w-facts" aria-live="polite">${wizFacts()}</section>`;
  const html = `<div class="wbar" role="img" aria-label="Step ${w.i + 1} of ${STEPS.length}">${STEPS.map((_, i) => `<i class="${i <= w.i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="wstep ${dir > 0 ? 'fwd' : dir < 0 ? 'bwd' : ''}"><div class="top"><h2 id="sheet-title" tabindex="-1">${st.t}</h2><button class="round" data-a="shut" aria-label="Cancel">${ic('x')}</button></div><p class="mut">${st.sub()}</p>${body}</div>
    <div class="wfoot">${w.i ? `<button class="round" data-a="wgo" data-id="${w.i - 1}" aria-label="Back">${ic('back')}</button>` : ''}<button class="pri" id="w-next" data-a="${end ? 'begin' : 'wgo'}" data-id="${w.i + 1}" ${need ? 'disabled' : ''}>${end ? (w.months ? `Take over in ${E.dated(w.months)}` : 'Start in January') : 'Next'}</button></div>`;
  const old = dlg.querySelectorAll('.wbar .on').length;
  open(html); sheet.wiz = true; dlg.classList.add('wiz');
  paintPrice(); marketOk();
  if (dir) { const b = dlg.querySelectorAll('.wbar i')[Math.max(old, w.i + 1) - 1]; if (dir > 0 && b) b.classList.add('new'); }
}
function theme() { const d = document.documentElement; if (set.theme === 'auto') d.removeAttribute('data-theme'); else d.dataset.theme = set.theme; }

/* ---------- Actions: one listener, one table ---------- */
const A = {
  tour: id => { if (id === 'end') { tour(-1); tab = 'home'; draw(true); toTop(); } else tour(+id); }, tipok: (id, _, el) => { set.seen[id] = true; keepSet(); el.closest('.tip').remove(); },
  tipson: (_, __, el) => { set.tips = !set.tips; if (set.tips) set.seen = {}; keepSet(); el.setAttribute('aria-checked', set.tips); }, taketour: () => { shut(); tour(0); },
  backto: () => { const f = ui.from; delete ui.from; tab = f.tab; draw(true); scrollTo(0, f.y); },
  foldcosts: () => { set.costs = set.costs ? '' : 'shut'; keepSet(); const p = document.querySelector('.prod'); p.classList.toggle('on', !set.costs); p.querySelector('.chead').setAttribute('aria-expanded', !set.costs); },
  foldtrend: () => { set.chart = ui.peek || !set.chart ? 'shut' : ''; delete ui.peek; keepSet(); draw(); drawTrend(); },
  tab: (id) => { if (busy) return; delete ui.from; delete ui.peek; if (touring >= 0) return tour(Guide.TOUR.findIndex(x => x[0] === id)); const same = tab === id; tab = id; draw(!same); scrollTo({ top: 0, behavior: same ? 'smooth' : 'auto' }); },
  check: () => lookForUpdate(), update: () => update(),
  settings, edit, restart: () => start(), shut, next: shut, close: closeMonth,
  stockm: i => sheet?.month?.(i), detail: id => DETAIL[id](), area: id => openArea(id),
  goarea: id => { openArea(id, true); $('area-' + id).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  why: () => open(`${title('Why cash and profit differ')}${bridgeList(last())}${say(`${E.monthName(last().m)} ${E.calendar(last().m)}. Profit counts sales and costs when they happen. Cash moves when they are paid.`)}`),
  figat: id => figureAt(id), stepback: () => sheet?.after?.(),
  line: k => { const from = sheet?.stmt, y = dlg.scrollTop; A.lineof(k); if (from && sheet) backTo(() => statementSheet(...from, y)); },
  lineof: k => { if (k === 'equipment' && ui.report === 'bs' && s.lineAssets.length) return assetsSheet(); if (s.history.length && !inGroup()) return lineSheet(k); const txt = R.textOf(k); if (!s.history.length) return open(`${title(R.nameOf(k))}${say(txt)}`); const d = ui.report === 'pl' && ['gross', 'contribution', 'ebitda', 'ebit', 'pretax', 'net'].includes(k) ? reportData() : null, m = d?.h.pl.revenue ? ` The margin was ${pctf(share(d.h.pl[k], d.h.pl.revenue))} of sales (${d.when}).` : ''; trend(R.nameOf(k), h => R.valueOf(R.withYear(h, ledger()), k), txt + m, ui.report === 'bs' || k === 'open' || k === 'close' ? 'line' : 'bar'); },
  at: d => { ui.at = Math.max(0, Math.min(s.history.length - 1, (ui.at ?? s.history.length - 1) + +d)); draw(); },
  boss: id => { ui.how = 'job'; bossSheet(id); }, fire: id => { ui.how = 'job'; fireSheet(id); }, auto: () => autoSheet(),
  helper: k => { ui.how = 'job'; helperSheet(k); }, helperon: (k, v) => { s.plan[k] = v === '1' && (!s[k] && ui.how === 'temp' ? 'temp' : true); changed(); helperSheet(k); }, team: id => { if (s.plan.team === id) delete s.plan.team; else s.plan.team = id; stay(() => dealSheet(id)); },
  hire: (id, i) => { s.people.picks[id] = asked(P.candidates(s, id)[+i]); s.plan.managers[id] = true; changed(); bossSheet(id); }, employboss: id => { const p = who(id); if (p.emp) delete p.emp; else p.emp = 1; changed(); stay(() => (HELPER[id] ? helperSheet(id) : bossSheet(id))); },
  heir: (id, i) => { P.succeed(s, id, i === undefined || i === '' ? null : P.candidates(s, id)[+i]); changed(); stay(() => bossSheet(id)); },
  unhire: id => { delete s.people.picks[id]; s.plan.managers[id] = E.has(s, id); changed(); bossSheet(id); },
  fireyes: id => { delete s.people.picks[id]; s.plan.managers[id] = false; changed(); bossSheet(id); }, unfire: id => { s.plan.managers[id] = true; changed(); bossSheet(id); },
  lastresult: () => { $('closed')?.remove(); result(); },
  asks: id => { const a = s.people.asks ||= {}; if (a[id]) delete a[id]; else a[id] = true; Ord.answer(s); changed(); stay(() => bossSheet(id)); },
  rein: id => { const r = s.people.rein; if (id === 'ceo') { if (r.ceo === undefined) { Run.start(s); Ord.answer(s); } else { Run.stop(s); delete r.ceo; } changed(); stay(() => bossSheet(id)); return; } if (r[id] === undefined) { P.allow(s, id); if (id === 'marketing') P.allow(s, id, Math.max(r[id], Math.round(adsCost() * 1.5 / 10000) * 10000)); } else delete r[id]; save(); const y = dlg.scrollTop; bossSheet(id); dlg.scrollTop = y; draw(); },
  autoyes: i => { Ord.yes(s, +i); changed(); autoSheet(); draw(); }, autoback: (i, v) => { Ord.back(s, +i); changed(); if (v) meetingSheet(+v); else autoSheet(); draw(); }, gohire: () => { tab = 'plan'; draw(true); [...document.querySelectorAll('main h3')].find(e => e.textContent === 'Managers')?.scrollIntoView({ block: 'start' }); },
  target: id => targetSheet(id), dept: id => deptSheet(id), owner: () => ownerSheet(),
  whatif: () => whatSheet(), years: () => yearsSheet(), heldsheet: () => heldSheet(), goahead: () => { ui.budget = 'ahead'; ui.report = 'budget'; tab = 'money'; draw(true); shut(); toTop(); }, togap: () => { leave(); ui.budget = 'follow'; ui.report = 'budget'; ui.span = 'year'; ui.at = null; tab = 'money'; draw(true); shut(); toTop(); },
  whatuse: () => { const x = sheet?.what; if (!x) return; s.plan.price = x.price; if (x.ads !== Ads.total(s.plan.ads)) Ads.budget(s, x.ads); if (x.lines) { s.plan.lines = (s.plan.lines || 0) + x.lines; s.plan.workers += x.lines * C.line.seats; } changed(); draw(); shut(); },
  gobudget: () => { $('closed')?.remove(); leave(); ui.budget = 'set'; ui.report = 'budget'; tab = 'money'; draw(true); shut(); toTop(); },
  want: k => budgetEdit(k, true), line2: k => budgetEdit(k), level: id => levelSheet(id),
  refill: () => { const y = E.yearOf(s.month); ui.undo = structuredClone(s.budgets[y]); B.newBudget(s); save(); draw(); },
  undo: () => { s.budgets[ui.undo.year] = ui.undo; ui.undo = null; save(); draw(); },
  offer: (_, __, el) => { const o = s.offer; if (!s.accepted) o.was = s.plan.make; s.accepted = !s.accepted; el.setAttribute('aria-checked', s.accepted);
    if (s.plan.follow) s.plan.make = E.followed(s); else if (!s.accepted) { if (s.plan.make === o.set) s.plan.make = o.was; } else if (o.min) s.plan.make = Math.max(s.plan.make, o.min);
    E.cleanPlan(s); if (s.accepted) o.set = s.plan.make; changed(); },
  chef: (i, n) => { Ord.follow(s, +i); changed(); draw(); const y = dlg.scrollTop; meetingSheet(n); dlg.scrollTop = y; }, mad: () => madSheet(), madat: who => madSheet(who), calm: who => { const n = sheet?.meet || 1; Ord.undo(s, who || null); save(); changed(); draw(); if (who) return shut(); meetingSheet(n); },
  closes: () => { const was = up() && dlg.querySelector('h1,h2')?.textContent === 'How many to sell'; closesSheet(); if (was) backTo(() => planPart('all')); },
  planpart: id => { const was = up() && { 'How many to sell': 'all', 'What a pair costs': 'pair' }[dlg.querySelector('h1,h2')?.textContent]; planPart(id); if (was && id !== was) backTo(() => planPart(was)); },
  vary: id => { varySheet(); backTo(() => id === 'vary' ? costSheet('vary') : A.tool('costs')); }, costpart: id => { const from = up() && { 'Fixed cost': 'fixed', 'This month\u2019s pairs': 'vary', 'What a pair costs': 'pair', 'What a pair brings in': 'gets', 'How many to sell': 'all', 'Earlier closes': 'past' }[dlg.querySelector('h1,h2')?.textContent]; if (from) { costSheet(id); return backTo(() => from === 'past' ? closesSheet() : planPart(from)); } const all = up() && dlg.querySelector('h1,h2')?.textContent === PARTS.all[0]; costSheet(id); if (all && id !== 'all') backTo(() => costSheet('all')); }, costline: (id, e) => { const k = e?.dataset?.v || 'fixed'; if (id === 'odd') return; statementSheet('pl', id); backTo(() => costSheet(k)); }, crisis: () => fromInbox(crisisSheet), crisiscall: () => crisisCall(), crisisall: () => { Cri.all(s); changed(); draw(); stay(crisisSheet); }, crisisyes: i => { const x = s.crisis.rows[+i]; if (x.no) delete x.no; else Cri.yes(s, +i); changed(); draw(); stay(crisisSheet); }, crisisno: i => { Cri.no(s, +i); changed(); draw(); stay(crisisSheet); },
  mailmeet: id => fromMail(id, (x, who) => (who && !['all', 'ceo'].includes(who) ? aboutSheet(x, who) : meetingSheet(1))), mailmad: id => fromMail(id, (x, who) => madSheet(['all', 'ceo'].includes(who) ? null : who)),
  budgetedit: k => { edit(k); sheet.after = proposalSheet; }, proposal: () => proposalSheet(), budgetno: () => refuseSheet(),
  budgetwhy: id => { s.asked = { m: s.month, notes: [...notesNow(), id] }; save(); proposalSheet(); },
  budgetyes: () => { Prop.answer(s, 'yes', notesNow()); decided('follow'); }, budgetown: () => { Prop.answer(s, 'own', notesNow()); decided('set'); }, budgetkeep: () => { Prop.answer(s, 'no'); s.asked = null; save(); shut(); draw(); },
  stores: () => storesSheet(), store: id => storeSheet(id), storeask: id => { Sh.contact(s, id); stay(() => storeSheet(id)); }, storeout: id => { Sh.give(s, id); stay(() => storeSheet(id)); },
  runsw: (k, _, el) => { const x = s.people.run; x[k] = !x[k]; el.setAttribute('aria-checked', x[k]); changed(); },
  storeby: (_, __, el) => { const b = s.stores ||= { list: {} }; b.by = !b.by; el.setAttribute('aria-checked', b.by); changed(); },
  bidsw: (k, _, el) => { sheet.bid[k] = !sheet.bid[k]; el.setAttribute('aria-checked', sheet.bid[k]); paintBid(); }, bidend: id => { Sh.leave(s, id); changed(); storeSheet(id); },
  bidgo: (id, v) => { const n = Sh.info(id).name; if (v === 'yes') Sh.agree(s, id, Sh.at(s, id).offer); else Sh.propose(s, id, sheet.bid); sheet.wide = !!dlg.querySelector('details.fd[open]'); const at = Sh.at(s, id); if (at.at !== 'talk') sheet = { after: sheet.after }; changed(); storeSheet(id, at.at === 'deal' ? `You have an agreement with ${n}. The first pairs go out this month.` : ''); },
  markets: () => marketsSheet(), country: id => countrySheet(id), farmarket: id => { ui.land = id; ui.page = 'market'; tab = 'strategy'; shut(); draw(true); toTop(); },
  projects: () => projectsSheet(), results: () => resultsSheet(), found: id => foundSheet(id), labpick: (k, v) => { Lab.pick(s, k); stay(() => (v === 'back' ? edit('research') : projectsSheet())); }, labauto: () => { const l = s.lab ||= { run: [], done: [], gains: [], tries: {}, team: 0, auto: true }; l.auto = !l.auto; stay(() => edit('research')); },
  study: (kind, id) => { Rs.toggle(s, kind, id); stay(() => (kind === 'tear' ? A.rival(id) : edit('rivalwatch'))); },
  trybuy: (p, n) => { s.plan.price = +p; if (n !== '') { s.plan.follow = false; s.plan.make = +n; } changed(); }, tool: k => { if (!up()) { delete ui.tp; delete ui.pairs; } toolSheet(k); }, account: () => accountSheet(), worth: () => worthSheet(), inbox: () => { delete ui.mail; inboxSheet(); }, mailread: () => { Mail.readAll(s); save(); inboxSheet(); mailSeen(); }, mailaway: () => { ui.mail = { m: s.month, ids: Mail.tidy(s) }; save(); inboxSheet(); mailSeen(); }, mailback: () => { $('closed')?.remove(); if (ui.mail) Mail.put(s, ui.mail.ids); delete ui.mail; save(); inboxSheet(); mailSeen(); }, archive: () => { delete ui.mail; archiveSheet(); },
  raise: id => raiseAll(id), askyes: (id, k, el) => answerMail(id, k, el.dataset.from, 'yes'), askno: (id, k, el) => answerMail(id, k, el.dataset.from, 'no'), askundo: (id, k, el) => answerMail(id, k, el.dataset.from, 'undo'),
  shoeplan: q => { const x = shoePlan(q); if (!x) return; if (ui.shoe?.m !== s.month) ui.shoe = { m: s.month, keep: structuredClone(s.plan) }; Ch.apply(s, x); }, shoeundo: () => { if (ui.shoe?.m === s.month) Object.assign(s.plan, structuredClone(ui.shoe.keep)); delete ui.shoe; },
  mailput: (id, away) => { Mail.put(s, [id], !!away); if (away) ui.mail = { m: s.month, ids: [id] }; else delete ui.mail; save(); if (away) { shut(); return toast('Email archived', 'Undo', 'mailback'); } inboxSheet(); mailSeen(); }, mail: id => { mailSheet(id); mailSeen(); }, mailsee: (id, i) => { const y = Mail.find(s, id)?.list[+i]?.l; if (!y) return; shut(); A[y[1]](y[2]); }, mailgo: (id, i) => { const m = Mail.find(s, id), y = m?.l[+i]; if (!y) return; if (m.plan && m.m !== s.month) { shut(); return shoeSheet(m.plan.quality, { x: m.plan, m: m.m }); } shut(); A[y[1]](y[2], y[3]); },
  demand: i => { ui.dm = i === '' ? Dm.reports(s).length - 1 : +i; ui.dmq = ui.dmp = null; demandSheet(); }, dmkind: k => { ui.dmkind = k; again(demandSheet); }, dmprice: p => { ui.dmp = +p; again(demandSheet); },
  dmeach: () => { Dm.subscribe(s, Dm.standing(s) ? null : ui.dmev || Dm.KINDS[1]); changed(); draw(); again(demandSheet); },
  dmorder: () => { Dm.order(s, ui.dmkind); ui.dm = Dm.reports(s).length - 1; ui.dmq = ui.dmp = null; changed(); draw(); demandSheet(); },
  companies: () => companiesSheet(), deal: id => { delete ui.stake; ui.owns = s.plan.buy === id || (!De.held(s, id) && De.idea(s)?.id === id) ? 'merge' : 'part'; dealSheet(id); }, ownpays: (id, _, el) => { const v = De.find(s, id); if (v.pays) delete v.pays; else v.pays = 1; el.setAttribute('aria-checked', !!v.pays); save(); },
  stake: id => { const to = stakeTo(id), on = s.plan.stake?.id === id && s.plan.stake.to === to; if (on) delete s.plan.stake; else { if (s.plan.buy === id) s.plan.buy = null; s.plan.stake = { id, to }; } ui.stake = { id, to }; changed(); draw(); paintStake(); }, lendstake: id => { const v = De.find(s, id), lack = Sa.price(s, v, stakeTo(id)) + De.planned(s) - s.b.cash - s.plan.loan; if (lack > 0) s.plan.loan += Math.ceil(lack / 10000) * 10000; if (s.plan.stake?.id === id) delete s.plan.stake; A.stake(id); },
  buyco: id => { s.plan.buy = s.plan.buy === id ? null : id; if (s.plan.buy && s.plan.stake?.id === id) delete s.plan.stake; stay(() => dealSheet(id)); },
  lendco: id => { const v = De.find(s, id), lack = De.rest(s, v) + De.joining(v) - s.b.cash - s.plan.loan; if (lack > 0) s.plan.loan += Math.ceil(lack / 10000) * 10000; E.cleanPlan(s); s.plan.buy = id; stay(() => dealSheet(id)); },
  openland: id => { s.plan.enter = s.plan.enter === id ? null : id; stay(() => countrySheet(id)); },
  lend: id => { const lack = Mk.entry(s, id) - s.b.cash - s.plan.loan; if (lack > 0) s.plan.loan += Math.ceil(lack / 10000) * 10000; E.cleanPlan(s); s.plan.enter = id; stay(() => countrySheet(id)); },
  leave: (id, _, el) => { s.plan.exit = s.plan.exit === id ? null : id; el.setAttribute('aria-checked', s.plan.exit === id); changed(); }, landswap: id => { ui.swap = id; stay(() => landSheet(id)); }, land: id => { ui.how = 'job'; delete ui.swap; landSheet(id); }, policy: () => policySheet(), landhire: (id, i) => { const c = asked(Ld.candidates(s, id)[+i]); if (Mk.get(s, id)) Ld.hire(s, id, c); else s.plan.chief = { ...c, id }; changed(); if (Mk.get(s, id)) landSheet(id); else countrySheet(id); }, landout: id => { Mk.get(s, id).out = true; changed(); landSheet(id); }, landkeep: id => { const mk = Mk.get(s, id); delete mk.out; delete mk.next; changed(); landSheet(id); }, landemp: id => { const p = Mk.get(s, id).boss; if (p.emp) delete p.emp; else p.emp = 1; changed(); stay(() => landSheet(id)); },
  agent: (id, _, el) => { const mk = Mk.get(s, id); mk.agent = !mk.agent; if (mk.boss) (mk.boss.rest ??= {}).agent = s.month + 3; el.setAttribute('aria-checked', mk.agent); changed(); },
  shoe: q => (q === madeNow() && Ch.age(s) !== null ? shiftSheet() : shoeSheet(q)), shift: () => shiftSheet(), shiftdo: () => { const r = Ch.rest(s); if (!r) return; Ord.track(s, () => Ch.apply(s, r.x)); ui.shifted = s.month; changed(); stay(shiftSheet); }, shoedo: q => { const x = shoePlan(q); if (!x) return; if (ui.shoe?.m !== s.month) ui.shoe = { m: s.month, keep: structuredClone(s.plan) }; Ch.apply(s, x); changed(); stay(() => shoeSheet(q)); }, shoeback: q => { if (ui.shoe?.m === s.month) Object.assign(s.plan, structuredClone(ui.shoe.keep)); delete ui.shoe; changed(); stay(() => shoeSheet(q)); },
  advice: () => adviceSheet(), alone: () => aloneSheet(), economy: () => abroad(shownLand(), economySheet), evenprice: p => { s.plan.price = +p; changed(); paintEven(); }, useprice: p => { s.plan.price = +p; changed(); pricingSheet(); }, usebudget: v => { Ads.budget(s, +v); changed(); tipsSheet(); },
  seg: (id, v, el) => {
    const g = el.parentNode, b = [...g.children]; g.style.setProperty('--i', b.indexOf(el)); b.forEach(x => x.setAttribute('aria-pressed', x === el));
    if (id === 'theme') { set.theme = v; keepSet(); theme(); } else if (id === 'help') { s.help = v; save(); slot('help-n', helpNote()); slot('tips-n', tipsText()); $('tips-sw').disabled = v === 'real'; $('tips-sw').setAttribute('aria-checked', tipsOn()); draw(); } else if (id === 'q-kind') { sheet.need.kind = v; paintEven(); } else if (id === 'months') { w.months = +v; slot('w-stage', stageOf().note); } else if (id === 'market') { w.market = v; slot('w-market', MARKETS.find(x => x[0] === v)[2]); slot('w-code', codeRow()); marketOk(); $('mcode')?.scrollIntoView({ block: 'center', behavior: calmly() }); } else if (id === 'level') { w.level = v; slot('w-mode', modeOf().note); paintPrice(); }
    else if (id === 'w-sales' || id === 'w-money') { w[id.slice(2)] = v; w.own[id.slice(2)] = true; paintPrice(); }
    else if (id === 'annual') { ui.annual = v; turn(id, () => { if (sheet?.annual) A.annual(sheet.annual); }); }
    else if (id === 'dmev') { ui.dmev = v; if (Dm.standing(s)) { s.plan.panel = v; changed(); } turn(id, () => { if (sheet?.demand) demandSheet(); }); }
    else if (id === 'dmview' || id === 'dmq') { ui[id] = v; turn(id, () => { if (sheet?.demand) demandSheet(); }); }
    else if (id.startsWith('bid-')) { sheet.bid[id.slice(4)] = +v; paintBid(); }
    else if (id === 'owns') { ui.owns = v; turn(id, () => { if (sheet?.deal) dealSheet(sheet.deal); }); }
    else if (id === 'show' || id === 'long') { ui[id] = v; drawTrend(); }
    else if (id === 'ahead') { ui.ahead = v; drawAhead(); } else if (id === 'held') { ui.ahead = v; turn(id, heldSheet); } else if (id === 'years') { ui.ahead = v; turn(id, yearsSheet); } else if (id === 'whatk') { ui.ahead = v; paintWhat(); }
    else if (id === 'how') { ui.how = v; turn(id, () => { if (sheet?.boss) bossSheet(sheet.boss); else if (sheet?.helper) helperSheet(sheet.helper); else if (sheet?.fire) fireSheet(sheet.fire); else if (sheet?.land) landSheet(sheet.land); }); }
    else if (id.startsWith('pol_')) { s.strategy.policy = { ...Ld.policy(s), [id.slice(4)]: +v }; changed(); }
    else if (id === 'runkeep' || id === 'runloan') { s.people.run[id.slice(3)] = +v; changed(); }
    else if (id === 'labmoney') { s.lab ||= { run: [], done: [], gains: [], tries: {}, team: 0, auto: true }; s.lab.budget = +v; changed(); stay(() => edit('research')); }
    else if (id === 'labteam') { s.plan.rdteam = +v; changed(); stay(() => edit('research')); }
    else if (id === 'runcalm') { s.people.calm = v === 'calm'; Ord.answer(s); changed(); stay(() => bossSheet('ceo')); }
    else if (id === 'set-results') { set.results = v; store.set('manager-settings', set); }
    else if (id === 'vwho') { ui.who = v; turn(id, () => { if (sheet?.volume) volumeSheet(); }); }
    else if (id === 'vback') { ui.back = v; turn(id, () => { if (sheet?.volume) volumeSheet(); }); }
    else if (id === 'chart') { ui.chart = v; setTimeout(() => { if (sheet?.tool) { drawTool(); paintTool(); } }, 0); }
    else if (id === 'tool') turn(id, () => toolSheet(v));
    else if (id === 'mspan') turn(id, () => { if (sheet?.meet) meetingSheet(v); });
    else if (id === 'h-promo') { s.plan.promo = v; changed(); }
    else if (id === 'hero') { ui.hero = v; if (s.history.length > 1) drawHero(); else heroText(); }
    else { ui[{ mode: 'budget', org: 'page' }[id] || id] = v; setTimeout(() => draw(), 240); }
  },
  pick: (key, v, el) => {
    if (key in s.strategy) { s.strategy[key] = key === 'insure' ? v === 'yes' : v; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); return changed(); }
    if (key === 'managers') return bossSheet(v); // who to hire, or who to let go, is chosen there
    else if (key === 'source') { if (v === 'own') { if (!ownNext()) Object.assign(s.plan, { place: 'factory', fill: buys() ? s.plan.supplier || 'agent' : s.plan.fill, lines: buys() ? Math.max(1, s.plan.lines) : 0, workers: buys() ? s.plan.workers : s.plan.workers || s.workers }); } else { s.plan.supplier = v; if (ownNext()) Object.assign(s.plan, { place: buys() ? s.place : 'depot', lines: 0, workers: 0 }); } E.cleanPlan(s); if (sheet?.key === 'source') edit('source'); else draw(); }
    else if (key === 'watch') { s.plan.watch = +v; return stay(() => edit('rivalwatch')); }
    else if (key === 'fill') { if (v === 'no') delete s.plan.fill; else s.plan.fill = v; if (s.plan.follow) s.plan.make = E.followed(s); E.cleanPlan(s); if (sheet?.key === 'fill') edit('fill'); else draw(); }
    else if (key === 'drop') { s.plan.drop = v; if (s.plan.follow) s.plan.make = E.followed(s); if (sheet?.key === 'drop') edit('drop'); else draw(); }
    else if (key === 'place') { Object.assign(s.plan, { place: v, lines: v !== 'factory' ? 0 : buys() ? Math.max(1, s.plan.lines) : 0, workers: v !== 'factory' ? 0 : buys() ? s.plan.workers : s.plan.workers || s.workers }); E.cleanPlan(s); if (sheet?.key === 'place') edit('place'); else draw(); }
    else if (key === 'quality' && Ch.by(Coach.coached(s)) && s.history.length >= 3) { pickShoe(v); if (sheet?.key === 'quality') return stay(() => edit('quality')); draw(); }
    else { s.plan[key] = v; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); }
    changed();
  },
  lineask: who => { lineAnswer(who); $('ln-a').scrollIntoView({ block: 'nearest', behavior: calmly() }); },
  explain: (_, __, el) => { const on = el.getAttribute('aria-expanded') !== 'true'; el.setAttribute('aria-expanded', on); el.nextElementSibling.hidden = !on; },
  bonusall: (_, __, el) => { s.strategy.bonusAll = !s.strategy.bonusAll; el.setAttribute('aria-checked', s.strategy.bonusAll); changed(); },
  adsby: () => { s.plan.adsBy = !s.plan.adsBy; if (s.plan.adsBy) { s.plan.adTotal = Math.min(adTop(), Ads.total(s.plan.ads)); s.plan.ads = Ads.divide(s, s.plan.adTotal); } changed(); if (up()) edit('channels'); draw(); },
  adadd: id => { adOpen.add(id); const c = Ads.find(id); s.plan.ads[id] = Math.min(Ads.top(c, s), Math.max(c.step, Math.round(Ads.usual(c, s) / (c.per ? 1 : 2) / c.step) * c.step)); if (up()) stay(() => edit('channels')); else { changed(); draw(); } },
  camp: id => { Ord.KEYS['camp_' + id].put(s, !s.plan.camps?.[id]); stay(() => edit('camps')); },
  ownposts: (_, __, el) => { s.plan.ads.own = s.plan.ads.own ? 0 : 1; el.setAttribute('aria-checked', !!s.plan.ads.own); changed(); },
  model: (_, __, el) => { s.plan.model = !s.plan.model; el.setAttribute('aria-checked', s.plan.model); changed(); },
  growdo: () => { const g = Adv.growth(Coach.coached(s)); if (!g?.next) return; Adv.take(s, g); changed(); shut(); },
  fill: () => { s.plan.workers = E.crew(s); changed(); },
  nudge: (key, v) => { if (key === 'workers') delete s.plan.cut; if (key === 'lines') s.plan.lines += +v; else St.resize(s, key, s.plan[key] + +v); leaveIt(key); changed(); }, employ: (key, v) => { if (key === 'workers') { delete s.plan.cut; delete s.plan.cutTemps; } s.plan[key] += +v; leaveIt(key); changed(); }, temp: (key, v) => { const t = s.plan.temps ??= {}; if (key === 'workers') { delete s.plan.cut; delete s.plan.cutTemps; } t[key] = St.temps(s, key) + +v; if (key !== 'service') s.plan[key] += +v; leaveIt(key); changed(); }, setteam: n => { St.resize(s, 'reps', +n); leaveIt('reps'); changed(); },
  follow: () => { s.plan.follow = !s.plan.follow; if (s.plan.follow) s.plan.make = E.followed(s); changed(); const i = $('r-make'); if (i) { i.value = s.plan.make; paintEdit(); } },
  makemax: () => { s.plan.follow = false; E.atMost(s); changed(); $('r-make').value = s.plan.make; paintEdit(); },
  wadd: (k, v) => { const d = draft(), [lo, hi] = LIMIT[k]; w.start[k] = Math.max(lo, Math.min(k === 'workers' ? d.lines * C.line.seats : hi, d[k] + +v)); if (k === 'lines') w.start.workers = Math.min(d.workers, w.start.lines * C.line.seats); paintPrice(); },
  even: () => toolSheet('goal'),
  usesales: () => { const { online, shops = 0 } = sheet.q, g = budgetNow(), avg = C.season.reduce((a, x) => a + x, 0) / 12; let part = 0; for (let m = g.from; m <= B.last(g); m++) part += C.season[m % 12] / avg; g.plan.sales = Math.round(Setup.at(Setup.calc(s, online, shops), s.plan.price).revenue * part / 1000) * 1000; g.auto = false; g.by = 'you'; ui.undo = null; ui.budget = 'set'; ui.report = 'budget'; tab = 'money'; save(); shut(); draw(); },
  wgo: i => { const d = +i - w.i; w.i = +i; wizard(d); },
  wpick: (k, v, el) => {
    if (k === 'position' && v !== w[k]) delete w.start.price; if (k === 'place' && v !== w[k]) w.start = {}; w[k] = v; w.own[k] = true; [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el));
    // The vision suggests the other choices until you have made them yourself
    if (k === 'vision') { const f = Setup.VISIONS.find(x => x.id === v).suits; for (const q in f) if (!w.own[q]) w[q] = f[q]; $('w-next').disabled = false; }
    slot('w-facts', wizFacts()); if ($('w-facts')) roll($('w-facts'));
  },
  setvision: (_, v, el) => { s.vision = v; save(); [...el.parentNode.children].forEach(x => x.setAttribute('aria-checked', x === el)); slot('v-aims', aimRows()); },
  meeting: n => meetingSheet(n), toreports: k => { leave(); ui.at = null; if (k === 'growth') { k = 'pl'; ui.show = 'revenue'; ui.peek = true; } if (['pl', 'bs', 'cf'].includes(k)) ui.report = k; else if (ui.report === 'budget') ui.report = 'pl'; tab = 'money'; draw(true); toTop(); },
  annual: ref => abroad(landOf(String(ref).split('.')[0]), () => annualSheet(ref)), anline: (k, v, el) => { const old = dlg.querySelector('.anx'), same = old?.previousElementSibling === el; old?.remove(); if (!same) el.insertAdjacentHTML('afterend', `<p class="anx mut sm" role="status">${An.textOf(k)}</p>`); },
  myvision: () => visionSheet(), where: () => abroad(shownLand(), whereSheet), reasons: id => abroad(landOf(id), () => reasonSheet(id)), learn: id => learnSheet(id), watch: () => watchSheet(), rival: id => abroad(landOf(id), () => rivalSheet(id)), risk: () => riskSheet(), figures: at => figuresSheet(at), dupont: at => dupontSheet(at), numbers: () => numbersSheet(), finding: (id, n) => findingSheet(id, n), estimate: () => estimateSheet(), back: () => result(true), position: () => positionSheet(), pressure: () => abroad(shownLand(), pressureSheet),
  gomarket: () => { ui.page = 'market'; tab = 'strategy'; draw(true); toTop(); },
  file: () => fileSheet(), filego: () => fileGo(), openfile: () => fileOpen(),
  earlier: () => earlierSheet(), bring: at => { const x = Keep.fetchBack(at); if (x?.state === 'ok') { stored = 'ok'; show(x.s); } else open(`${title('It can\u2019t be opened yet')}${say('It was saved by a later version of the app. Get the latest version and try again.')}<button class="pri" data-a="latest">Get the latest version</button>`); },
  prpoint: id => sheet?.point?.(id),
  latest: (_, __, el) => { el.disabled = true; el.textContent = 'Getting it'; Keep.refresh(); }, online: () => { const x = online; Keep.aside(); online = null; stored = 'ok'; Keep.load(); show(x.s); },
  market: id => (id === 'back' ? (seenFrom === 'set' ? settings() : ending()) : id === 'every' || id === 'change' ? marketSheet('', id) : marketSheet(id)),
  again: () => againSheet(), hello: () => { shut(); welcome(true); }, enter: () => { enter(); if (s.over) ending(); else { draw(); greet(); } },
  doagain: id => launch({ ...E.newGame({ climate: id === 'new' ? Cl.make(Cl.any()) : Cl.again(s), name: s.name, owner: s.owner, level: s.level, setup: { vision: s.vision, ...s.setup } }), help: helped() }),
  begin: async (_, __, el) => {
    if (w.months) { el.disabled = true; el.textContent = 'Going through the years'; await new Promise(r => setTimeout(r, 60)); if (!w) return; } // up to a second on an older phone
    const g = Further.further({ name: w.name.trim() || C.defaultName, owner: w.owner.trim(), level: w.level, setup: setupOf(), climate: climateOf() }, w.months);
    if (g.over) { const back = w; open(`${title('The company didn\u2019t last')}${say(`With these choices it went bankrupt in ${whenOf(g.month - 1)}, before you could take over. Try another price or strategy, or start it yourself in the first January.`)}<button class="pri" data-a="wgo" data-id="${STEPS.length - 1}">Change the choices</button>`); w = back; return; }
    launch(g); if (g.further) takeover(); },
};
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (sliding && dlg.contains(e.target)) return; if (el && !el.disabled) A[el.dataset.a]?.(el.dataset.id, el.dataset.v, el); });
document.addEventListener('input', e => {
  if (sliding && dlg.contains(e.target)) return;
  if (e.target.dataset.what) { const x = sheet?.what; if (x) { x[e.target.dataset.what] = +e.target.value; paintWhat(); } return; }
  const k = e.target.dataset.k;
  if (k === 'try') { ui.pairs = +e.target.value; paintTool(); }
  else if (k === 'tryp') { ui.tp = +e.target.value; paintTool(); }
  else if (k) { const v = +e.target.value; if (k === 'make') s.plan.follow = false; if (k === 'make' && v && v >= E.capacity(s)) E.atMost(s); else s.plan[k] = k === 'loan' ? v - s.b.loan : v; changed(); }
  if (e.target.dataset.bid) { sheet.bid[e.target.dataset.bid] = +e.target.value; paintBid(); }
  if (e.target.dataset.far) { const mk = Mk.get(s, e.target.dataset.id); mk[e.target.dataset.far] = +e.target.value; if (mk.boss) (mk.boss.rest ??= {})[e.target.dataset.far] = s.month + 3; changed(); paintFar(); }
  if (e.target.dataset.ad) { s.plan.ads[e.target.dataset.ad] = +e.target.value; changed(); }
  if ('adtotal' in e.target.dataset) { s.plan.adTotal = +e.target.value; s.plan.ads = Ads.divide(s, s.plan.adTotal); changed(); }
  if (e.target.dataset.rein) { P.allow(s, e.target.dataset.rein, +e.target.value); { const l = s.history.slice(-12); if (l.length) slot('rn-p', partText(+e.target.value, l.reduce((a, h) => a + h.pl.revenue, 0) / l.length)); } e.target.style.setProperty('--p', (e.target.value - e.target.min) / (e.target.max - e.target.min) * 100 + '%'); save(); slot('rn-v', `${fmt(+e.target.value)}<small>kr</small>`); }
  if (e.target.dataset.stake) { const id = e.target.dataset.stake, to = +e.target.value; ui.stake = { id, to }; if (s.plan.stake?.id === id) { if (to === De.held(s, id) || Sa.stop(s, De.find(s, id), to)) delete s.plan.stake; else s.plan.stake.to = to; changed(); } paintStake(); }
  const st = e.target.dataset.st, tg = e.target.dataset.tg;
  if (st) { s.strategy[st] = +e.target.value; changed(); }
  if (tg) { s.want[tg] = +e.target.value; save(); paintTarget(); }
  if (e.target.id === 'owner') { s.owner = e.target.value.trim(); save(); }
  const b = e.target.dataset.b;
  if (b) { if (sheet.want) s.want[b] = +e.target.value; else { const g = budgetNow(); g.plan[b] = +e.target.value; g.auto = false; g.by = 'you'; } ui.undo = null; save(); paintBudget(); }
  const wk = w && e.target.dataset.w; if (wk) { w.start[wk] = +e.target.value; paintPrice(); }
  const wt = e.target.dataset.wt; if (wt && sheet?.wt) { sheet.wt[wt] = +e.target.value; paintWatch(); }
  const q = e.target.dataset.q; if (q && sheet?.q) { if (q === 'want') sheet.need[sheet.need.kind] = +e.target.value; else sheet.q[q] = +e.target.value; paintEven(); }
  if (w && e.target.id === 'mcode') { w.code = e.target.value; marketOk(); }
  if (w && e.target.id === 'newname') w.name = e.target.value;
  if (w && e.target.id === 'newowner') w.owner = e.target.value;
  if (e.target.id === 'name') { s.name = e.target.value.trim() || C.defaultName; save(); }
});
document.addEventListener('toggle', e => { const id = e.target.dataset?.th; if (id) { if (e.target.open) { ui.theory.add(id); paintTheory(e.target); } else { ui.theory.delete(id); if (e.target.getBoundingClientRect().top < 0) e.target.scrollIntoView({ block: 'start' }); } } if (e.target.matches?.('.more')) ui.more = e.target.open; }, true);
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; if (!up()) draw(); } });

/* ---------- Boot ---------- */
let met = false;
const rewelcome = () => { const e = $('welcome'); if (!e.hidden && !e.classList.contains('out') && !up()) welcome(false); };
function boot(kept) {
  const got = Keep.load(); let live = null; try { live = kept?.s?.begun && E.upgrade(kept.s); } catch (e) { console.error(e); }
  // A page that was open when the app was updated hands over its company. The stored one wins if another tab has played further with it
  if (live && got.s && Keep.idOf(got.s) === Keep.idOf(live) && got.s.month > live.month) live = null;
  stored = live ? 'ok' : got.state; s = live || got.s || E.newGame(); E.cleanPlan(s); if (s.begun) Ord.answer(s); if (kept?.tab && V[kept.tab]) tab = kept.tab;
  $('gear').innerHTML = ic('gear');
  $('tabs').innerHTML = TABS.map(t => `<button data-a="tab" data-id="${t[0]}">${ic(t[2])}${t[1]}</button>`).join('');
  looking = !s.begun && !!window.claude?.use; if (looking) setTimeout(() => { if (looking) { looking = false; rewelcome(); } }, 12000);
  Keep.connect(() => {
    slot('kept', keptText()); for (const id of ['kept2', 'kept3']) slot(id, savedText()); if (met || !['on', 'no'].includes(Keep.cloud.state)) return; met = true; looking = false;
    // The company played last, when there is none here, or the one here when it has come further online
    for (const x of Keep.online()) { if (s.begun && !(x.id === Keep.idOf(s) && x.month > s.month)) continue; const y = Keep.open(x.text); if (y.state === 'ok') { online = { ...x, s: y.s }; break; } }
    if (s.begun && !online) Keep.send(s, true); rewelcome();
  });
  theme(); draw(true); if (!kept || kept.hi || !s.begun) welcome(true); if (kept?.w) { w = kept.w; wizard(); }
  lookAhead(); askReport(); document.documentElement.dataset.up = '1'; try { sessionStorage.removeItem('manager-again'); } catch { /* private mode */ } // the page works, so index.html needn't fetch it again
}
// Two tabs: the one you come back to goes on from what was saved last, instead of saving its own older company over it
function rejoin() { if (document.hidden || busy || w || !Keep.moved()) return; const x = Keep.load(); if (x.state === 'ok') { if (up()) shut(); s = x.s; stored = 'ok'; E.cleanPlan(s); draw(); if (!$('welcome').hidden) welcome(false); } else if (x.state === 'newer') Keep.refresh(); }
document.addEventListener('visibilitychange', rejoin); addEventListener('visibilitychange', () => { if (document.hidden && s?.begun && !online) Keep.send(s, true); }); addEventListener('pageshow', rejoin); addEventListener('focus', rejoin); addEventListener('storage', rejoin);
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ s, tab, w, hi: !$('welcome').hidden }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
