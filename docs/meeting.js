// The monthly meeting: what each employed manager says about their own part, and where two of them want different things.
// Built from the same findings and voices as the rest of the app, so nobody says one thing on Home and another here. Pure functions.
import * as P from './people.js';
import * as Pay from './pay.js';
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as Mk from './markets.js';
import * as Ads from './ads.js';
import * as I from './insights.js';
import * as Price from './pricing.js';
import * as Adv from './advice.js';
import * as Eco from './economics.js';
import { voices } from './voices.js';

const r = Math.round, kr = n => E.fmt(n) + '\u00a0kr', pairs = n => `${E.fmt(n)} ${r(n) === 1 ? 'pair' : 'pairs'}`;

/** Whose question it is, the nearest manager first. When none of them is employed the CFO brings it up, because it shows in the accounts. */
export const OWN = {
  missed: ['production'], idle: ['production'], stock: ['production'], delivered: ['production'],
  team: ['sales'], price: ['sales', 'marketing'], rivals: ['sales', 'marketing'], model: ['sales', 'marketing'], sat: ['sales', 'marketing'], share: ['sales', 'marketing'],
  ads: ['marketing'], clicks: ['marketing'], cac: ['marketing'], promo: ['marketing', 'sales'], leaving: ['marketing', 'sales'], back: ['marketing', 'sales'],
};
const owner = (s, id) => (OWN[id] || []).find(x => E.has(s, x)) || (E.has(s, 'cfo') ? 'cfo' : null);
/** The same point from both sources is only made once. */
const SAME = { missed: ['production-out'], idle: ['production-idle'], stock: ['production-pile', 'production-full'], price: ['sales-dear', 'sales-price-lower'], model: ['sales-old'], sat: ['sales-sat'], overdraft: ['cfo-over', 'cfo-cash', 'cfo-due'], climate: ['cfo-cycle'] };
export const same = (finding, voice) => (SAME[finding] || []).some(x => voice === x || voice.startsWith(x + '-'));

/** One line on how the manager's own part went. There is always something to report. */
const STATE = {
  production(s, l) {
    const n = k => l.reduce((a, h) => a + (k === 'made' ? h.made : Mk.all(h)[k]), 0), want = n('want');
    return `We ${E.buys(s) ? 'got' : 'made'} ${pairs(n('made'))}${want ? ` and delivered ${E.fmt(n('sold'))} of the ${E.fmt(want)} that were ordered` : ''}. ${s.units ? `${E.fmt(s.units)} are` : 'None are'} left in stock.`;
  },
  sales(s, l) {
    const online = l.reduce((a, h) => a + h.online, 0), shops = l.reduce((a, h) => a + h.sold, 0) - online;
    return `${pairs(online)} went to customers online${shops ? ` and ${E.fmt(shops)} to shops` : ''}. ${r(s.retailers) ? `${r(s.retailers)} ${r(s.retailers) === 1 ? 'shop sells' : 'shops sell'} our shoes now.` : 'No shop sells our shoes yet.'}${(m => m.length > 1 ? ` ${m.slice(1).map(x => `${x.name} bought ${E.fmt(x.sold)}`).join(', ')}.` : '')(Mk.byMarket(l))}`;
  },
  marketing(s, l) {
    const t = Ads.sum(l.filter(h => h.ads)), known = r(l[l.length - 1].aware);
    return `${t.clicks ? `${kr(t.spend)} on ads gave ${E.fmt(t.clicks)} clicks and ${E.fmt(t.orders)} ${r(t.orders) === 1 ? 'order' : 'orders'}.` : t.spend ? `We spent ${kr(t.spend)} on ads that nobody can click.` : 'We didn\u2019t pay for any ads.'} ${known} of 100 people know the brand.`;
  },
  cfo: () => 'The result, what we owe and what the money costs.',
};
/** Things that went well and that only that manager would notice. */
const WELL = {
  production(s, l) { const wages = l.reduce((a, h) => a + h.workers, 0) * Pay.worker(s), idle = -l.reduce((a, h) => a + h.pl.idle, 0); return wages && idle < wages * 0.05 ? [['Everyone had work to do', 'Almost none of the production wages went to idle time.']] : []; },
  sales(s, l) { const before = s.history[s.history.length - l.length - 1]?.shops, won = before === undefined ? 0 : r(s.retailers - before), p = Price.advice(s); return [...(won >= 2 ? [['More shops sell our shoes', `${won} more than ${l.length > 1 ? `${l.length} months ago` : 'the month before'}.`]] : []), ...(p?.by === 'best' ? [['The price is about right', Price.words(s, p).why]] : [])]; },
  marketing(s) { const b = Adv.adBudget(s); return b?.act === 'keep' ? [['The ad budget is about right', b.why]] : []; },
  cfo(s) { const bills = I.fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0), n = s.b.cash / Math.max(1, bills); return n >= 4 && E.due(s) < s.b.cash * 0.5 ? [['We have a good buffer', `The account covers ${n.toFixed(1)} months of fixed costs.`]] : []; },
};

/** The agenda, one point for each employed manager. n is how many closed months it covers. */
export function agenda(s, n = 1, all_ = false) {
  const l = s.history.slice(-n); if (!l.length) return [];
  const all = C.managers.filter(x => x.id !== 'ceo' && E.has(s, x.id)), bad = I.findings(s, n), good = I.works(s, n), say = voices(s, true, all_), free = id => !all_ && P.free(s, id);
  return all.map(({ id }) => {
    const mine = free(id) ? [] : bad.filter(x => owner(s, x.id) === id).slice(0, id !== 'cfo' ? 2 : all.length > 1 ? 3 : 5), twice = v => mine.some(x => same(x.id, v.id));
    const own = say.filter(v => v.who === id), asks = own.filter(v => v.link[0] !== 'meeting' && !twice(v)).slice(0, 2), did = free(id) && s.auto?.m === s.month ? s.auto.done.map((x, i) => ({ ...x, i })).filter(x => x.who === id && !x.back) : [];
    const well = [...good.filter(x => owner(s, x[2]) === id), ...WELL[id](s, l)].slice(0, 2);
    return { id, name: E.role(s, id).name, icon: E.role(s, id).icon, state: STATE[id](s, l), good: well, bad: mine, asks, did, free: free(id), heard: own.filter(v => asks.includes(v) || v.link[0] === 'meeting' || twice(v)) };
  });
}

/** Where two managers want different things. Both sides are told, and nobody says who is right. */
export function differ(s) {
  if (!s.history.length) return [];
  const say = voices(s, false), by = id => say.find(v => v.id === id || v.id.startsWith(id + '-')), out = [], h = s.history[s.history.length - 1];
  const add = (id, title, a, b, links) => out.push({ id, title, sides: [a, b].map(([who, text]) => ({ who, name: E.role(s, who).name, icon: E.role(s, who).icon, text })), links });
  const poor = ['over', 'due', 'cash', 'limit', 'cycle'].map(k => by('cfo-' + k)).find(Boolean), bills = I.fixedCosts(s).reduce((a, x) => a + (x[0] === 'Wear on equipment' ? 0 : x[1]), 0);
  const save = E.has(s, 'cfo') && (poor || s.b.cash < bills * 3) ? `${poor ? poor.title : 'The buffer is thin'}. The account covers ${(Math.max(0, s.b.cash) / Math.max(1, bills)).toFixed(1)} months of fixed costs, so I would rather wait.` : null;
  const need = (v, what) => v ? `${v.title}. ${what}` : null, x = { out: by('production-out'), peak: by('production-peak'), pile: by('production-pile'), idle: by('production-idle'), room: by('sales-room'), old: by('sales-old'), dear: by('sales-price-lower') || by('sales-dear'), late: by('sales-late'), thin: by('cfo-margin') };
  const b = Adv.adBudget(s), more = b && b.to > Ads.total(s.plan.ads) && b.act === 'raise', big = Adv.growth(s), grow = [x.out, x.peak].find(v => v && ['place', 'workers', 'lines', 'buffer'].includes(v.link[1]));

  if (more && save) add('ads', 'More ads or a larger buffer', ['marketing', `${b.title}. ${b.why}`], ['cfo', save], ['channels', 'loan']);
  if (more && x.peak) add('peak', 'More ads when there may be too few shoes', ['marketing', `${b.title}. ${b.why}`], ['production', `${x.peak.title}. More orders would only be missed.`], ['channels', 'make']);
  if (big?.kind === 'grow' && big.who !== 'cfo' && save) add('grow', 'Room to grow or more cash', [big.who, `${big.title}. ${big.why}`], ['cfo', big.cfo || save], [big.next.key, 'loan']);
  else if (grow && save) add('grow', grow.link[1] === 'buffer' ? 'More stock or more cash' : 'Room to grow or more cash', ['production', need(grow, { place: 'Larger premises would hold more.', workers: 'We need more people.', lines: 'We need another line.', buffer: 'I would like a larger safety stock.' }[grow.link[1]])], ['cfo', save], [grow.link[1], 'loan']);
  if (x.room && save) add('reps', 'A larger sales team or a larger buffer', ['sales', need(x.room, 'We need another salesperson.')], ['cfo', save], ['reps', 'loan']);
  if (x.old && save) add('model', 'A new model or a larger buffer', ['sales', need(x.old, 'I would start on a new one.')], ['cfo', `${save} A new model costs ${kr(E.modelCost(s))}.`], ['model', 'loan']);
  const c = Eco.costs(s), left = c.unit ?? null;
  if (x.dear && x.thin) add('price', 'A lower price or a better margin', ['sales', need(x.dear, 'A lower price would bring more orders.')], ['cfo', `${x.thin.title}.${left ? ` A pair contributes ${kr(left)} today, and every krona off the price comes straight out of that.` : ''}`], ['price', 'quality']);
  if (x.pile && x.thin) add('promo', 'Empty the shelves or keep the margin', ['production', need(x.pile, 'A promotion would bring money back.')], ['cfo', `${x.thin.title}. A discount lowers it further, also on the pairs that would have been sold anyway.`], ['promo', 'make']);
  if (E.has(s, 'sales') && save && !x.late && h.b.receivables > s.b.cash * 0.5 && h.b.receivables > 50000 && s.strategy.terms !== 'now') add('terms', 'Longer or shorter payment terms', ['sales', 'The shops order more when they can pay later. I would keep the terms.'], ['cfo', `The shops owe us ${kr(s.b.receivables)}, and we have ${kr(s.b.cash)} in the bank. Shorter terms would bring the money in sooner.`], ['terms', 'loan']);
  // One that has been through a meeting rests for three months, so the player isn't asked the same thing every time
  return out.filter(x => !x.sides.every(y => P.free(s, y.who))).filter(x => { const d = s.heard?.['split-' + x.id]; return !d || d.m === s.month || s.month - d.m > 3; }).slice(0, 2);
}
export function met(s, split) { for (const x of split) if (s.heard['split-' + x.id]?.m !== s.month) s.heard['split-' + x.id] = { level: 0, m: s.month }; }
