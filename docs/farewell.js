// When somebody retires: what is known about their years here, and the goodbye email they write themselves. Only from the books and their own record, so an older company shows less.
// Each job has a voice of its own, and two people in the same job never begin or end alike until all the words have been used. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';
import * as P from './people.js';
import * as Ord from './orders.js';
import * as Ld from './lands.js';

const sum = (l, f) => l.reduce((a, x) => a + f(x), 0), kr = n => E.fmt(n) + '\u00a0kr';
const near = n => { const a = Math.abs(n), k = a >= 1e8 ? 1e7 : a >= 1e7 ? 1e6 : a >= 1e6 ? 1e5 : 1e4; return Math.round(n / k) * k; };
/** In words, rounded, as somebody would write it. */
const about = n => Math.abs(n) >= 1e6 ? `${E.dec(near(n) / 1e6).replace(/\.0$/, '')} million\u00a0kr` : kr(near(n));
const YEARS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const span = n => { const y = Math.floor(n / 12); return y < 1 ? `${n} ${n === 1 ? 'month' : 'months'}` : `${YEARS[y] || y} ${y === 1 ? 'year' : 'years'}`; };

/** What the books and the record say. Anything that isn't known is null. */
export function facts(s, g) {
  const from = g.from ?? null, n = from === null ? null : g.m - from, far = Ld.of(g.id), all = s.history.filter(x => x.m < g.m && (from === null || x.m >= from)), h = far ? all.flatMap(x => { const y = x.abroad?.find(z => z.id === far); return y ? [{ m: x.m, pl: { revenue: y.rev, net: y.left } }] : []; }) : all, year = l => l.length === 12 ? { sales: sum(l, x => x.pl.revenue), net: sum(l, x => x.pl.net) } : null;
  const was = n >= 24 ? year(h.slice(0, 12)) : null, now = n >= 24 ? year(h.slice(-12)) : null, rows = (g.log || []).map(x => ({ x, o: Ord.outcome(s, g.id, x) })), known = rows.filter(y => y.o && y.o.better !== null), good = known.filter(y => y.o.better), best = good.sort((a, b) => b.o.size - a.o.size)[0] || null, worst = known.filter(y => !y.o.better).sort((a, b) => b.o.size - a.o.size)[0] || null;
  const loss = h.length ? h.reduce((a, x) => (x.pl.net < a.pl.net ? x : a)) : null, top = h.length ? h.reduce((a, x) => (x.pl.net > a.pl.net ? x : a)) : null;
  return { n, was: was && now ? was : null, now: was && now ? now : null, made: Math.max(g.made || 0, rows.length), known: known.length, good: good.length, best, worst, loss: loss?.pl.net < 0 ? loss : null, top: top?.pl.net > 0 ? top : null };
}

/** The years in numbers, as they put them in the email themselves. */
export function numbers(s, g, f = facts(s, g)) {
  return [f.was && ['Profit a year', `${about(f.was.net)} \u2192 ${about(f.now.net)}`], f.top && f.n && ['Best month', `${E.dated(f.top.m)}, ${about(f.top.pl.net)}`], f.made && ['Decisions on record', E.fmt(f.made)], f.known && ['Went the right way', `${f.good} of ${f.known}`]].filter(Boolean);
}
/* ---------- Voices. Each has ways to begin and to end, a line for their style, one for having been shouted at, and what they say about the years ---------- */
const V = {
  ceo: {
    open: ['I have rewritten this three times, and the first version was four pages. You know how I am.', 'A company should never need one person too much. I have tried to make myself unnecessary, and today we find out if it worked.', 'This is my last decision, and for once I don\u2019t need anybody\u2019s approval.', 'My calendar is empty from tomorrow. I keep looking at it.'],
    cautious: 'I said no more often than people liked. Most of those ideas are still bad.', balanced: 'I tried to hear everyone out before I decided. It took longer, and it was worth it.', bold: 'I moved fast, and sometimes the building shook. I would do it again.',
    mad: 'You raised your voice at me sometimes. You own the place, so you may, and now and then you were even right.', grew: f => `When I took over we sold for ${f.was} a year. Now it is ${f.now}. That belongs to everybody here, and I got to stand in front of it.`, fell: f => `We sold for ${f.was} a year when I took over, and ${f.now} now. I won\u2019t dress that up. I hope the next one turns it.`,
    close: ['Look after the people. The rest follows.', 'My door was always open. I am taking the door with me, as a joke. Please don\u2019t check.', 'Give the next one six months before you judge them. You gave me that, and I needed it.', 'If you ever need advice, call. I will say yes too quickly.'],
  },
  cfo: {
    open: ['Attached you will find nothing. For once the numbers are in order and can speak for themselves.', 'I have closed the books for the last time. They balanced, and I checked twice.', 'Every account has to be settled some day, and this is mine.', 'I promised my family no more spreadsheets. They have asked for it in writing.'],
    cautious: 'I know I talked a lot about the buffer. I would rather be remembered as dull than as the one who ran out of cash.', balanced: 'I tried to keep us between too much debt and too much caution. It is a narrow road, and I liked it.', bold: 'I let us borrow when others would have hidden the card. Money that lies still does nothing.',
    mad: 'I wrote down the times you shouted, out of habit. I have decided not to send an invoice.', grew: f => `Sales were ${f.was} in my first year and ${f.now} in the last. I have saved that row.`, fell: f => `Sales were ${f.was} in my first year and ${f.now} in the last. Somebody has to say it, and it was always going to be me.`,
    close: ['Pay the bills before the dividend. That is all I know.', 'Keep three months in the account. Please.', 'The pen on my desk belongs to the company. I have listed it.', 'I leave you with a clean desk and a reconciled account.'],
  },
  sales: {
    open: ['I never learned how to end a call, so bear with me.', 'This is the hardest thing I have ever had to sell: that I am really leaving.', 'I have phoned the shops to say goodbye. It took two days, and three of them tried to order.', 'My phone is off. I want you to know how strange that feels.'],
    cautious: 'I never pushed a price harder than the customer could take. They came back, and that was the point.', balanced: 'I raised the price when we deserved it and not before. The shops respected that.', bold: 'Yes, I changed the price a lot. If nobody complains you are too cheap.',
    mad: 'You shouted at me. I have been shouted at by shoe shops for a living, so I promise you were only average.', grew: f => `We went from ${f.was} a year to ${f.now}. I remember when a single shop was a good week.`, fell: f => `We went from ${f.was} a year to ${f.now}. I knocked on every door I could find.`,
    close: ['Ring the shops now and then, also when you don\u2019t want anything.', 'Keep a pair in my size. I pay full price, as a matter of principle.', 'Say hello to the customers. They were the best part.', 'If you hear somebody in a shop praising the shoes a bit too loudly, it is me.'],
  },
  marketing: {
    open: ['Subject line, test A: \u201cGoodbye\u201d. Test B: \u201cYou won\u2019t believe who is leaving\u201d. I went with the honest one.', 'This is the only thing I have ever written here that wasn\u2019t meant to make anybody click.', 'I had a campaign ready for my own retirement. Nobody approved the budget.', 'After all these years I still can\u2019t say which half of the ads worked.'],
    cautious: 'I stopped ads early. It is easy to spend other people\u2019s money, and I never wanted it to be easy.', balanced: 'I spent as long as the last krona paid for itself. It is less exciting than it sounds, and it works.', bold: 'I spent a lot, I know. But people know our name, and nobody ever fell in love with a saved ad budget.',
    mad: 'When you got angry, I thought: strong feeling, clear message, good reach. I was almost proud.', grew: f => `From ${f.was} a year to ${f.now}. Somewhere in there people started wearing us without being asked.`, fell: f => `From ${f.was} a year to ${f.now}. Taste moves on, and I didn\u2019t always catch it in time.`,
    close: ['Keep telling people who you are. They forget faster than you think.', 'Be a little braver in the pictures. That is my last advice.', 'I am unsubscribing. It is not you.', 'Wear the shoes. It is still the best ad we have.'],
  },
  production: {
    open: ['I walked the floor one more time this morning. Line one still has that sound.', 'I am better with machines than with letters, so this will be short.', 'The shift is over. I have hung up my ear protectors, and somebody has already taken the hook.', 'I counted everything before I left. It is all there.'],
    cautious: 'I never let us build more than we could sell. An empty shelf hurts for a week and a full one for a year.', balanced: 'I made what was ordered and a little more. That little more saved us many times.', bold: 'I liked to have the lines ready before the orders came. Better to be early than to say sorry.',
    mad: 'You shouted once. It was hard to hear over the machines, but I understood the idea.', grew: f => `We made shoes for ${f.was} a year when I came, and for ${f.now} now. Same coffee machine, though.`, fell: f => `We sold for ${f.was} a year when I came, and ${f.now} now. Quiet lines are the worst sound there is.`,
    close: ['Oil line one on Fridays. Don\u2019t ask, just do it.', 'Treat the people on the floor well. They know more than the reports.', 'The spare keys are where they always were.', 'If the lines stop, call me. I only live twenty minutes away.'],
  },
  buying: {
    open: ['My last order has been placed, and it arrives after I have left. That feels right.', 'I have negotiated with everybody in this trade, and lost only to my own retirement.', 'The suppliers have been told. One of them asked if I could get a discount on leaving.', 'I did the last count today. The shelves and the list agree, which I would like in writing.'],
    cautious: 'I ordered with care. Nobody thanks you for the boxes that were never bought, so I thank myself.', balanced: 'I followed the orders and the season, and tried not to fall in love with any supplier.', bold: 'I ordered early and I ordered big. Customers don\u2019t wait for careful people.',
    mad: 'You were angry with me at times. I have sat across from suppliers who cried on purpose, so I coped.', grew: f => `When I came we sold for ${f.was} a year, and now ${f.now}. Every pair passed over my desk.`, fell: f => `When I came we sold for ${f.was} a year, and now ${f.now}. I hope the shelves get crowded again.`,
    close: ['Always ask for a better price. The worst they can do is laugh.', 'Never order on a Friday afternoon. Trust me.', 'Keep a little extra on the shelf, for me.', 'I am going to buy one thing at a time from now on.'],
  },
  analyst: {
    open: ['Forecast for next month: one analyst fewer, with high confidence.', 'I always gave you a range. This time it is exact: today is my last day.', 'I have compared my career with the plan, and the difference can be explained.', 'There is one chart I never sent you, the one that counts down to this day.'],
    balanced: 'I showed you what the numbers said, and left the deciding to you. It is a good way to sleep at night.', mad: 'You raised your voice at a meeting once. I logged it as a one-time item.', grew: f => `Twelve months of sales were ${f.was} when I began, and ${f.now} when I left. Even I didn\u2019t have that inside the range.`, fell: f => `Twelve months of sales were ${f.was} when I began, and ${f.now} when I left. The trend was in the reports, and I wish I had been wrong.`,
    close: ['Remember that a forecast is a guess with good manners.', 'Look at the range and not the middle. That is all I ever wanted to say.', 'The file is called final_final_3. The next one will understand.', 'On average I have enjoyed it very much.'],
  },
  mna: {
    open: ['I have spent my career asking what things are worth. I still can\u2019t put a price on this place.', 'All deals come to an end, and this one closes today without any conditions.', 'I have done the due diligence on retirement. There are some hidden costs, but I am signing.', 'For once I am the one who changes owner. I now belong to my grandchildren.'],
    balanced: 'Most of what I did was to talk us out of things. The best purchases are often the ones you never make.', mad: 'You shouted at me once. In my line of work we call that an opening bid.', grew: f => `We sold for ${f.was} a year when I came and ${f.now} now. At that price I would have bought us myself.`, fell: f => `We sold for ${f.was} a year when I came and ${f.now} now. A patient buyer would call that an opportunity.`,
    close: ['Never buy a company because you are bored.', 'If somebody offers you ten times earnings, say twelve and be quiet.', 'Read the small print. There is always something in the small print.', 'I leave without goodwill on the balance sheet, but with plenty of it.'],
  },
  rd: {
    open: ['My last experiment is called retirement. I expect a clear result.', 'I have cleaned out the lab. There was a shoe in the freezer, and I no longer remember why.', 'For once I am finishing a project on time.', 'I came here with questions and leave with better ones, which in my work is called success.'],
    balanced: 'Half of what we tried didn\u2019t work. Without that half, you would never have had the other one.', mad: 'You raised your voice at a meeting once. I wrote it down as an observation and not as a finding.', grew: f => `We sold for ${f.was} a year when I came, and ${f.now} now. I can\u2019t prove that it was us, and it would be bad science to claim it.`, fell: f => `We sold for ${f.was} a year when I came, and ${f.now} now. A result nobody wanted is still a result, and it tells you where to look.`,
    close: ['Never stop a project because it is boring. Stop it because it is wrong.', 'Everything we learned is in the results. Please read the ones that say no as well.', 'If somebody is completely sure, ask how they measured it.', 'I am taking up pottery. There is no control group.'],
  },
  land: {
    open: ['I am writing this from the office here, with the window open. You should have come to see it more often.', 'The sign on our door still has your name on it, and I have polished it one last time.', 'For years I have explained home to this country, and this country to home. Today I stop translating.', 'I have handed over the keys, the alarm code and the good caf\u00e9 around the corner.'],
    cautious: 'I took small steps. People here don\u2019t like a stranger who shouts, and after a while we weren\u2019t strangers.', balanced: 'I listened to the customers here first and to the head office second. Most of the time you both wanted the same thing.', bold: 'I didn\u2019t always wait for the head office to wake up. You gave me a free hand, and I used both.',
    mad: 'You raised your voice on the phone once. The line was bad, so I chose to hear something nicer.', grew: f => `We sold for ${f.was} a year here when I started, and ${f.now} now. People say the name without asking how to spell it.`, fell: f => `We sold for ${f.was} a year here when I started, and ${f.now} now. This market is harder than it looks on a map.`,
    close: ['Come and visit. The coffee is better here.', 'Don\u2019t let anyone at home set the price here without walking down the street first.', 'The plant in the window is called Birgit. Water her on Mondays.', 'I am staying in the country. You sent me to it, and it turned out to be mine.'],
  },
};
/** The voice for a job. Without own production the production manager buys. */
export const voice = (s, g) => V[Ld.of(g.id) ? 'land' : g.id === 'production' && E.buys(s) ? 'buying' : g.id] || V.ceo;
/** The email: a subject and its paragraphs. */
export function letter(s, g) {
  const v = voice(s, g), f = facts(s, g), turn = Math.max(0, (g.no || 1) - 1), from = (s.seed >>> 0) % 4, pick = (l, k) => l[(from * k + turn) % l.length], money = f.was && { was: about(f.was.sales), now: about(f.now.sales) }, style = v[P.kind(g.t ?? 0)] || v.balanced;
  const time = f.n ? `I have been here for ${span(f.n)}. ` : '', k = f.best && Ord.KEYS[f.best.x.key], bad = f.worst && Ord.KEYS[f.worst.x.key], lower = t => t[0].toLowerCase() + t.slice(1);
  const proud = k ? [`What I am proudest of is ${E.dated(f.best.x.m)}, when I changed the ${lower(k.name)} from ${lower(k.show(f.best.x.from))} to ${lower(k.show(f.best.x.to))}.`, `I still think about ${E.dated(f.best.x.m)} and the ${lower(k.name)}, from ${lower(k.show(f.best.x.from))} to ${lower(k.show(f.best.x.to))}. That one went well.`][turn % 2] : f.top && f.n ? `The best month we had was ${E.dated(f.top.m)}, when we made ${about(f.top.pl.net)}.` : '';
  const sorry = bad ? [`I would like to have ${E.dated(f.worst.x.m)} back, when I changed the ${lower(bad.name)}.`, `What I did with the ${lower(bad.name)} in ${E.dated(f.worst.x.m)} was not my finest hour.`][(turn + 1) % 2] : f.loss && f.n ? `${E.dated(f.loss.m)} was the worst, with a loss of ${about(-f.loss.pl.net)}. We got through it.` : '';
  const change = money && money.was !== money.now ? (f.now.sales > f.was.sales ? v.grew : v.fell)(money) : '', p = [pick(v.open, 1), [time + change, style].filter(Boolean).join(' ').trim(), [proud, sorry].filter(Boolean).join(' '), g.mad ? v.mad : '', g.next ? `${g.next} takes over now. Be kind to them in the beginning.` : '', pick(v.close, 3)];
  return { s: ['Goodbye, and thank you', 'My last day', 'Before I hand in the key', 'Thank you for the years'][(from + turn + Math.max(0, Object.keys(V).indexOf(g.id))) % 4], b: p.filter(Boolean), list: numbers(s, g, f) };
}
