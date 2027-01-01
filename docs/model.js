// The life of a shoe model. A new one is seen by few at first, then grows for some months if people like it, stays at the top for a while and gets old.
// Some never catch on. A new one straight after the last gives little, because nobody was tired of the old one yet.
// s.fresh is the interest that everything else reads, 1 in an ordinary month. s.life is only there after the first launch. Pure functions, except pass() and clear().
import { COMPANY as C } from './company.js';
import * as Lab from './lab.js';

const L = C.model, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), r = Math.round;
export const LOW = 0.15;
/** Interest falls slowly at first, and faster when the model has become old-fashioned. */
const old = x => (x < L.tired ? L.tired - (L.tired - x) * L.faster : x), less = x => Math.max(LOW, x - L.fade * (x <= L.tired ? L.faster : 1));
/** How interested people are in a model that has been sold for so many months. */
export const curve = (peak, age) => Math.max(LOW, old(peak - (age < L.grow ? L.below * (1 - age / L.grow) : age <= L.grow + L.top ? 0 : (age - L.grow - L.top) * L.fade)));
/** A model that never caught on. It shows after a few months. */
export const flopped = s => !!s.life && s.life.peak < 1 && s.life.flop && s.life.age >= 3;
/** 0 new and unknown, 1 growing, 2 at the top or slowly losing, 3 old. */
export const stage = s => { const x = s.life; return x && x.age < 1 ? 0 : x && x.age < L.grow && !x.flop ? 1 : s.fresh > 0.86 ? 2 : 3; };
/** True when people have had time to get tired of the one there is, so that a new one gets its full effect. */
export const ripe = s => !s.life || flopped(s) || s.life.age >= L.rest;
/** What a new one can be expected to give over a year, compared with what the old one is on its way to. */
export const gain = s => { let sum = 0; const p = 1 + (L.usual - 1) * rested(s, L.months), at = L.months; for (let i = 0; i < 12; i++) sum += curve(p, i) - later(s, at + i); return sum / 12; };
/** Time to start on the next one: people are ready for it, and it would give clearly more than the one there is. */
export const due = s => !s.model && !s.plan.model && ripe(s) && (flopped(s) || s.fresh < 1) && gain(s) > 0.06;
const later = (s, i) => (s.life ? curve(s.life.peak, s.life.age + i) : Array.from({ length: i }).reduce(less, s.fresh));
const rested = (s, more = 0) => (!s.life || s.life.flop ? 1 : clamp((s.life.age + more) / L.rest, 0, 1));
/** The month's end. luck gives a number from 0 to 1, or null when nothing is left to chance. Returns 'new' when one was launched. */
export function pass(s, luck) {
  if (s.model && --s.model === 0) {
    const help = s.lab ? Lab.launch(s) || 0 : 0, a = luck ? luck() : 0.5, b = luck ? luck() : 0.5, flop = a < L.flop * (help ? 0.5 : 1), rest = rested(s, 1);
    s.life = { age: 0, flop, peak: flop ? L.miss : 1 + (L.usual - 1 + help + (b - 0.5) * L.spread) * rest, m: s.month + 1 };
    s.fresh = curve(s.life.peak, 0); return 'new';
  }
  if (s.life) { s.life.age++; s.fresh = curve(s.life.peak, s.life.age); } else s.fresh = less(s.fresh);
  return s.life && s.life.age === 3 ? (s.life.flop ? 'flop' : 'hit') : '';
}
/** Pairs nobody at full price wants any more: all of the old model when the next one arrives, and some of what has stood for a long time. usual: what is sold in an ordinary month. */
export const dead = (s, usual) => (s.model === 1 ? s.units : usual > 0 ? Math.max(0, r((s.units - usual * C.outlet.months) * C.outlet.share)) : 0);
