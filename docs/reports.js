// The three reports as plain descriptions: which rows, in which groups, and what each row means.
import { COMPANY as C } from './company.js';
import { bridge } from './engine.js';
import { LEVELS } from './budget.js';


export const TEXT = {
  online: ['Online sales', 'Pairs sold directly to customers, at the price after any promotion. The money arrives the same month.'],
  wholesale: ['Sales to retailers', `Shops pay ${Math.round(C.wholesaleShare * 100)}% of your price, and they pay after the time you chose in Strategy. Large one-off orders are included here.`],
  revenue: ['Revenue', 'Everything you invoiced this month. It is not the same as money received.'],
  material: ['Material', 'Material in the pairs that were sold. Pairs still in stock are not a cost yet.'],
  gross: ['Gross profit', 'Level 1. Sales minus material. It depends on your price, the material and how much goes to shops at the lower price.'],
  making: ['Production staff', 'Wages for the time it took to make the pairs that were sold.'],
  idle: ['Spare production time', 'Wages for production staff who had nothing to make. Lower it by making more or by having fewer staff.'],
  shipping: ['Deliveries and returns', `Freight, card fees and returns for every pair sold online. The cost per pair follows the delivery time you chose in Strategy.`],
  lineRent: ['Space for production lines', `${C.line.rent} kr a month for each line.`],
  depreciation: ['Wear on equipment', 'A production line is paid for once, but its cost is spread over five years. This is depreciation. No money leaves the account.'],
  contribution: ['Profit after production', 'Level 2. What the shoes earn once they are made and delivered. This has to cover the whole overhead.'],
  marketing: ['Marketing', 'The channels you had running, plus trade fairs.'],
  salesStaff: ['Sales team', 'Salaries for the people who look after retailers.'],
  service: ['Customer service', 'People who answer questions and handle returns. Chosen in Strategy.'],
  rent: ['Premises', 'Office and shop floor.'],
  admin: ['Office and management', 'Managing director, bookkeeping, systems. Grows when the team gets bigger than four.'],
  design: ['Product design', 'Work on a new model.'],
  other: ['Other', 'Notice pay, unpaid invoices and fees.'],
  interest: ['Interest', 'On the loan and on any overdraft.'],
  pretax: ['Profit before tax', 'Level 3. What is left after overhead, salaries and the bank.'],
  tax: ['Tax', '20.6% of the profit for the year so far. It is paid in January.'],
  net: ['Net profit', 'What the company earned after everything.'],
  cash: ['Cash', 'Money in the bank. If it falls below the overdraft limit, the company is bankrupt.'],
  receivables: ['Unpaid customer invoices', 'Sales to retailers that you have not been paid for yet.'],
  inventory: ['Stock', 'Finished pairs, valued at what they cost to make.'],
  equipment: ['Equipment', 'Production lines, at cost minus wear so far.'],
  assets: ['Total assets', 'Everything the company owns.'],
  payables: ['Bills to suppliers', 'Material bought this month and paid for next month.'],
  taxDebt: ['Tax owed', 'Tax on profits so far this year, due in January.'],
  loan: ['Bank loan', 'What you still owe the bank.'],
  capital: ['Invested by the owner', 'The money the company was started with.'],
  retained: ['Profits kept', 'All profits and losses since the start, minus dividends.'],
  debts: ['Total debts and equity', 'Where the money behind the assets came from. Always equal to total assets.'],
  fromCustomers: ['Paid by customers', 'Online sales now, and retailers paying older invoices.'],
  toSuppliers: ['Paid to suppliers', 'Material, normally the month after you bought it.'],
  staff: ['Wages', 'Production, sales, customer service and notice pay.'],
  running: ['Rent, office and deliveries', 'Regular costs, paid the same month.'],
  open: ['Cash at the start', ''], close: ['Cash at the end', 'The same figure as in the balance sheet.'],
};
export const PLRows = [['online', 'wholesale', 'revenue', 'material', 'gross'], ['making', 'idle', 'shipping', 'lineRent', 'depreciation', 'contribution'], ['marketing', 'salesStaff', 'service', 'rent', 'admin', 'design', 'other', 'interest', 'pretax'], ['tax', 'net']];
export const PLNames = [...LEVELS.map((l, i) => `${i + 1}. ${l.name}`), 'Tax and result'];
export const PLSums = new Set(['revenue', 'gross', 'contribution', 'pretax', 'net', 'assets', 'debts', 'close']);
const CFNames = { cf_marketing: 'Marketing', cf_interest: 'Interest', cf_tax: 'Tax', cf_equipment: 'Equipment bought', cf_loan: 'Loan taken or repaid', cf_dividend: 'Dividend to you' };
export const nameOf = k => CFNames[k] || TEXT[k.replace('cf_', '')][0];
export const textOf = k => ({ cf_dividend: 'Your share of last year\u2019s profit as owner, paid in January. It is not a cost, it comes out of equity.', cf_tax: 'Last year\u2019s tax, paid in January.', cf_equipment: 'Paid in full when you buy a line, even though the cost is spread over five years in the income statement.', cf_loan: 'New borrowing minus repayments. A loan is not income.', cf_marketing: 'Paid the same month.', cf_interest: 'Paid to the bank every month.' })[k] || TEXT[k.replace('cf_', '')][1];
export const balanceRows = () => [['cash', 'receivables', 'inventory', 'equipment', 'assets'], ['payables', 'taxDebt', 'loan', 'capital', 'retained', 'debts']];
export const cashRows = h => [['open'], ['cf_fromCustomers', 'cf_toSuppliers', 'cf_staff', 'cf_marketing', 'cf_running', 'cf_interest', 'cf_tax'], ['cf_equipment', 'cf_loan', 'cf_dividend'], ['close']];
export function valueOf(h, k) {
  if (k.startsWith('cf_')) return h.cf[k.slice(3)];
  if (k in h.pl) return h.pl[k];
  if (k === 'open') return h.open.cash; if (k === 'close') return h.b.cash;
  if (k === 'assets') return h.b.cash + h.b.receivables + h.b.inventory + h.b.equipment;
  if (k === 'debts') return h.b.payables + h.b.taxDebt + h.b.loan + h.b.capital + h.b.retained;
  return h.b[k];
}
export { bridge };
/** One bridge line as a sentence, worded for its direction. */
const WHY = {
  'Wear on equipment, not paid in cash': ['Wear on equipment costs no cash', ''],
  'Unpaid customer invoices': ['Shops paid older invoices', 'Shops have not paid you yet'],
  'Money tied up in stock': ['You sold from stock already paid for', 'Money went into stock'],
  'Bills not yet paid': ['Suppliers are paid next month', 'You paid last month\u2019s suppliers'],
  'Tax not yet paid': ['Tax is paid later', 'You paid tax'],
  'Bought equipment': ['', 'You bought equipment'],
  'Dividend to you': ['', 'You took a dividend'],
  Loan: ['You borrowed money', 'You repaid the loan'],
};
export const because = ([name, n]) => WHY[name][n > 0 ? 0 : 1] || name;
