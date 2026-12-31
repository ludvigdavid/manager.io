// The tour of the four tabs and the tips shown the first time something is opened. Plain text only; app.js decides when and where they are shown.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';

const m = s => E.monthName(s.month);
/** One step for each tab, in the order of the tab bar. */
export const TOUR = [
  ['home', 'Home', s => `Your account, your product and the decisions for the month. Everything people want to tell you comes to the inbox. When you are done, press Close ${m(s)} and see what happened.`],
  ['plan', 'Plan', () => 'Every decision in one place, sorted by area, and tools for working out the price. Nothing is settled until you close the month, so try things out.'],
  ['money', 'Reports', () => 'The balance sheet, income statement, cash flow and budget. They fill up month by month.'],
  ['strategy', 'Strategy', () => 'Your targets, the competitors, the organisation, and business theory written about your own company.'],
];
/** Tips by the page or sheet they belong to. The first name is for app.js, never shown. */
export const TIPS = {
  home: s => `Tap an area to open it and change things right there. ${s.plan.make ? '' : `Start with ${E.buys(s) ? 'ordering' : 'making'} some shoes, because the shelves are empty.`}`,
  after: () => 'Tap the account to see what came in and went out. Reports and offers are in the inbox.',
  plan: () => 'These are the same decisions as on Home, only all of them at once. What can\u2019t be chosen yet says why.',
  bs: () => 'The balance sheet shows one single day: what the company owns, and who has paid for it. The two sides are always equal.',
  pl: () => 'The income statement shows if you earned anything during the month. Profit isn\u2019t the same as cash, because some of it hasn\u2019t been paid yet.',
  cf: () => 'The cash flow shows why the account went up or down. Look here when the profit is good and the account is still empty.',
  budget: () => 'The budget is your own plan for the year. After each month it is compared with what really happened.',
  aims: () => 'The targets are yours. Nobody stops you from missing them, but each January you see how the year went against them.',
  market: () => 'The competitors run their own companies, with their own ideas and mistakes. Tap one to see its price and its yearly report. The rest has to be found out with market research.',
  org: s => s.place === 'home' ? 'You are alone for now, and there is no place for staff at home. With a warehouse you can hire salespeople and managers here.' : 'Managers cost a salary each month. They tell you what they see, and can be given free rein in their own area. They aren\u2019t always right.',
  theory: () => 'Tap an idea to read it. The figures are your own and change as you play, so a page can say something else next year.',
  price: () => `A new price applies at once, but customers remember what they are used to. Price-conscious ones leave after a large rise, and small steps or a new model go down better. The pricing tools show what is left on a pair and what people would pay.`,
  make: s => `Pairs you don\u2019t sell stay on the shelf and tie up money. Pairs you don\u2019t have are lost sales, and some of those customers don\u2019t come back.${E.buys(s) ? E.supplier(s).credit ? ' The supplier is paid the month after.' : ' The supplier is paid when you order.' : ''}`,
  channels: () => 'Ads work at once and fade quickly. Raise one a little at a time, and see what the extra orders cost.',
  loan: () => 'A loan gives cash today and interest every month. It isn\u2019t income, so it never shows as a profit.',
  managers: () => 'Hire someone when there is more to watch than you have time for, and enough sales to carry the salary.',
  meeting: () => 'Each manager talks about their own area. They know more details than you do, but only see their part.',
};
/** Whether a tip is shown: the first time, and until the month is closed or it is put away. seen is kept in the settings, now is the company and month. */
export const due = (seen, id, now) => !!TIPS[id] && (seen[id] === undefined || seen[id] === now);
