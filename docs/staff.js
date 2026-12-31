// Who is employed, since when, and who is on notice. plan.workers, plan.reps and the level of customer service say how many the player wants.
// When a month closes, the last ones hired get notice first: one month, and one more for each full year, at most three. They work and are paid until then. Pure functions.
import { COMPANY as C } from './company.js';
import * as Pay from './pay.js';

export const TEAMS = ['workers', 'reps', 'service'];
/** Months of notice for somebody hired in month at. The managers have the same rule. */
export const months = (at, now) => Math.min(3, 1 + Math.floor(Math.max(0, now - at) / 12));
const level = s => { const x = C.service.find(x => x.id === s.strategy.service) || C.service[0]; return { ...x, people: need(s, x) }; };
/** How many a kind of customer service takes, after the orders online over half a year. One who has just become too many stays until it is clear. */
export function need(s, x) {
  if (!x.per) return x.people; const l = s.history.slice(-6), n = l.length ? l.reduce((a, h) => a + (h.online || 0), 0) / l.length : 0, want = Math.max(x.people, Math.ceil(n / x.per)), have = (s.staff?.service || []).length;
  return want < have && s.strategy.service === x.id && n > (have - 1) * x.per * 0.9 ? have : want;
}
/** How many the player wants to have. */
export const target = (s, k) => k === 'service' ? level(s).people : s.plan[k] || 0;
const size = (s, k) => k === 'service' ? (s.staff?.service || []).length : s[k] || 0;
/** Everyone in a team: at is the month they started, out the last month they work if they are on notice. */
export function team(s, k) {
  const l = (s.staff?.[k] || []).map(x => ({ ...x })), n = size(s, k);
  while (l.length > n) l.splice(last(l), 1);
  while (l.length < n) l.push({ at: s.month });
  return l;
}
const last = l => { let i = -1; l.forEach((x, j) => { if (x.out === undefined && (i < 0 || x.at >= l[i].at)) i = j; }); return i < 0 ? l.length - 1 : i; };
/** The month the last one hired started. */
export const newest = (s, k) => { const l = team(s, k).filter(x => x.out === undefined); return l.length ? Math.max(...l.map(x => x.at)) : s.month; };
/** Those who are not on notice. */
export const staying = (s, k) => team(s, k).filter(x => x.out === undefined).length;
const groups = l => Object.values(l.reduce((a, x) => { (a[x.out] ??= { out: x.out, n: 0 }).n++; return a; }, {})).sort((a, b) => a.out - b.out);

/** What happens in a team when this month closes. quit: how many leave by themselves. Changes nothing. */
export function outlook(s, k, quit = 0, m = s.month, join = 0) {
  let l = team(s, k); const want = target(s, k), out = { back: 0, hired: 0 };
  for (; quit > 0 && l.length; quit--) l.splice(last(l), 1);
  for (let i = 0; i < join; i++) l.push({ at: m - 18 }); // from a company that was bought. They keep the time they had there
  let miss = want - l.filter(x => x.out === undefined).length;
  // A notice can be taken back as long as the person hasn't left. Those who have been here longest first
  for (const x of l.filter(x => x.out !== undefined).sort((a, b) => a.at - b.at)) if (miss > 0) { delete x.out; miss--; out.back++; }
  for (; miss > 0; miss--) { l.push({ at: k === 'service' ? m : m + 1 }); out.hired++; }
  const before = groups(l.filter(x => x.out !== undefined)), fresh = [];
  for (; miss < 0; miss++) { const x = l[last(l)]; x.out = m + months(x.at, m); fresh.push(x); }
  out.left = l.filter(x => x.out <= m).length;
  return { ...out, before, fresh: groups(fresh), list: l.filter(x => !(x.out <= m)) };
}
/** How many are employed i months from now. */
export const heads = (s, k, i) => i <= 0 ? Math.max(size(s, k), k === 'service' ? target(s, k) : 0) : outlook(s, k).list.filter(x => x.out === undefined || x.out >= s.month + i).length;
/** The changes when a month closes. Returns what happened in each team. */
export function close(s, quits = {}, m = s.month, joined = {}) {
  const res = {}, staff = {};
  for (const k of TEAMS) { const o = res[k] = outlook(s, k, quits[k], m, joined[k]); staff[k] = o.list; }
  s.staff = staff; s.workers = staff.workers.length; s.reps = staff.reps.length;
  return res;
}
/** What n people cost. The only one at the desk works part time as long as the orders are few. */
export const partly = (s, n) => { const x = C.service[1], l = s.history.slice(-6), o = l.length ? l.reduce((a, h) => a + (h.online || 0), 0) / l.length : 0; return n === 1 ? Math.min(1, Math.max(1, Math.ceil(o / x.per * x.part)) / x.part) : n; };
export const serviceCost = (s, n) => Math.round(partly(s, n) * Pay.wage(s, C.service[1].cost));
/** Customer service with the people who are there, also those on notice. */
export function serving(s) {
  const own = level(s), n = Math.max(own.people, size(s, 'service')), [, desk, best] = C.service;
  // Those on notice still help, so the service gets worse in steps
  return { people: n, cost: serviceCost(s, n), sat: own.id === best.id || n >= need(s, best) ? best.sat : own.id === desk.id && n > own.people ? Math.round((desk.sat + best.sat) / 2) : n ? desk.sat : 0 };
}
/** Wages for those on notice in the coming n months, this one included: what comes on top of the people the player wants. */
export function tail(s, n, ks = TEAMS) {
  let sum = 0;
  for (const k of ks) { const one = k === 'workers' ? Pay.worker(s) : k === 'reps' ? Pay.rep(s) : Pay.wage(s, C.service.find(x => x.people === 1).cost), want = target(s, k); for (let i = 0; i < Math.min(n, 4); i++) sum += Math.max(0, heads(s, k, i) - want) * one; }
  return sum;
}
/** For a game saved before anybody kept count: read from the months that have closed. */
export function fromHistory(s) {
  const out = { workers: [], reps: [], service: Array.from({ length: level(s).people }, () => ({ at: 0 })) };
  for (const k of ['workers', 'reps']) {
    const l = out[k], to = (n, at) => { while (l.length > n) l.pop(); while (l.length < n) l.push({ at }); };
    for (const h of s.history) to(h[k] || 0, h.m); to(s[k], s.month);
  }
  return out;
}
