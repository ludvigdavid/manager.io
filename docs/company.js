// Everything that is specific to the company. Swap this file to play another business.
export const COMPANY = {
  defaultName: 'Nord Sneakers',
  product: 'sneakers', unit: 'pair', units: 'pairs',
  // January to December
  season: [0.82, 0.85, 1.05, 1.18, 1.2, 1.0, 0.86, 1.06, 1.08, 0.98, 1.1, 1.3],
  // What it costs to be seen, compared with an ordinary month
  adSeason: [0.82, 0.88, 0.95, 1, 1.02, 1, 0.9, 0.95, 1, 1.05, 1.25, 1.32],
  price: { min: 300, max: 2500, step: 10, start: 990, months: 6 },
  wholesaleShare: 0.65, // what a retailer pays, as a share of the online price
  qualities: [
    { id: 'basic', name: 'Basic', note: 'Synthetic upper, simple sole', material: 150, buy: 390, ref: 790, target: 38, reach: 1.6 },
    { id: 'standard', name: 'Standard', note: 'Leather mix, cushioned sole', material: 245, buy: 520, ref: 1000, target: 56, reach: 1 },
    { id: 'premium', name: 'Premium', note: 'Full leather, made to be resoled', material: 370, buy: 700, ref: 1340, target: 80, reach: 0.5 },
  ],
  // small: only for a company without its own production, when the owner does most of it
  channels: [
    // cost is an ordinary month. cpm: kronor for a thousand views, ctr: share of the views that are clicked, buy: how likely a click is to become an order
    { id: 'own', name: 'Your own posts', note: 'You post and answer yourself. Free, but few see it', cost: 0, aware: 0.8, brand: 0, small: true },
    { id: 'social', name: 'Online ads', note: 'Quick reach, fades quickly', cost: 25000, most: 150000, step: 1000, aware: 7, brand: 0, cpm: 100, ctr: 0.012, buy: 1 },
    { id: 'creators', name: 'Creators and athletes', note: 'Reach, clicks and a little reputation', cost: 55000, most: 250000, step: 5000, aware: 11, brand: 1, cpm: 180, ctr: 0.009, buy: 1.4 },
    { id: 'outdoor', name: 'Outdoor and transit', note: 'Broad reach at a high price. Can\u2019t be clicked', cost: 110000, most: 400000, step: 10000, aware: 18, brand: 1, cpm: 90 },
    { id: 'community', name: 'Running clubs and events', note: 'Little reach, builds reputation. Can\u2019t be clicked', cost: 35000, most: 150000, step: 5000, aware: 3, brand: 3 },
  ],
  ads: { buy: 0.016, organic: 0.9 }, // share of the clicks that buy in an ordinary month, and how much of the demand comes without a click
  promos: [
    { id: 'none', name: 'No promotion', note: 'Full price online', cut: 0, lift: 1, brand: 0 },
    { id: 'members', name: 'Member offer, 10% off', note: 'A small lift, easy on reputation', cut: 0.1, lift: 1.08, brand: -0.5 },
    { id: 'sale', name: 'Sale, 25% off', note: 'Clears stock, wears on reputation', cut: 0.25, lift: 1.15, brand: -4 },
  ],
  // Strategic choices. cost for delivery is per online pair, for service per month.
  delivery: [
    { id: 'slow', name: 'Economy, 5 to 7 days', short: '5\u20137 days', cost: 48, sat: 0, note: 'Cheapest, but customers wait' },
    { id: 'standard', name: 'Standard, 3 to 4 days', short: '3\u20134 days', cost: 65, sat: 12, note: 'What most shops offer' },
    { id: 'express', name: 'Express, 1 to 2 days', short: '1\u20132 days', cost: 95, sat: 24, note: 'Costs more on every online pair' },
  ],
  service: [
    { id: 'self', name: 'Help pages only', short: 'Help pages', people: 0, cost: 0, sat: 0, note: 'Customers find the answer themselves' },
    { id: 'desk', name: 'Service desk', short: 'Service desk', people: 1, cost: 38000, sat: 12, note: 'One person answers questions and returns' },
    { id: 'personal', name: 'Personal service', short: 'Personal', people: 3, cost: 114000, sat: 22, note: 'Three people, quick answers and size advice' },
  ],
  terms: [
    { id: 'now', name: 'Pay on delivery', short: 'On delivery', months: 0, lift: 0.88, note: 'Cash at once, but shops order less' },
    { id: '30', name: '30 days', short: '30 days', months: 1, lift: 1, note: 'What shops are used to' },
    { id: '60', name: '60 days', short: '60 days', months: 2, lift: 1.08, note: 'Shops order more, your cash waits' },
  ],
  // Where the company is run from. Without its own production it buys finished pairs (buy, freight and customs included) and pays after 30 days.
  // room: pairs a month there is space and time for. bank: how much of the usual overdraft the bank allows. loan: what it always lends.
  // room: pairs that fit in storage. perLine: extra for each production line
  places: [
    { id: 'home', icon: 'home', name: 'Home', rent: 0, admin: 3000, room: 120, bank: 0.1, loan: 50000, note: 'You alone. Storage for 120 pairs, and no place for staff' },
    { id: 'store', icon: 'box', name: 'Small warehouse', rent: 14000, admin: 10000, room: 800, bank: 0.3, loan: 150000, note: 'Storage for 800 pairs, and room for people in sales and management' },
    { id: 'depot', icon: 'truck', name: 'Large warehouse', rent: 36000, admin: 16000, room: 2500, bank: 0.6, loan: 250000, note: 'Storage for 2 500 pairs. The supplier still makes the shoes' },
    { id: 'factory', icon: 'factory', name: 'Own production', rent: 40000, admin: 35000, room: 1000, perLine: 1000, bank: 1, loan: 400000, note: 'You make the shoes yourself, with your own lines and staff' },
  ],
  // Customers who come back. back: share of the waiting ones who order in an ordinary month. rest: months before anyone needs a new pair.
  // leave: share who go elsewhere each month at a satisfaction of 60, how much one point changes it, and the share of those turned away by an empty shelf.
  customers: { fresh: 0.86, back: 0.04, rest: 3, leave: { at60: 0.1, point: 0.002, least: 0.03, most: 0.2, refused: 0.6 } },
  move: { store: 20000, depot: 60000 }, // to a warehouse, once
  collection: 30000, // a new model picked from the supplier's collection, instead of model.cost
  home: { cash: { easy: 80000, normal: 40000, hard: 25000 }, awareness: 3, brand: -7 }, // the start from home
  line: { cost: 450000, capacity: 800, rent: 15000, life: 60 },
  worker: { wage: 40000, output: 250, name: 'production staff' },
  rep: { wage: 50000, retailers: 12 },
  overhead: { rent: 40000, admin: 35000, perHead: 7000, freeHeads: 4, rivals: 105000 }, // rivals: what a competitor pays for office and managers
  // Nobody is hired at the start. wage is a month's cost for the company.
  managers: [
    { id: 'cfo', name: 'CFO', icon: 'coins', wage: 70000, rate: 0.01, note: 'Goes through the result and the money in the monthly meeting, and knows what loans and your own money cost. Loans cost one percentage point less' },
    { id: 'production', name: 'Production manager', icon: 'factory', wage: 60000, output: 50, waste: 0.05, note: 'Sets the number of pairs from last month\u2019s orders and the season. Each person makes 300 pairs a month instead of 250, and 5% less material is wasted',
      buying: { name: 'Purchasing manager', icon: 'box', wage: 40000, saving: 0.05, note: 'Sets the number of pairs from last month\u2019s orders and the season, and gets a 5% lower price from the supplier' } },
    { id: 'sales', name: 'Sales manager', icon: 'store', wage: 60000, room: 1.25, lift: 1.1, note: 'The sales team can look after 25% more shops, and each shop orders 10% more' },
    { id: 'marketing', name: 'Marketing manager', icon: 'horn', wage: 45000, power: 1.3, note: 'Divides your ad budget between the channels from past results and gives advice. The same money reaches as far as 30% more would' },
    { id: 'ceo', name: 'CEO', icon: 'person', wage: 80000, lead: 0.4, note: 'Leads the other managers, sums up the meeting in three decisions and chooses when they disagree. What each manager adds becomes about 40% larger. That takes managers to lead, and a company large enough to carry the wage' },
  ],
  model: { cost: 240000, months: 3 },
  // The competitors, all invented. guess: how far off their forecasts are. every/at: how often and when they look at the price, which then holds for price.months.
  // renew: how old a model gets before it is replaced. flop: risk that a new one fails. saleAt: months of stock before a sale. never: no sales at all.
  rivals: [
    { id: 'pocket', icon: 'tag', name: 'Pocket Sneakers', idea: 'Lowest price', plan: 'Wants to be the cheapest and win on volume.', habit: 'Follows prices down without checking what a pair costs, so its margins are thin.', quality: 'basic', price: 760, way: 'cheapest', every: 3, at: 1, guess: 0.08, renew: 0.78, flop: 0.15, saleAt: 0.8, ads: 2, splash: 0, most: 4, safe: 1.4, borrows: false, follows: false, office: 0.02, care: 0, sat: 48, lift: 0,
      brand: 42, aware: 50, shops: 20, lines: 2, loan: 500000, cash: 700000, units: 500, fresh: 0.96 },
    { id: 'holm', icon: 'star', name: 'Holm & Vester', idea: 'Classic premium', plan: 'Sells well-made shoes at a high price and never runs a sale.', habit: 'Makes too few pairs and keeps its models too long, so customers are turned away.', quality: 'premium', price: 1420, way: 'proud', every: 6, at: 2, guess: -0.16, renew: 0.72, flop: 0.05, never: true, ads: 1, splash: 0, most: 3, safe: 2.2, borrows: false, follows: false, office: 0.05, care: 38000, sat: 72, lift: 2,
      brand: 74, aware: 48, shops: 18, lines: 1, loan: 0, cash: 900000, units: 260, fresh: 0.9 },
    { id: 'neon', icon: 'horn', name: 'Neon Lab', idea: 'Always new', plan: 'Lives on new models and big campaigns.', habit: 'Expects every model to be a hit, makes too many and ends up with sales and loans.', quality: 'standard', price: 1090, way: 'trend', every: 3, at: 0, guess: 0.22, renew: 0.95, flop: 0.35, saleAt: 0.75, ads: 4, splash: 0.12, most: 4, safe: 0.9, borrows: true, follows: false, office: 0.13, care: 0, sat: 56, lift: 4,
      brand: 55, aware: 58, shops: 12, lines: 2, loan: 900000, cash: 600000, units: 520, fresh: 1.04 },
    { id: 'midtown', icon: 'store', name: 'Midtown Shoes', idea: 'Safe middle', plan: 'Sells ordinary shoes in many shops and copies what works for others.', habit: 'Always reacts late, so it follows price changes and trends when they are nearly over.', quality: 'standard', price: 960, way: 'follow', every: 3, at: 2, guess: 0, renew: 0.84, flop: 0.1, saleAt: 0.9, ads: 1, splash: 0, most: 4, safe: 1.6, borrows: false, follows: true, office: 0.05, care: 38000, sat: 62, lift: 0,
      brand: 54, aware: 44, shops: 28, lines: 2, loan: 400000, cash: 800000, units: 420, fresh: 0.94 },
  ],
  // Choices when the company is started
  setup: {
    place: [
      { id: 'home', icon: 'home', name: 'From home', idea: 'from home', note: 'You alone, with a little money. You buy finished pairs from a supplier abroad and pay the invoice after 30 days. No rent, staff or production.' },
      { id: 'factory', icon: 'factory', name: 'With your own production', idea: 'with your own production', note: 'Premises, a production line and staff from the first day. More money, and a lot to pay every month.' },
    ],
    position: [
      { id: 'low', icon: 'tag', name: 'Low price', idea: 'affordable', note: 'Simple shoes that many can buy. Little is left on each pair, so volume matters.', quality: 'basic', price: 790, delivery: 'slow', workers: 3, brand: 46 },
      { id: 'value', icon: 'layers', name: 'Good value', idea: 'good-value', note: 'Solid shoes in the middle of the market. Easy to adjust in either direction.', quality: 'standard', price: 990, delivery: 'standard', workers: 2, brand: 52 },
      { id: 'premium', icon: 'star', name: 'Premium', idea: 'premium', note: 'Full leather, made to last. Fewer buyers, and they expect quality.', quality: 'premium', price: 1450, delivery: 'standard', workers: 2, brand: 60 },
    ],
    sales: [
      { id: 'online', icon: 'bag', name: 'Online only', idea: 'online', note: 'Full price and paid at once, but you must make yourself known.', reps: 0, retailers: 0, awareness: 50, channels: ['social'], terms: '30' },
      { id: 'both', icon: 'horn', name: 'Online and shops', idea: 'online and in shops', note: 'Two legs to stand on, with one salesperson from the start.', reps: 1, retailers: 8, awareness: 42, channels: ['social'], terms: '30' },
      { id: 'shops', icon: 'store', name: 'Mostly shops', idea: 'mostly in shops', note: 'Large orders at a lower price, paid after 30 days.', reps: 1, retailers: 18, awareness: 44, channels: ['social'], terms: '30', extraWorkers: 1 },
    ],
    // cash is added to what the difficulty gives
    money: [
      { id: 'own', icon: 'person', name: 'Your own money', idea: 'your own money', note: 'No loan and no interest, but less cash to start with.', loan: 0, cash: -150000 },
      { id: 'mix', icon: 'coins', name: 'Own money and a loan', idea: 'your own money and a loan', note: 'A normal loan and room to breathe.', loan: 400000, cash: 0 },
      { id: 'bank', icon: 'bank', name: 'Mostly borrowed', idea: 'mostly borrowed money', note: 'More cash to grow with, higher interest and lower solidity.', loan: 800000, cash: 300000 },
    ],
  },
};
