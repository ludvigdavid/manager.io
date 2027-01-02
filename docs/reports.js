// The three reports as plain descriptions: which rows, in which groups, and what each row means.
import { COMPANY as C } from './company.js';
import { bridge } from './engine.js';
import { LEVELS } from './budget.js';


export const TEXT = {
  online: ['Online sales', 'Pairs sold directly to customers, at the price after any promotion. The money arrives the same month.'],
  wholesale: ['Sales to retailers', `Shops pay ${Math.round(C.wholesaleShare * 100)}% of your price, and they pay after the time you chose in Strategy. Large one-off orders are included here.`],
  abroad: ['Sales abroad', 'Sales in the other countries, turned into kronor at the exchange rate of the month.'],
  goodsAbroad: ['Goods sold abroad', 'What the pairs that were sold abroad cost to make or buy.'],
  export: ['Freight, customs and returns abroad', 'Freight and customs for every pair, the pairs that are sent back, and what an agent keeps.'],
  adsAbroad: ['Marketing abroad', 'The ads in the other countries.'],
  officeAbroad: ['Offices abroad', 'The country manager, office, customer service and bookkeeping in each country, and what it costs to open or close one.'],
  revenue: ['Revenue', 'Everything you invoiced this month. It is not the same as money received.'],
  material: ['Material and goods', 'What the pairs that were sold cost to buy: the material, or the supplier\u2019s price for finished pairs. Pairs still in stock are not a cost yet, and it makes no difference when the invoice is paid.'],
  gross: ['Gross profit', 'Level 1. Sales minus the cost of goods. It depends on your price, what a pair costs and how much goes to shops at the lower price.'],
  making: ['Production staff', 'Wages for the time it took to make the pairs that were sold.'],
  idle: ['Spare production time', 'Wages for production staff who had nothing to make. Lower it by making more or by having fewer staff.'],
  shipping: ['Deliveries and returns', `Freight, card fees and returns for every pair sold online. The cost per pair follows the delivery time you chose in Strategy.`],
  lineRent: ['Space for production lines', 'The rent for each line, and repairs of those that are older than five years.'],
  depreciation: ['Depreciation', 'Wear on equipment. A production line is paid for once, but its cost is spread over five years. No money leaves the account.'],
  disposal: ['Gain or loss on sold equipment', 'What a buyer paid for a production line, minus its book value. It is outside EBITDA, because selling equipment isn\u2019t what the company does for a living.'],
  impairment: ['Goodwill written down', 'When the business no longer earns enough to be worth what was paid for a company, the goodwill is lowered. No money leaves the account, it doesn\u2019t lower the tax, and it is never written up again.'],
  goodwill: ['Goodwill', 'What you paid for a company beyond what can be counted, such as its name and its customers. It is tested in June and December, and written down if the business earns too little.'],
  shares: ['Shares in other companies', 'Parts of competitors. Under 20% they stand at what they could be sold for now. From 20% they stand at what you paid, plus your part of the profits since then and less the dividends.'],
  sharesResult: ['Result from shares', 'Under 20%: dividends, and how the value has changed. From 20%: your part of the company\u2019s profit, whether it is paid out or not. It isn\u2019t taxed, because the company has already paid its tax.'],
  sharesBack: ['Result from shares', 'It is taken away here, because it isn\u2019t paid in cash. Dividends are shown under investing activities.'],
  minority: ['Minority owners', 'What belongs to those who own the rest of the companies you control.'], minorityNet: ['Of which minority owners', 'The part of the profit that belongs to those who own the rest of the companies you control.'], mine: ['Of which yours', 'The same net profit as in the company\u2019s own report.'],
  impaired: ['Goodwill written down', 'A cost in the income statement, but no money left the account. So it is added back.'],
  contribution: ['Profit after production', 'Level 2. What the shoes earn once they are made and delivered. This has to cover the whole overhead.'],
  marketing: ['Marketing', 'The channels you had running, plus trade fairs.'],
  salesStaff: ['Sales team', 'Salaries for the people who look after retailers.'],
  service: ['Customer service', 'People who answer questions and handle returns. Chosen in Strategy.'],
  rent: ['Premises', 'Office and shop floor.'],
  admin: ['Office and managers', 'Bookkeeping, systems and the managers you have hired. The office grows when the team gets bigger than four.'],
  bonus: ['Bonuses', 'For this year, by how it is going so far. A cost as the year goes, and paid in January.'],
  design: ['Product design and R&D', 'Work on a new model, and projects in R&D.'],
  losses: ['Customer losses', 'Invoices that were never paid because a shop closed, and the insurance against it.'],
  other: ['Other', 'Costs that come now and then: notice pay, moving, fees and fines.'],
  ebitda: ['EBITDA', 'Earnings before interest, taxes, depreciation and amortisation. What the business earns from running, before the cost of its equipment and its loans. Close to the cash it brings in, but stock and unpaid invoices are not counted.'],
  ebit: ['EBIT (operating profit)', 'Earnings before interest and taxes. EBITDA minus depreciation and any loss on sold equipment, so the equipment is paid for here. It shows how good the business is, no matter how it is financed.'],
  interest: ['Interest', 'On the loan and on any overdraft, minus what the bank pays on a large balance.'],
  pretax: ['EBT (profit before tax)', 'Earnings before taxes. Level 3, EBIT minus interest. What is left after overhead, salaries and the bank.'],
  tax: ['Tax', 'A fixed part of the profit for the year so far. It is paid in January.'],
  net: ['Net profit', 'What the company earned after everything.'],
  cash: ['Cash', 'Money in the bank. If the account is below zero it is an overdraft, and that is a debt.'],
  fixedAssets: ['Total fixed assets', 'What the company keeps and uses for years.'],
  currentAssets: ['Total current assets', 'What is expected to become cash within a year.'],
  receivables: ['Unpaid customer invoices', 'Sales to retailers that you have not been paid for yet.'],
  inventory: ['Stock', 'Finished pairs, valued at what they cost to make or buy.'],
  equipment: ['Equipment', 'Production lines, at cost minus wear so far.'],
  assets: ['Total assets', 'Everything the company owns.'],
  payables: ['Bills to suppliers', 'Material and shoes bought this month. The invoice is paid next month, after 30 days.'],
  taxDebt: ['Tax owed', 'Tax on profits so far this year, due in January.'],
  bonusDebt: ['Bonuses owed', 'Bonuses earned so far this year, paid in January.'],
  loan: ['Bank loan', 'What you still owe the bank.'],
  overdraft: ['Overdraft', 'What the account is below zero. If it goes past the limit, the company is bankrupt.'],
  longDebts: ['Total long-term liabilities', 'Debts that run for more than a year.'],
  shortDebts: ['Total current liabilities', 'Debts that have to be paid within a year.'],
  capital: ['Invested by the owner', 'The money the company was started with.'],
  earlier: ['Retained earnings', 'Profits and losses from earlier years, minus dividends.'],
  yearNet: ['Net profit for the year', 'The same figure as at the bottom of the income statement, from January.'],
  equity: ['Total equity', 'What belongs to you as the owner.'],
  retained: ['Profits kept', 'All profits and losses since the start, minus dividends.'],
  debts: ['Total equity and liabilities', 'Where the money behind the assets came from. Always equal to total assets.'],
  fromCustomers: ['Paid by customers', 'Online sales now, and retailers paying older invoices.'],
  toSuppliers: ['Paid to suppliers', 'Material and shoes, normally the month after you bought them.'],
  staff: ['Wages', 'Everyone\u2019s salaries, notice pay, and bonuses when they are paid.'],
  running: ['Rent, office and deliveries', 'Regular costs, paid the same month.'],
  wear: ['Depreciation', 'Wear on equipment. A cost in the income statement, but no money left the account. So it is added back.'],
  sold: ['Gain or loss on sold equipment', 'It is taken away here, because the whole price is shown under investing activities.'],
  before: ['Before changes in working capital', 'The cash the business itself brought in, before stock, invoices and supplier bills changed.'],
  dInventory: ['Change in stock', 'Negative when more money is tied up in shoes.'],
  dReceivables: ['Change in unpaid customer invoices', 'Negative when shops owe you more than before.'],
  dPayables: ['Change in supplier bills', 'Positive when you have bought material or shoes that are paid for next month.'],
  dBonus: ['Change in bonuses owed', 'Positive while the year\u2019s bonuses are earned, negative in January when they are paid.'],
  operating: ['Cash flow from operating activities', 'What the business brings in or uses by itself.'],
  investing: ['Cash flow from investing activities', 'Money put into equipment, minus what sold equipment brought in.'],
  financing: ['Cash flow from financing activities', 'Money from and to the bank and the owner.'],
  change: ['Change in cash', 'All three parts together.'],
  open: ['Cash at the start', 'The same figure as at the end of the month before.'], close: ['Cash at the end', 'The same figure as in the balance sheet, where an overdraft is shown as a debt.'],
};
export const PLRows = [['online', 'wholesale', 'abroad', 'revenue', 'material', 'goodsAbroad', 'gross'], ['making', 'idle', 'shipping', 'export', 'lineRent', 'contribution'], ['marketing', 'adsAbroad', 'salesStaff', 'service', 'rent', 'admin', 'officeAbroad', 'bonus', 'design', 'losses', 'other', 'ebitda', 'depreciation', 'disposal', 'impairment', 'sharesResult', 'ebit', 'interest', 'pretax'], ['tax', 'net', 'minorityNet', 'mine']];
export const PLNames = [...LEVELS.map((l, i) => `${i + 1}. ${l.name}`), 'Tax and result'];
export const PLSums = new Set(['revenue', 'gross', 'contribution', 'ebitda', 'ebit', 'pretax', 'net', 'fixedAssets', 'currentAssets', 'assets', 'equity', 'longDebts', 'shortDebts', 'debts', 'before', 'operating', 'investing', 'financing', 'change', 'close']);
/** The bottom lines, with the heavier rule. */
export const grand = new Set(['assets', 'debts', 'net', 'close']);
const CFNames = { cf_marketing: 'Marketing', cf_interest: 'Interest', cf_tax: 'Tax', cf_equipment: 'Equipment bought and sold', cf_loan: 'Loan taken or repaid', cf_deals: 'Companies and shares bought', cf_shares: 'Dividends from shares', cf_minority: 'Dividends to minority owners', cf_dividend: 'Dividend to you' };
export const nameOf = k => CFNames[k] || TEXT[k.replace('cf_', '')][0];
export const textOf = k => ({ cf_dividend: 'Your share of last year\u2019s profit as owner, paid in January. It is not a cost, it comes out of equity.', cf_tax: 'Last year\u2019s tax, paid in January.', cf_equipment: 'Paid in full when you buy a line, even though the cost is spread over five years in the income statement. When you sell one, the whole price comes in here.', cf_shares: 'Your part of what the companies paid to their owners.', cf_minority: 'What companies you control paid to those who own the rest.', cf_deals: 'What you paid for a competitor or a part of one, less the cash that came with it and what was sold at once. The loans you took over are not in here, but in the balance sheet.', cf_loan: 'New borrowing minus repayments. A loan is not income.', cf_marketing: 'Paid the same month.', cf_interest: 'Paid to the bank every month.' })[k] || TEXT[k.replace('cf_', '')][1];
// The order of an annual report: fixed assets before current, cash last; equity, long-term and then current liabilities.
export const balanceRows = [['goodwill', 'equipment', 'shares', 'fixedAssets'], ['inventory', 'receivables', 'cash', 'currentAssets'], ['assets'], ['capital', 'earlier', 'yearNet', 'minority', 'equity'], ['loan', 'longDebts'], ['payables', 'taxDebt', 'bonusDebt', 'overdraft', 'shortDebts'], ['debts']];
/** Rows that are shown also when they are zero. */
export const always = new Set(['open', 'pretax', 'equipment', 'inventory', 'receivables', 'cash', 'capital', 'yearNet', 'loan', 'payables', 'taxDebt']);
export const balanceNames = ['Fixed assets', 'Current assets', null, 'Equity', 'Long-term liabilities', 'Current liabilities', null];
export const cashRows = [['pretax', 'wear', 'sold', 'impaired', 'sharesBack', 'cf_tax', 'before', 'dInventory', 'dReceivables', 'dPayables', 'dBonus', 'operating'], ['cf_equipment', 'cf_deals', 'cf_shares', 'investing'], ['cf_loan', 'cf_dividend', 'cf_minority', 'financing'], ['change', 'open', 'close']];
export const cashNames = ['Operating activities', 'Investing activities', 'Financing activities', 'Cash'];
export const paidRows = [['cf_fromCustomers', 'cf_toSuppliers', 'cf_staff', 'cf_marketing', 'cf_running', 'cf_interest', 'cf_tax', 'operating']];
const moved = (h, k) => h.b[k] - h.open[k];
const MADE = {
  cash: h => Math.max(0, h.b.cash), overdraft: h => Math.max(0, -h.b.cash),
  shares: h => h.b.shares || 0, minority: h => h.b.minority || 0, sharesResult: h => h.pl.shares || 0, sharesBack: h => -(h.pl.shares || 0), minorityNet: h => -(h.pl.minority || 0), mine: h => (h.pl.minority ? h.pl.mine : 0),
  fixedAssets: h => h.b.equipment + (h.b.goodwill || 0) + (h.b.shares || 0), currentAssets: h => h.b.inventory + h.b.receivables + Math.max(0, h.b.cash), assets: h => MADE.fixedAssets(h) + MADE.currentAssets(h),
  yearNet: h => h.yearNet || 0, earlier: h => h.b.retained - (h.yearNet || 0), equity: h => h.b.capital + h.b.retained + (h.b.minority || 0),
  longDebts: h => h.b.loan, shortDebts: h => h.b.payables + h.b.taxDebt + (h.b.bonusDebt || 0) + MADE.overdraft(h), debts: h => MADE.equity(h) + MADE.longDebts(h) + MADE.shortDebts(h),
  wear: h => -h.pl.depreciation, sold: h => -h.pl.disposal, impaired: h => -(h.pl.impairment || 0), before: h => h.pl.pretax - h.pl.depreciation - h.pl.disposal - (h.pl.impairment || 0) - (h.pl.shares || 0) + h.cf.tax, dInventory: h => -moved(h, 'inventory') + (h.taken?.inventory || 0), dReceivables: h => -moved(h, 'receivables'), dPayables: h => moved(h, 'payables'), dBonus: h => (h.b.bonusDebt || 0) - (h.open.bonusDebt || 0),
  operating: h => MADE.before(h) + MADE.dInventory(h) + MADE.dReceivables(h) + MADE.dPayables(h) + MADE.dBonus(h), investing: h => h.cf.equipment + (h.cf.deals || 0) + (h.cf.shares || 0), financing: h => h.cf.loan + h.cf.dividend + (h.cf.minority || 0),
  change: h => MADE.operating(h) + MADE.investing(h) + MADE.financing(h), open: h => h.open.cash, close: h => h.b.cash,
};
export const valueOf = (h, k) => k.startsWith('cf_') ? h.cf[k.slice(3)] || 0 : k in MADE ? MADE[k](h) : k in h.pl ? h.pl[k] : h.b[k] ?? 0;
/** A month together with the net profit of its year so far, which the balance sheet shows on its own line. */
export const withYear = (h, history) => ({ ...h, yearNet: history.slice(h.m - h.m % 12, h.m + 1).reduce((a, x) => a + (x.pl.mine ?? x.pl.net), 0) });
export { bridge };
/** One bridge line as a sentence, worded for its direction. */
const WHY = {
  'Wear on equipment, not paid in cash': ['Wear on equipment costs no cash', ''],
  'Unpaid customer invoices': ['Shops paid older invoices', 'Shops have not paid you yet'],
  'Money tied up in stock': ['You sold from stock already paid for', 'Money went into stock'],
  'Bills not yet paid': ['Suppliers are paid next month', 'You paid last month\u2019s suppliers'],
  'Tax not yet paid': ['Tax is paid later', 'You paid tax'],
  'Bonuses not yet paid': ['Bonuses are paid in January', 'You paid last year\u2019s bonuses'],
  'Equipment bought and sold': ['You sold equipment', 'You bought equipment'],
  'Gain or loss on sold equipment': ['The loss on sold equipment costs no cash by itself', 'The gain on sold equipment is counted with the price'],
  'Goodwill written down': ['Writing down goodwill costs no cash', ''],
  'Result from shares, not paid in cash': ['The loss on shares costs no cash', 'The result from shares isn\u2019t paid in cash'],
  'Dividends from shares': ['You got dividends', ''],
  'Companies and shares bought': ['You sold shares', 'You bought shares in a company'],
  'Dividend to you': ['', 'You took a dividend'],
  Loan: ['You borrowed money', 'You repaid the loan'],
};
export const because = ([name, n]) => WHY[name][n > 0 ? 0 : 1] || name;
