// The yearly reports that every company has to make public: what they sold for, what was left and what they own. The same lines for the player and the competitors.
// It is short, as a public report is: the costs come in a few large sums, so ads, pairs and what a pair costs can't be read from it. Pure functions.
import { COMPANY as C } from './company.js';
import * as E from './engine.js';

const LINES = {
  rev: ['Revenue', 'What the company invoiced during the year, without VAT.'],
  goods: ['Material and goods', 'What the shoes that were sold cost to buy or make.'],
  gross: ['Gross profit', 'Revenue less the goods. It has to pay for everything else.'],
  other: ['Other external costs', 'Rent, freight, ads, new models and the office in one sum. The law doesn\u2019t ask for more detail, so a competitor never shows what it spends on ads.'],
  staff: ['Staff costs', 'Salaries and what comes with them, except the hours that went into the shoes.'],
  ebitda: ['EBITDA', 'What the business itself gives, before wear on the equipment, interest and tax.'],
  wear: ['Depreciation', 'Wear on machines and other things that last for years. No money leaves the account.'],
  ebit: ['EBIT', 'Operating profit. The best line to compare two companies on, since it leaves out how they are financed.'],
  interest: ['Interest', 'What the loans and the overdraft cost.'],
  pre: ['EBT', 'Profit before tax.'], tax: ['Tax', 'Tax on the year\u2019s profit.'], net: ['Net profit', 'What is left for the owners. It is added to equity.'],
  gear: ['Equipment', 'Production lines at what they cost, less the wear so far. A company that buys finished shoes has little or nothing here.'],
  stock: ['Inventory', 'Shoes and material that hadn\u2019t been sold on 31 December.'], owed: ['Accounts receivable', 'What shops had not paid yet.'],
  cash: ['Cash and bank', 'Money in the account on 31 December. It can be gone in January.'], assets: ['Total assets', 'Everything the company owns.'],
  cap: ['Share capital', 'What the owners have put in.'], earlier: ['Profits kept from before', 'Earlier profits and losses that have not been paid out.'],
  year: ['Net profit for the year', 'The same figure as in the income statement.'], equity: ['Total equity', 'What the company owns less what it owes. Divided by total assets it gives the solidity.'],
  loan: ['Bank loan', 'What the company has borrowed.'], bills: ['Other debts', 'Bills, tax and wages that fall due soon, and any overdraft.'], debts: ['Total equity and liabilities', 'Where the money comes from. Always the same as total assets.'],
};
export const nameOf = k => LINES[k][0], textOf = k => LINES[k][1];
export const PAGES = {
  pl: ['Income statement', [['Gross profit', ['rev', 'goods', 'gross']], ['Operating profit', ['other', 'staff', 'ebitda', 'wear', 'ebit']], ['Result', ['interest', 'pre', 'tax', 'net']]]],
  bs: ['Balance sheet', [['Assets', ['gear', 'stock', 'owed', 'cash', 'assets']], ['Equity', ['cap', 'earlier', 'year', 'equity']], ['Liabilities', ['loan', 'bills', 'debts']]]],
};
export const SUMS = new Set(['gross', 'ebitda', 'ebit', 'pre', 'net', 'assets', 'equity', 'debts']), GRAND = new Set(['net', 'assets', 'debts']);
/** Costs are kept as negative figures, as in the player's own reports. */
function whole(x, b) {
  const gross = x.rev + x.goods, ebitda = gross + x.other + x.staff, ebit = ebitda + x.wear, pre = ebit + x.interest, net = pre + x.tax;
  const cash = Math.max(0, b.cash), bills = b.bills + Math.max(0, -b.cash), assets = b.gear + b.stock + b.owed + cash, equity = assets - b.loan - bills;
  return { ...x, gross, ebitda, ebit, pre, net, gear: b.gear, stock: b.stock, owed: b.owed, cash, assets, cap: b.cap, earlier: equity - b.cap - net, year: net, equity, loan: b.loan, bills, debts: assets };
}
/** A competitor's reports, the latest first: { y, months, ...lines }. Year 0 is the year before the player started. */
export const theirs = v => (v.books || []).map(k => ({ y: k.y, months: k.n, ...whole({ rev: k.rev, goods: -k.goods, other: -k.other, staff: -k.staff, wear: -k.wear, interest: -k.interest, tax: -k.tax }, k.b) })).sort((a, b) => b.y - a.y);
/** The player's own, for a whole year that has been closed. */
export function yours(s, y) {
  const l = (s.own || s.history).filter(h => E.yearOf(h.m) === y); if (l.length < 12) return null; const p = k => l.reduce((a, h) => a + (h.pl[k] || 0), 0), b = l[11].b, sum = (...k) => k.reduce((a, x) => a + p(x), 0);
  const rev = sum('online', 'wholesale', 'abroad'), goods = sum('material', 'goodsAbroad', 'making'), staff = sum('idle', 'salesStaff', 'service', 'bonus'), wear = sum('depreciation', 'impairment'), interest = p('interest'), tax = p('tax'), net = p('net') || rev + goods + staff + wear + interest + tax + sum('shipping', 'export', 'lineRent', 'marketing', 'adsAbroad', 'rent', 'admin', 'officeAbroad', 'design', 'losses', 'other', 'disposal');
  return { y, months: 12, ...whole({ rev, goods, other: net - rev - goods - staff - wear - interest - tax, staff, wear, interest, tax }, { gear: b.equipment + (b.goodwill || 0) + (b.shares || 0), stock: b.inventory, owed: b.receivables, cash: b.cash, cap: b.capital, loan: b.loan, bills: b.payables + b.taxDebt + (b.bonusDebt || 0) }) };
}
/** Shares that a reader works out from a report. Only offered in Learning; otherwise the player does it. */
export const LEARN = [
  ['Growth', 'Compare revenue with the year before. Is it gaining customers or losing them?', (x, o) => (o && o.months === x.months && o.rev ? (x.rev / o.rev - 1) * 100 : null)],
  ['Gross margin', 'Gross profit divided by revenue. A high share means a price well above what the shoes cost.', x => x.gross / x.rev * 100],
  ['Operating margin', 'EBIT divided by revenue. A company with a thin margin can\u2019t lower its price for long.', x => x.ebit / x.rev * 100],
  ['Solidity', 'Equity divided by total assets. With little of its own money, a bad year can be the last.', x => x.equity / Math.max(1, x.assets) * 100],
  ['Stock against sales', 'Inventory divided by revenue. A growing share can mean shoes that don\u2019t sell, and a sale to come.', x => x.stock / x.rev * 100],
];
