// The three modes and what each of them helps with. The mode is chosen with the economy when a company starts, and the help can be changed later without the economy changing.
// learn: an advisor says what employed managers would, for free. normal: managers have to be hired. real: nothing but the books and what those you hire believe. Pure functions.
import { COMPANY as C } from './company.js';

export const MODES = {
  learn: { name: 'Learning', level: 'easy', note: 'A kinder economy. An advisor tells you what stands out and what you could do about it, from the first month.' },
  normal: { name: 'Normal', level: 'normal', note: 'An ordinary economy. The managers you hire give advice about their own area, and tips explain things the first time.' },
  real: { name: 'Real world', level: 'hard', note: 'A tougher economy. You have your books and what anyone can see. Nobody gives advice except those you hire, and they can be wrong.' },
};
export const byLevel = level => Object.keys(MODES).find(k => MODES[k].level === level) || 'normal';
/** Companies from before the modes have today's level of help. */
export const help = s => (MODES[s?.help] ? s.help : 'normal');
/** The company as the advisor sees it: every area is looked after, but nobody's work changes a figure. The CEO is left out, since they only lead others. */
export function coached(s) {
  if (help(s) !== 'learn' || s.coach) return s;
  const coach = Object.fromEntries(C.managers.filter(x => x.id !== 'ceo' && !s.managers?.[x.id]).map(x => [x.id, true]));
  return { ...s, coach, managers: { ...s.managers, ...Object.fromEntries(Object.keys(coach).map(k => [k, true])) } };
}
/** How far off a manager's estimate is in the real world: the same for a quarter, and less with experience. 1 is exact. */
export function guess(s, id) {
  if (help(s) !== 'real') return 1; const p = s.people?.list?.[id], text = `${s.id || s.name}${id}${p?.name || ''}${Math.floor(s.month / 3)}`; let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return 1 + ((h >>> 0) / 4294967296 - 0.5) * 2 * (p ? 0.35 - (p.k - 0.85) * 0.6 : 0.3);
}
