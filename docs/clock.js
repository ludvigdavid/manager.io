// The clock. engine.js plays whole months; this file spreads a month over its days and decides when time stands still.
// Pure functions: the time is always passed in, nothing here reads the clock or the page.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';

export const SPEEDS = [['slow', 'Slow', 120e3], ['normal', 'Normal', 60e3], ['fast', 'Fast', 20e3]]; // real time for a month with the app open
export const AWAY = 3600e3; // and with the app closed
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LASTING = ['price', 'quality', 'promo', 'channels'], r = Math.round;
export const daysIn = m => DAYS[m % 12];

/** A clock that stands still at the start of a month. now holds what the running month is played with. */
export const fresh = () => ({ run: false, part: 0, now: null, stop: 'start' });
export const day = s => Math.min(daysIn(s.month), Math.floor(s.clock.part * daysIn(s.month) + 1e-9) + 1);
/** True once a month has begun. Then price, material, marketing, promotion and strategy choices wait for the first of the next month. */
export const begun = s => !!s.clock.now;

/** Pairs a standing order to follow the orders gives: what was ordered last month and the safety stock, less what is in stock. */
export const followed = s => { const h = s.history[s.history.length - 1]; return h ? Math.max(0, Math.min(E.capacity(s), r(h.want * (1 + s.strategy.buffer / 100)) - s.units)) : s.plan.make; };
function begin(s) {
  if (s.plan.follow) s.plan.make = followed(s);
  s.clock.now = { ...Object.fromEntries(LASTING.map(k => [k, structuredClone(s.plan[k])])), strategy: { ...s.strategy }, make: s.plan.make, done: 0, from: 0 };
}
/** Pairs made so far this month. */
export const made = s => { const n = s.clock.now; return n ? n.done + (n.make - n.done) * (n.from < 1 ? Math.max(0, s.clock.part - n.from) / (1 - n.from) : 1) : 0; };
/** The player has changed how many pairs to make. What is made is made, and the days left set how many more there is time for. */
export function retarget(s) {
  const n = s.clock.now; if (!n) return;
  const done = made(s), top = done + E.capacity(s) * (1 - s.clock.part);
  Object.assign(n, { done, from: s.clock.part, make: Math.min(top, Math.max(done, s.plan.make)) });
}
/** The month as it is being played: what was decided when it began, and what can change on the way (production, the loan, an offer, orders for next month). */
function played(s) {
  const n = s.clock.now, t = { ...s, strategy: n.strategy, plan: { ...s.plan, make: Math.min(E.capacity(s), r(n.make)) } };
  for (const k of LASTING) t.plan[k] = n[k];
  return t;
}
function close(s) {
  const { clock, plan, strategy } = s, n = E.step(played(s));
  for (const k of LASTING) n.plan[k] = structuredClone(plan[k]);
  n.plan.make = plan.make; n.plan.follow = plan.follow; n.strategy = { ...strategy };
  n.clock = { ...clock, part: 0, now: null, stop: null };
  return E.cleanPlan(n);
}

/* When money moves during a month: the day each kind is paid. Online sales come in day by day. */
const PAYDAY = { toSuppliers: 5, dividend: 10, tax: 12, staff: 25, interest: 27 }, NOW = ['loan', 'equipment'], DAILY = ['running', 'marketing'];
/** The company today. It only tells what has happened up to today: orders, pairs made and sold, stock and cash. */
export function live(s) {
  const p = s.clock.part;
  if (!s.clock.now) return { orders: 0, sold: 0, online: 0, shops: 0, made: 0, units: s.units, cash: s.b.cash, day: day(s) };
  const h = E.step(played(s)).history.at(-1), d = day(s), m = made(s), bulk = h.bulk, can = Math.max(0, s.units + m - bulk);
  const online = Math.min(h.asked[0] * p, can), shops = Math.min(h.asked[1] * p, can - online);
  const sales = h.online ? h.pl.online * Math.min(1, online / h.online) : 0; // paid at once
  let cash = s.b.cash + sales + (d >= 15 ? h.cf.fromCustomers - h.pl.online : 0);
  for (const k in h.cf) if (k !== 'fromCustomers') cash += NOW.includes(k) ? h.cf[k] : DAILY.includes(k) ? h.cf[k] * p : d >= (PAYDAY[k] || 28) ? h.cf[k] : 0;
  return { orders: Math.floor((h.asked[0] + h.asked[1]) * p + bulk), sold: Math.floor(online) + Math.floor(shops) + bulk, online: Math.floor(online), shops: Math.floor(shops) + bulk, made: Math.floor(m), units: Math.max(0, Math.floor(can - online - shops)), cash: r(cash), day: d };
}

/** Lets time pass. parts is the time in months. Returns { s, closed: how many months ended }. Time stops by itself
    when the account goes below zero, when a year ends, and, if the player is away, before the bank would stop the company. */
export function advance(s, parts, away = false) {
  let closed = 0;
  if (!s.clock.run || s.over || !(parts > 0)) return { s, closed };
  s = { ...s, clock: { ...s.clock, now: s.clock.now && { ...s.clock.now } }, plan: { ...s.plan } };
  let left = parts;
  while (s.clock.run) {
    if (!s.clock.now) begin(s);
    const need = 1 - s.clock.part;
    if (left < need - 1e-9) { s.clock.part += left; break; }
    const was = s.b.cash, n = close(s);
    if (away && n.over) { Object.assign(s.clock, { run: false, stop: 'bank' }); break; } // the month waits where it is
    left = Math.max(0, left - need); s = n; closed++;
    const stop = s.over ? 'over' : was >= 0 && s.b.cash < 0 ? 'cash' : s.month % 12 === 0 ? 'year' : null;
    if (stop) Object.assign(s.clock, { run: false, stop });
  }
  return { s, closed };
}
export const start = s => { s.clock.run = true; s.clock.stop = null; if (!s.clock.now) begin(s); };
export const pause = s => { s.clock.run = false; s.clock.stop = 'pause'; };
