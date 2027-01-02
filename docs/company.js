// Everything that is specific to the company. Swap this file to play another business.
export const COMPANY = {
  firstYear: 2027, // the first January is in this year
  defaultName: 'Nord Sneakers', country: 'Sweden',
  product: 'sneakers', unit: 'pair', units: 'pairs',
  // January to December
  season: [0.82, 0.85, 1.05, 1.18, 1.2, 1.0, 0.86, 1.06, 1.08, 0.98, 1.1, 1.3],
  // What customers at home care about, how much they like each kind of shoe, and how many they are. 1 is ordinary. climate.js changes these and many of the other figures in this file for each company
  prefs: { mix: { low: 1, mid: 1, high: 1 }, price: 1, name: 1, service: 1, habit: 1 }, taste: { basic: 1, standard: 1, premium: 1 }, size: 1,
  // The business cycle: how long and strong it is, how strong the slow trend between kinds of shoes is, the central bank's rate in ordinary times, and the risk that a shop fails in a month
  cycle: { length: 1, strong: 1, trend: 1, rate: 0.025, risk: 0.02 },
  // The raise in an ordinary year in percent, the part of the profit that goes to tax, how much likelier somebody quits for each percent they earn too little, and how fast others copy a shoe that sells
  inflation: 3, tax: 0.206, quits: 0.03, copying: 1,
  lineup: ['pocket', 'holm', 'neon', 'midtown'], // the competitors that are there from the start
  // What it costs to be seen, compared with an ordinary month
  adSeason: [0.82, 0.88, 0.95, 1, 1.02, 1, 0.9, 0.95, 1, 1.05, 1.25, 1.32],
  price: { min: 300, max: 2500, step: 10, start: 990, rivals: 6, rest: 6 },
  // What the owner lives on. The first year it comes from savings
  owner: { wage: 12000, after: 12 },
  // under: months with negative equity before the bank stops the company. rescue: what it lends beyond the usual in the month it gives you, as a share of the usual overdraft
  // solid: the solidity in percent a company with a loan must have left after a payout to the owner. dear: what each point under that adds to the rate on new loans
  bank: { under: 12, rescue: 1, solid: 25, dear: 0.0018, keep: 1000000, save: 0.01, room: 0.15, lend: [20000000, 0.25] }, // keep, save: what stands on the account above this earns interest. room: the overdraft as a part of an ordinary month's sales. lend: the most the bank lends, and the part of a year's sales it stretches to in a large company,
  wholesaleShare: 0.68, // what a retailer pays, as a share of the online price
  qualities: [
    { id: 'basic', name: 'Basic', note: 'Synthetic upper, simple sole', material: 130, buy: 335, ref: 790, target: 38, reach: 1.6, speed: 1.45, bulk: 0.5 },
    { id: 'standard', name: 'Standard', note: 'Leather mix, cushioned sole', material: 245, buy: 520, ref: 1000, target: 56, reach: 1, speed: 1, bulk: 0.2 },
    { id: 'premium', name: 'Premium', note: 'Full leather, made to be resoled', material: 370, buy: 720, ref: 1340, target: 80, reach: 0.5, speed: 0.85, bulk: 0.08 },
  ],
  // small: only for a company without its own production, when the owner does most of it
  channels: [
    // cost is an ordinary month. cpm: kronor for a thousand views, ctr: share of the views that are clicked, buy: how likely a click is to become an order
    { id: 'own', name: 'Your own posts', note: 'You post and answer yourself. Free, but few see it', cost: 0, aware: 0.8, brand: 0, small: true },
    { id: 'social', group: 'sell', name: 'Online ads', note: 'Quick reach, fades quickly', cost: 25000, most: 150000, step: 1000, aware: 7, brand: 0, cpm: 100, ctr: 0.012, buy: 1 },
    { id: 'creators', group: 'sell', name: 'Creators and athletes', note: 'Reach, clicks and a little reputation', cost: 55000, most: 250000, step: 5000, aware: 10, brand: 1, cpm: 180, ctr: 0.009, buy: 1.4 },
    { id: 'outdoor', group: 'known', name: 'Outdoor and transit', note: 'Broad reach at a high price. Can\u2019t be clicked', cost: 110000, most: 400000, step: 10000, aware: 18, brand: 1, cpm: 90 },
    { id: 'community', group: 'known', name: 'Running clubs and events', note: 'Little reach, builds reputation. Can\u2019t be clicked', cost: 35000, most: 150000, step: 5000, aware: 3, brand: 2.2 },
    // per: what an ordinary month costs for each customer in the register (base) or each shop, so that it follows the size of the company. lift: how much more those buy in an ordinary month.
    { id: 'search', group: 'sell', name: 'Search ads', note: 'Few, but they are already looking for shoes', cost: 12000, most: 100000, step: 1000, aware: 0, brand: 0, cpm: 900, ctr: 0.045, buy: 4.5 },
    { id: 'email', group: 'again', name: 'Email to past customers', note: 'Cheap. Too many emails, and people unsubscribe', cost: 1500, per: 0.8, of: 'base', step: 500, aware: 0, brand: 0, lift: 0.14 },
    { id: 'refer', group: 'again', name: 'Bring a friend', note: 'A reward when a customer brings a new one. Takes happy customers', cost: 2000, per: 1, of: 'base', step: 500, aware: 0, brand: 0, ctr: 0.03, buy: 5 },
    { id: 'display', group: 'shops', name: 'Displays in the shops', note: 'Your shoes get the best place. Does nothing online', cost: 2000, per: 250, of: 'shops', step: 1000, aware: 0, brand: 0, lift: 0.1 },
    { id: 'pr', group: 'known', name: 'PR and press', note: 'Cheap for what it can give, but nobody knows when it works', cost: 40000, most: 120000, step: 10000, aware: 6, brand: 1, luck: [[0.03, -1.5], [0.58, 0.3], [0.88, 1.3], [1, 3.2]] },
  ],
  // Decided once. n: months it lasts, wait: months before it is seen, fade: what is left of the effect each month, rest: months before the next one, sales: what the company has to sell for in a year.
  campaigns: [
    { id: 'tv', icon: 'globe', name: 'TV and streaming', note: 'Reaches nearly everyone at once, and is remembered for most of a year', cost: 1500000, n: 9, wait: 1, rest: 3, sales: 25000000, aware: 55, brand: 3, fade: 0.8 },
    { id: 'sponsor', icon: 'flag', name: 'Sponsor an athlete', note: 'Your name beside theirs for a year, whatever they do', cost: 50000, monthly: true, n: 12, wait: 1, rest: 0, sales: 8000000, aware: 4.5, brand: 1.5, fade: 1, events: [0.02, 0.07], hurt: 9 },
    { id: 'collab', icon: 'pen', name: 'A shoe made together', note: 'A small series with a designer or artist. It is talked about, or it isn\u2019t', cost: 300000, n: 2, wait: 3, rest: 9, sales: 10000000, brand: 5, needs: 45, aware: 16, fade: 0.6, fresh: 0.05, luck: [[0.25, 0.2], [0.7, 1], [1, 1.7]] },
  ],
  ads: { buy: 0.016, organic: 0.9 }, // share of the clicks that buy in an ordinary month, and how much of the demand comes without a click
  // old: the lift when there is much left in stock, or an old model to clear. back: only for those who have bought before
  promos: [
    { id: 'none', name: 'No promotion', note: 'Full price online', cut: 0, lift: 1, brand: 0 },
    { id: 'members', name: 'Member offer, 10% off', note: 'Only for those who have bought before. New customers pay full price', back: true, cut: 0.1, lift: 1.35, brand: -0.1 },
    { id: 'sale', name: 'Sale, 25% off', note: 'For everybody. Wears on reputation, but less when it clears old stock', cut: 0.25, lift: 1.15, old: 1.3, brand: -4 },
  ],
  // Strategic choices. cost for delivery is per online pair, for service per month.
  delivery: [
    { id: 'slow', name: 'Economy, 5 to 7 days', short: '5\u20137 days', cost: 48, sat: 0, note: 'Cheapest, but customers wait' },
    { id: 'standard', name: 'Standard, 3 to 4 days', short: '3\u20134 days', cost: 65, sat: 12, note: 'What most shops offer' },
    { id: 'express', name: 'Express, 1 to 2 days', short: '1\u20132 days', cost: 105, sat: 24, note: 'Costs more on every online pair' },
  ],
  service: [
    { id: 'self', name: 'Help pages only', short: 'Help pages', people: 0, cost: 0, sat: 0, note: 'Customers find the answer themselves' },
    { id: 'desk', name: 'Service desk', short: 'Service desk', people: 1, per: 2000, part: 4, cost: 38000, sat: 12, note: 'Answers questions and returns. One person for every 2\u00a0000 orders online' },
    { id: 'personal', name: 'Personal service', short: 'Personal', people: 3, per: 550, cost: 114000, sat: 22, note: 'Quick answers and size advice. At least three people, and one for every 550 orders online' },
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
  // Who makes the shoes when the company doesn't. price: against the usual one, target: what the workmanship adds to the reputation, min: the smallest order, lead: months until the pairs can be sold, credit: months until the invoice is due
  suppliers: [
    { id: 'agent', name: 'Trading agent', price: 1, target: 0, min: 0, lead: 0, credit: 1, fill: 'The simplest, for a gap now and then', note: 'Any number of pairs, ready to sell this month. You pay after 30 days' },
    { id: 'direct', name: 'Factory abroad', price: 0.8, target: 0, min: 400, lead: 1, credit: 0, fill: 'The cheapest, for a large gap you can see coming', note: 'At least 400 pairs an order, by sea and ready to sell next month. You pay when you order' },
    { id: 'near', name: 'European workshop', price: 1.11, target: 14, min: 50, lead: 0, credit: 1, fill: 'Better made. Lifts your reputation, more the larger part they make', note: 'At least 50 pairs an order, ready to sell this month. Better made, which helps your reputation. You pay after 30 days' },
  ],
  // The supplier sends each pair to the customer. price: against the usual one, send: postage a pair, stay: the share of customers who order in spite of the wait (fewer when they came for a quick delivery), sat: what the wait does to satisfaction
  drop: { price: 1.14, send: 55, stay: { all: 0.7, rest: 0.5 }, sat: -26 },
  drops: [
    { id: 'none', name: 'From your own stock', note: 'You need pairs on the shelves. Customers get them as fast as you have chosen' },
    { id: 'rest', name: 'Stock first, then the supplier', note: 'Orders the stock can\u2019t cover are sent by the supplier. Those customers wait 3 to 5 weeks' },
    { id: 'all', name: 'Straight from the supplier', note: 'Online orders need no stock or storage. Every customer waits 3 to 5 weeks, and some buy elsewhere. Shops still need stock' },
  ],
  move: { store: 20000, depot: 60000 }, // to a warehouse, once
  collection: 30000, // a new model picked from the supplier's collection, instead of model.cost
  home: { cash: { easy: 80000, normal: 40000, hard: 25000 }, awareness: 3, brand: -7 }, // the start from home
  // Pairs a month from which the supplier gives any discount at all, also in its offers and to a purchasing manager, and how fast it grows. How large it can be (bulk) and how fast a pair is made (speed) depend on the shoe
  volume: { from: 1000, wide: 2500 },
  // What it takes before a department store writes with a large order of its own accord: months in business, pairs sold a month over half a year, reputation and how many of 100 know the name
  noticed: { months: 9, pairs: 150, brand: 30, aware: 25, deal: true },
  line: { cost: 450000, capacity: 800, seats: 4, rent: 15000, life: 60 },
  hall: { lines: 10, rent: 40000, admin: 25000, once: 250000, most: 6 }, // a factory has room for ten lines. The next ones take another building
  // wage is the whole cost for the company. fees: that against the salary before tax, with 31.42% in fees, pension and holiday (fortnox.se). A machine operator in the shoe trade had 32 200 kr in 2025 (SCB). learn: the most the work gets faster in a year
  worker: { wage: 40000, fees: 1.387, learn: 0.06, output: 250, name: 'production staff' },
  // What one decision may cost with free rein, as a part of an ordinary month's sales, so that it grows with the company. For marketing it is all the ads together in a month
  rein: { cfo: 0.5, production: 1, sales: 1, marketing: 0.08 },
  // Two ways to hire. Employees have notice in months, staff and boss. People on contract cost this many times an employee, and can leave when any month closes.
  // Agencies take about 360 kr an hour for somebody in industry, 60 000 a month, and an interim manager costs at least 10 000 kr a day, 210 000 a month
  hire: { staff: 3, boss: 6, temp: 1.5, interim: 2 },
  // Country managers. policy: the lowest price in percent of the one at home, the most for ads in percent of the country's sales, and the months it may lose money. grace: months an old game has to find somebody, and calm after somebody has left.
  // slip: how much fewer orders each month after that, and at most. led: what having a CEO to lean on adds. The names are invented.
  lands: { policy: { low: 80, ads: 25, loss: 18 }, grace: 6, calm: 3, slip: [0.02, 0.2], led: 0.03, names: { no: ['Solveig Moen', 'Aksel Hauge', 'Ingrid Lie', 'Eirik Vold', 'Marit Sund', 'Jonas Bakken'], de: ['Jana Richter', 'Lukas Brandt', 'Svenja Vogel', 'Timo Krause', 'Heike Lorenz', 'Felix Albrecht'], uk: ['Morgan Hughes', 'Ellis Carter', 'Rowan Price', 'Jude Bennett', 'Ashley Grant', 'Frankie Doyle'], us: ['Jordan Reyes', 'Casey Miller', 'Avery Brooks', 'Riley Chen', 'Taylor Novak', 'Quinn Harper'] } },
  rep: { wage: 45000, retailers: 20, orders: 36, most: 40 }, // most: a team that reaches every shop in the country worth a visit
  // Stores to write to, all invented. size: pairs they take in an average month, likes: the kinds of shoe they sell, brand, aware and sold: what they ask of you before they talk, pays: their price as a share of yours, wait: months until they pay, back: they want to return what isn't sold.
  stores: [
    { id: 'sonjas', name: 'Sonja\u2019s Shoes', icon: 'store', kind: 'A small shop in a small town', want: 'Good shoes and a brand that answers the phone', size: 15, likes: ['standard', 'premium'], brand: 20, aware: 3, sold: 0, pays: 0.65, wait: 1 },
    { id: 'klick', name: 'Skoklick', icon: 'globe', kind: 'A web shop', want: 'Low prices and quick deliveries', size: 35, likes: ['basic', 'standard'], brand: 18, aware: 5, sold: 40, pays: 0.61, wait: 1, back: true },
    { id: 'vinden', name: 'Vinden', icon: 'layers', kind: 'Two boutiques in the city', want: 'A name that people talk about', size: 30, likes: ['premium', 'standard'], brand: 40, aware: 14, sold: 30, pays: 0.67, wait: 1 },
    { id: 'steget', name: 'Steget', icon: 'store', kind: 'Eight shoe shops in malls', want: 'A shelf that is never empty', size: 90, likes: ['basic', 'standard'], brand: 28, aware: 18, sold: 150, pays: 0.63, wait: 2 },
    { id: 'uteliv', name: 'Uteliv', icon: 'flag', kind: 'Twelve sports shops', want: 'Known brands with happy customers', size: 140, likes: ['standard', 'premium'], brand: 40, aware: 28, sold: 280, pays: 0.65, wait: 2 },
    { id: 'billigt', name: 'Storpack', icon: 'box', kind: 'Big outlets out of town', want: 'Many pairs at the lowest price', size: 320, likes: ['basic'], brand: 16, aware: 15, sold: 350, pays: 0.57, wait: 2 },
    { id: 'saluhus', name: 'Saluhuset', icon: 'bag', kind: 'Fine department stores', want: 'Fine shoes from a name everyone knows', size: 180, likes: ['premium', 'standard'], brand: 55, aware: 40, sold: 350, pays: 0.67, wait: 2, back: true },
    { id: 'nordens', name: 'Nordens Skor', icon: 'store', kind: 'Sixty shops all over the country', want: 'A brand that sells everywhere, delivered on time', size: 420, likes: ['basic', 'standard', 'premium'], brand: 46, aware: 45, sold: 800, pays: 0.62, wait: 3 },
  ],
  // slots: how many stores each has time for. again: months before one can be asked again. polite: how close it takes to get an answer. rounds and patience: offers in one talk, and months they wait for one.
  // wait, back and only: what longer payment, returns and being alone with the shoe are worth to them, as a share of the price. returned: pairs that come back, freight for each. fine: of what is missing. short: months with too few pairs before they leave. least: what a sales manager wants for a pair, against what it costs. seen: pairs sold in stores for one more in a hundred to know the name
  bargain: { slots: { home: 1, owner: 2, rep: 3, lead: 2 }, again: { no: 4, quiet: 3 }, polite: 0.6, rounds: 3, patience: 2, wait: 0.014, back: 0.045, only: 0.04, returned: 0.14, freight: 45, fine: 0.15, short: 3, least: 1.1, seen: 350 },
  // crowd: from so many people each one costs more in the office, twice as much when there are that many more. It comes little by little over a year in a company from before
  overhead: { rent: 40000, admin: 35000, perHead: 7000, freeHeads: 4, crowd: [20, 50, 2], rivals: 105000 }, // rivals: what a competitor pays for office and managers
  // Nobody is hired at the start. wage is a month's cost for the company.
  // Explains the books once a month and decides nothing. bar: what something has to be worth a month to stand out, in kronor and as a part of sales. most: insights in the first months and after that
  analyst: { name: 'FP&A manager', icon: 'bars', wage: 32000, bar: [1500, 0.015], most: [1, 2, 3, 4], note: 'Financial planning and analysis. Shows what moved the result, compares it with the budget and looks twelve months ahead. Leaves the decisions to you' },
  // How old the managers are when they start, by experience, and when they retire (years). tell: months ahead they say so, last: a reminder when nobody has been chosen, side: months a successor works alongside them
  // In a game from before they had ages nobody leaves for the first 'calm' months, and then they go one at a time, 'apart' months between them
  age: { from: [[29, 41], [38, 54], [50, 62]], helper: [30, 58], out: [64, 67], tell: 12, last: 3, side: 3, calm: 30, apart: 14 },
  // Shops that close without paying. large: how many ordinary shops a large customer equals, least and most: the part of the unpaid invoices it can stand for
  // The insurance: base and few: its price, as a part of the sales on credit (few is divided by the number of shops), top: the dearest, fee: at least this a month, cover: how much of a loss it pays. small: invoices under this aren't worth it
  credit: { large: 3, least: 0.03, most: 0.25, base: 0.0025, few: 0.06, top: 0.012, fee: 2500, cover: 0.9, small: 100000 },
  // runs: how many times the next year is worked out. floor: what nobody can know, as a part of a year's sales. likely and wide8: how many spreads on each side hold half of the years and eight years in ten, measured on simulated companies
  // The outlook twelve months ahead. least: closed months before there is one. off: how far off the orders are at first, before the company's own months say more. hard: times that in Real world. grow: how the range widens by the month.
  // slack: the same for the fixed costs. fade: growth goes on, a little less each month. cash and sum: not every month is off in the same direction
  // Who answers an offer. owner: larger than this part of a month's sales goes to the owner when the manager has no free rein. ceo: larger than this, a CEO who runs the company takes it. miss: how far off a manager's sums can be
  offers: { owner: 0.6, ceo: 0.25, miss: 1.5 },
  fpa: { least: 3, runs: 8, floor: 0.015, likely: 0.65, wide8: 1.3, off: 0.13, hard: 1.5, grow: 0.35, wide: 1.5, supply: 0.7, late: 0.15, slack: 0.03, fade: 0.85, cash: 0.6, sum: 0.7 },
  // Following up a new price, ad budget or supplier. looks: months after it, price and ads: how large a change is worth following (at least so many kronor, and a part of the old budget), good and bad: how much more or less the pairs have to leave, again: months before the same thing is suggested once more
  after: { looks: [3, 6], price: 0.04, ads: [10000, 0.25], good: 0.04, bad: 0.08, again: 12 },
  // Compares the other companies and decides nothing. sales: a year, before there is money for it. need: what a krona has to give a year, years: how long they count on what is saved together, doubt: how much of the sums for joining two companies they believe, most: the largest part of your equity in one deal, least: what it has to add, against a year's sales, bar: worth against price before they suggest it, sell: the same for selling, steps: the parts they look at, rest: months before they bring up the same company again, deal: what they get off the price for a whole company
  mna: { name: 'M&A manager', icon: 'gauge', wage: 45000, sales: 10000000, need: 0.1, years: 5, bar: 1.1, doubt: 0.9, most: 0.4, least: 0.03, sell: 0.75, steps: [10, 30, 60, 100], rest: 9, deal: 0.06, note: 'Compares the other companies: what they are made of, what you could save together and the most each is worth to you. Gets a better price, finds what sellers don\u2019t tell, and makes sure that companies you control work together' },
  // R&D. researcher: wage for each one beyond the head, and each makes room for one more project. most: how many. hit: how often an improvement works, learn: how much likelier after one that didn't. half: months until half of an improvement has been copied by everybody.
  // size: improvements cost more in a larger company, from (years' sales) and at most so many times. fresh: months a study of a country is worth something. better: how much more the head gets out of following the competitors. budgets: a month, for projects
  rd: { name: 'Head of R&D', icon: 'pen', wage: 55000, researcher: 38000, most: 2, hit: 0.6, learn: 0.15, half: 36, fresh: 24, better: 1.4, size: [0.5, 40000000, 5], budgets: [25000, 50000, 100000, 200000, 400000],
    note: 'Leads projects that find out things: new countries, your customers, the competitors, better and cheaper shoes, and what the theories say about your company. They cost money and time, and don\u2019t always give anything',
    kinds: {
      land: { group: 'new', cost: 150000, n: 3, name: 'Study {land}', note: 'What people there would pay, and what could be left of it. A start that is prepared goes better' },
      deep: { group: 'now', cost: 80000, n: 2, name: 'Customers in {land}', note: 'Why they choose you, and why they choose somebody else' },
      home: { group: 'now', cost: 90000, n: 2, name: 'Customers at home', note: 'Why they choose you, why they choose somebody else, and what they would pay' },
      rivals: { group: 'rivals', cost: 120000, n: 2, name: 'Map all competitors', note: 'Takes their shoes apart, asks their customers and measures their sales' },
      material: { group: 'better', cost: 300000, n: 6, hit: 1, gain: [0.04, 0.09], name: 'Cheaper material, same quality', note: 'If it works, every pair costs less' },
      making: { group: 'better', cost: 260000, n: 5, hit: 1, gain: [0.05, 0.11], name: 'Faster production', note: 'If it works, everyone makes more pairs a month' },
      comfort: { group: 'better', cost: 450000, n: 6, hit: 1, gain: [1.5, 4], name: 'A more comfortable shoe', note: 'If it works, customers are happier and the reputation rises' },
      model: { group: 'better', cost: 240000, n: 3, hit: 1, gain: [0.02, 0.06], name: 'Ideas for the next model', note: 'If it works, the next model has a better chance to catch on' },
      theory: { group: 'theory', cost: 30000, n: 1, name: 'What the theories say', note: 'The two or three that matter most for you now, with your own numbers and one conclusion' },
    },
    groups: [['theory', 'Theory'], ['new', 'New markets'], ['now', 'Your markets'], ['rivals', 'Competitors'], ['better', 'Improvements']] },
  // Companies you control that work together. cost: of its yearly sales, months: until all of it is there, alone: how far it gets without anybody whose job it is, near: how much is the same with the same kind of shoe, the next one and the one after, shops: the part of its shops that take your shoes, office: the part of its office that isn't needed
  together: { cost: 0.02, months: 6, alone: 0.55, near: [1, 0.5, 0.2], shops: 0.3, office: 0.25 },
  // Another shoe as one plan. months: how far the managers count, prices: the ones they try against what the shoe is worth, half: how wide their range is, gain: what it has to add a month as a share of sales, cheaper: the same for a simpler shoe, which wears on the name, edge: how much better it has to be than a new price for the same shoe, back: the months within which it has paid for itself, looks: when they follow it up, rest: months before they suggest another
  // The emergency meeting. off: how far under the usual a month has to be, as part of the sales. small: causes under this part go together. worth: what a suggestion has to add, as part of the sales. fewer: the careful case
  crisis: { months: 2, off: 0.05, small: 0.06, most: 6, ahead: 12, worth: 0.004, actions: 4, against: 2, fewer: 0.15, hold: 3, looks: [3, 6] },
  change: { months: 18, prices: [0.8, 0.9, 1, 1.12], half: 0.15, gain: 0.02, cheaper: 0.05, edge: 0.1, back: 11, wait: 6, rest: 12, looks: [2, 4, 7], calm: 6 },
  // How much a manager works: a part of full time while the company sells for less than this in a year. Set when they are hired, and each January.
  hours: [{ under: 4000000, h: 0.4 }, { under: 8000000, h: 0.6 }, { under: 14000000, h: 0.8 }],
  managers: [
    { id: 'cfo', name: 'CFO', icon: 'coins', wage: 60000, rate: 0.01, note: 'Goes through the result and the money in the monthly meeting, and knows what loans and your own money cost. Loans cost one percentage point less' },
    { id: 'production', name: 'Production manager', icon: 'factory', wage: 60000, output: 50, waste: 0.07, note: 'Sets the number of pairs from last month\u2019s orders and the season. Each person makes 300 pairs a month instead of 250, and 7% less material is wasted',
      buying: { name: 'Purchasing manager', icon: 'box', wage: 40000, saving: 0.06, note: 'Sets the number of pairs from last month\u2019s orders and the season, and gets a 6% lower price from the supplier once you buy 1\u00a0000 pairs a month' } },
    { id: 'sales', name: 'Sales manager', icon: 'store', wage: 60000, room: 1.5, lift: 1.2, note: 'The sales team can look after 50% more shops, and each shop orders 20% more' },
    { id: 'marketing', name: 'Marketing manager', icon: 'horn', wage: 45000, power: 1.35, note: 'Divides your ad budget between the channels from past results and gives advice. The same money reaches as far as 35% more would' },
    { id: 'ceo', name: 'CEO', icon: 'person', wage: 80000, lead: 0.4, note: 'Leads the other managers, sums up the meeting in three decisions and chooses when they disagree. What each manager adds becomes about 40% larger. That takes managers to lead, and a company large enough to carry the wage' },
  ],
  // How buyers choose between all companies. mix: which groups an ordinary shoe of each kind is bought by, price: how hard they take each percent above what the shoe is worth. shops: the same for shops compared with online.
  // out: those who buy nothing or something else, against all who buy. you: an ordinary company in the player's place. grows: how much more people come to want each kind, and the month it goes fastest.
  // care: how much delivery and service mean to each group. name: the same for the reputation.
  // rich and entry: the return on capital that draws new companies, and how fast. fat: the margin in percent that makes sellers undercut each other. most: how many there is room for. left: long losses, in percent of sales, that make one leave.
  choice: { mix: { basic: { low: 0.66, mid: 0.3, high: 0.04 }, standard: { low: 0.22, mid: 0.58, high: 0.2 }, premium: { low: 0.03, mid: 0.25, high: 0.72 } }, price: { low: 4.4, mid: 3, high: 1.7 }, care: { low: 0.15, mid: 1, high: 1.3 }, name: { low: 0.4, mid: 1, high: 1.2 }, shops: 0.84, out: 0.45, you: 750,
    grows: { basic: [0.14, 18], standard: [0.18, 24], premium: [0.22, 34] }, rich: [0.14, 0.4], entry: 0.09, most: 8, left: -5, fat: 13 },
  // Customers who come back. care: how much the price level matters, bears: how much above the usual price they accept, hurt: orders lost beyond that, quits: how many leave for good a month.
  // up and down: how much of the way people get used to a higher and a lower price in a month, promo: the same for a sale. believe and notice: a better and a worse material. fickle: what each extra change in memory months costs. launch: a price that goes up with a new model and down once within so many months doesn't count, newer: how long people accept the higher one, rise: how much of the rise and at most how much they think the new shoe is worth on top. calm: how much of a sale that clears old stock is remembered
  crowd: { middle: 990, up: 0.16, down: 0.3, promo: 0.12, believe: 0.3, notice: 0.5, bargain: 0.7, memory: 6, launch: 12, newer: 6, rise: [0.6, 0.06], calm: 0.1, felt: 0.02, fickle: 0.07, many: 250, model: 0.12, better: 0.25, shine: 0.08, sat: 45, brand: 9, cheapens: 30, most: { sat: 25, brand: 5 },
    groups: { low: { name: 'Price-conscious', note: 'Compare prices, and leave soon when yours goes up', care: 2, bears: 0.02, hurt: 5, quits: 1.8, stays: 0.94 }, mid: { name: 'Ordinary', note: 'Accept a small rise, but notice a large one', care: 1.1, bears: 0.05, hurt: 2.2, quits: 0.7, stays: 1 }, high: { name: 'Quality-minded', note: 'Look at the shoe and the name before the price', care: 0.5, bears: 0.12, hurt: 1, quits: 0.25, stays: 1.15 } } },
  // watch: monitoring a month, divided between the competitors you follow. reach: what the money gives, keep: how much is still true a month later. levels: points for each level of knowledge.
  // wide and sharp: how uncertain a figure is when it is just known, and at best. ages: how much more uncertain an old study gets each month. rumour: how often something false is heard
  research: { watch: [0, 10000, 25000, 50000], reach: 0.12, keep: 0.85, levels: [0, 20, 50, 80], wide: 0.35, sharp: 0.05, ages: 0.02, rumour: 0.1, start: 60,
    tear: { cost: 4000, gain: 8, name: 'Take their shoe apart', note: 'What a pair costs them to make' }, ask: { cost: 35000, gain: 12, name: 'Customer survey', note: 'How customers see each company, and why they choose it' }, report: { cost: 60000, gain: 10, old: 4, name: 'Industry report', note: 'What every company sold, about four months ago' } },
  // The demand report. wide: how far each way the range goes, all: every material, model: also what a new model would do. steps: the prices, against what the shoe is worth.
  // miss and real: how far off the middle can be, against the width, in the real world more. known: how many of 100 know the brand in the second view, and later: how much less certain that is. kept: how many reports are saved
  demand: { steps: [0.7, 0.85, 1, 1.2, 1.4], miss: 1.15, real: 1.25, market: 0.7, known: 50, later: 1.3, kept: 14, again: 0.5, blur: 0.15, kinds: {
    quick: { name: 'Quick study', trust: 0.5, cost: 2500, wide: 0.4, note: 'The shoe you have planned. Wide ranges' }, survey: { name: 'Buyer survey', trust: 0.75, cost: 9000, wide: 0.22, all: true, note: 'All three materials. Narrower ranges' }, test: { name: 'Sales test', trust: 0.9, cost: 30000, wide: 0.1, all: true, model: true, note: 'Real orders in a test shop. The narrowest ranges' } } },
  // grow: months until a new model is known, below: how far under its top it starts, top: months it stays there, fade: what it loses a month after that
  // usual and spread: how high it gets, flop: the chance that people don't like it, miss: what it reaches then, rest: months before people are ready for another
  // part and picked: what a new one costs as a share of a year's sales, designed or picked, when that is more than the least
  model: { cost: 240000, part: 0.05, picked: 0.018, months: 3, grow: 4, below: 0.08, top: 3, fade: 0.014, tired: 0.6, faster: 1.8, usual: 1.15, spread: 0.12, flop: 0.15, miss: 0.9, rest: 11 },
  // pull: how far a bonus of 30% bends the managers' advice towards what it measures. price: sales, ads: marketing, buffer: production, in percent
  bonus: { managers: 1.2, staff: 0.3, pull: { price: 0.05, ads: 0.2, buffer: 10 } }, // how much better the work gets for each part of the salary that can be won
  outlet: { price: 0.4, months: 2, share: 0.15 }, // what an outlet pays of the cost, and the share of the pairs above so many months of sales that goes there each month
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
  // Buying a competitor. years: a company is paid for with so many times its EBITDA, more when it grows (growth: how much the last year's growth counts, tops: at most). extra: what the owners want on top, by how much they like their company. sad: when they have lost money for months. ours: the years the CFO counts with. least: the lowest price. name: what its customers, shops and name are worth to somebody else in the trade, as a share of a year's sales, for a company that loses money. bids: what each of the others who wants it adds. sure: the part of what the new pairs give that is left when the others have answered, by testing. low and high: how wrong the CFO can be. stays: the part of the customers who are left after so many months (leaves).
  // keep and shops: share of customers and shops that stay, for the same kind of shoe, the next one and a very different one. clearing: what stock and lines nobody needs bring in. most: share of the market the competition authority allows. All figures are invented.
  deals: { years: 10, growth: 0.8, tops: 15, sad: 0.7, ours: 2.5, extra: { holm: 1.5, neon: 1, midtown: 1.15, other: 1.05 }, least: 200000, name: 0.35, bids: 0.12, sure: 0.45, stays: 0.4, leaves: 24, low: 0.55, high: 1.4, joining: 0.03, dearer: 0.1, keep: [0.42, 0.24, 0.1], shops: [0.7, 0.5, 0.3], clearing: 0.6, pairs: 700, upset: 6, most: 70 },
  // Shares. floor: least price of the whole company, against a year's sales, minor: what they are priced at against the whole company, since a small part decides nothing. spread: what buying and selling costs, push: how much a large part moves the price at once, notice and hot: how much and at most the price stays up after you have bought, cool: how fast it goes back. pays: what a subsidiary keeps when it pays out the rest.
  shares: { floor: 0.2, minor: 0.8, spread: 0.01, push: 0.1, notice: 0.4, hot: 0.4, cool: 0.9, pays: 600000 },
  // Those who enter when somebody has been bought. They play like one of the others
  newcomers: [
    { id: 'lyra', like: 'neon', name: 'Lyra', idea: 'New and loud', plan: 'Started by people who left the company you bought. Sells online first and spends on being seen.', price: 1040, brand: 46, aware: 26, shops: 5, lines: 1, most: 3, loan: 400000, cash: 1100000, units: 260 },
    { id: 'granit', like: 'midtown', name: 'Granit Shoes', idea: 'Plain and solid', plan: 'A shop chain that has begun to make its own shoes.', price: 930, brand: 50, aware: 30, shops: 14, lines: 1, most: 3, loan: 200000, cash: 1200000, units: 300 },
    { id: 'aster', like: 'holm', name: 'Aster', idea: 'Small and exclusive', plan: 'Few models, high prices and a long waiting list.', price: 1380, brand: 60, aware: 22, shops: 6, lines: 1, most: 2, loan: 0, cash: 1200000, units: 160 },
    { id: 'fyndet', like: 'pocket', name: 'Fyndet', idea: 'Lowest price', plan: 'A discount chain that sells shoes next to everything else.', price: 740, brand: 40, aware: 28, shops: 12, lines: 1, most: 3, loan: 200000, cash: 1100000, units: 300 },
    // Those who come when the others are already here, or have been bought
    { id: 'kvickfot', like: 'neon', name: 'Kvickfot', idea: 'Made for running', plan: 'A running club that began to sell its own shoes and now wants to sell to everyone.', price: 1080, brand: 47, aware: 25, shops: 6, lines: 1, most: 3, loan: 400000, cash: 1100000, units: 260 },
    { id: 'norrsula', like: 'midtown', name: 'Norrsula', idea: 'Plain and solid', plan: 'An old boot maker with new owners and ordinary shoes.', price: 950, brand: 51, aware: 29, shops: 13, lines: 1, most: 3, loan: 200000, cash: 1200000, units: 300 },
    { id: 'ljungholt', like: 'holm', name: 'Ljungholt', idea: 'Small and exclusive', plan: 'Sells few pairs at a high price, and repairs them for free.', price: 1420, brand: 59, aware: 23, shops: 6, lines: 1, most: 2, loan: 0, cash: 1200000, units: 160 },
    { id: 'kvartersrea', like: 'pocket', name: 'Kvartersrea', idea: 'Lowest price', plan: 'Buys what others have left and has begun to order its own.', price: 720, brand: 40, aware: 27, shops: 12, lines: 1, most: 3, loan: 200000, cash: 1100000, units: 300 },
  ],
  // Countries to sell to later. size: buyers compared with Sweden. dear: what people are used to paying. rate: kronor for one unit of the currency, and swing how much it moves.
  // entry is paid once (company, shop, translation, launch), office every month. freight and back are per pair, returns the share that comes back, duty a share of the price. agent: what an agent for shops keeps.
  // The competitors play like the ones at home (like), with their own names, prices and sizes. All figures and companies are invented.
  markets: [
    { id: 'no', prefs: { mix: { low: 0.7, mid: 0.95, high: 1.45 }, price: 0.75, name: 1.25, service: 0.7, habit: 1.25 }, grows: { basic: [-0.1, 20], standard: [0.05, 12], premium: [0.15, 18] }, name: 'Norway', in: 'Norway', cur: 'NOK', rate: 0.95, step: 10, swing: 0.022, size: 0.55, dear: 1.13, adCost: 1, wait: 2, entry: 350000, boss: 40000, office: 55000, freight: 60, duty: 0.02, returns: 0.12, back: 85, agent: 0.12, shops: 16, taste: { basic: 0.85, standard: 1, premium: 1.35 },
      note: 'Small and close, and people pay for quality. Goods pass customs, since Norway is outside the EU.', season: [0.7, 0.78, 1.0, 1.3, 1.32, 1.08, 0.82, 1.1, 1.05, 0.92, 1.05, 1.18],
      newcomers: [
        { id: 'tindra', like: 'holm', name: 'Tindra', idea: 'Small and exclusive', plan: 'Made in short series and sold to those who already know the name.', price: 1540, brand: 58, aware: 24, shops: 6, lines: 1, most: 3, loan: 200000, cash: 1000000, units: 120 },
        { id: 'nordpris', like: 'pocket', name: 'Nordpris Sko', idea: 'Lowest price', plan: 'A web shop with one warehouse and few people.', price: 840, brand: 42, aware: 24, shops: 10, lines: 1, most: 3, loan: 200000, cash: 1000000, units: 300 },
        { id: 'vidda', like: 'midtown', name: 'Vidda', idea: 'Plain and solid', plan: 'Ordinary shoes for all weathers.', price: 1090, brand: 50, aware: 24, shops: 14, lines: 1, most: 3, loan: 200000, cash: 1000000, units: 260 },
      ],
      rivals: [
        { id: 'fjordgang', like: 'holm', name: 'Fjordgang', idea: 'Local quality', plan: 'Sells well-made shoes to people who buy them once and keep them for years.', price: 1590, brand: 70, aware: 60, shops: 14, cash: 700000, units: 180 },
        { id: 'skolageret', like: 'pocket', name: 'Skolageret', idea: 'Lowest price', plan: 'Runs large outlets along the main roads and wants to be the cheapest.', price: 860, brand: 40, aware: 55, shops: 14, lines: 1, cash: 500000, units: 260 },
      ] },
    { id: 'de', prefs: { mix: { low: 1.45, mid: 1, high: 0.6 }, price: 1.35, name: 0.55, service: 1.7, habit: 0.75 }, grows: { basic: [0.05, 12], standard: [0, 12], premium: [0.3, 45] }, name: 'Germany', in: 'Germany', cur: 'EUR', rate: 11, step: 1, swing: 0.014, size: 2.4, dear: 0.96, adCost: 1, wait: 2, entry: 1100000, boss: 55000, office: 170000, freight: 75, duty: 0, returns: 0.42, back: 85, agent: 0.12, shops: 60, taste: { basic: 1.05, standard: 1.1, premium: 0.9 },
      note: 'More than twice as many buyers as Sweden, but they compare prices, and four pairs in ten are sent back.', season: [0.85, 0.86, 1.08, 1.2, 1.15, 0.95, 0.82, 1.0, 1.12, 1.05, 1.08, 1.18],
      newcomers: [
        { id: 'schrittwerk', like: 'midtown', name: 'Schrittwerk', idea: 'Plain and solid', plan: 'A maker of work shoes that wants to sell to everyone.', price: 920, brand: 50, aware: 24, shops: 22, lines: 1, most: 6, loan: 200000, cash: 1604921, units: 452 },
        { id: 'kiosk', like: 'pocket', name: 'Kiosk Neun', idea: 'Lowest price', plan: 'Sells online only, with very little left on each pair.', price: 700, brand: 42, aware: 24, shops: 16, lines: 1, most: 6, loan: 200000, cash: 1604921, units: 521 },
        { id: 'lindau', like: 'holm', name: 'Lindau', idea: 'Small and exclusive', plan: 'Few models at a high price.', price: 1320, brand: 58, aware: 24, shops: 10, lines: 1, most: 6, loan: 200000, cash: 1604921, units: 208 },
      ],
      rivals: [
        { id: 'marktschuh', like: 'pocket', name: 'Marktschuh', idea: 'Lowest price', plan: 'A chain that sells enormous volumes with very little left on each pair.', price: 720, brand: 46, aware: 62, shops: 30, lines: 4, most: 9, cash: 2000000, units: 1400 },
        { id: 'wendel', like: 'midtown', name: 'Wendel & Sohn', idea: 'Safe middle', plan: 'Third generation of shoe sellers. Copies what works for others.', price: 940, brand: 58, aware: 56, shops: 34, lines: 3, most: 8, cash: 1800000, units: 1000 },
        { id: 'tempo', like: 'neon', name: 'Tempo Berlin', idea: 'Always new', plan: 'Lives on new models, music and big campaigns.', price: 1080, brand: 56, aware: 54, shops: 14, lines: 3, most: 7, cash: 1400000, units: 1000 },
      ] },
    { id: 'uk', prefs: { mix: { low: 1.05, mid: 1, high: 0.95 }, price: 1, name: 1.8, service: 0.8, habit: 0.7 }, grows: { basic: [0.1, 20], standard: [0.3, 30], premium: [0.3, 30] }, name: 'United Kingdom', in: 'the United Kingdom', cur: 'GBP', rate: 13, step: 1, swing: 0.026, size: 2, dear: 1.02, adCost: 1.15, wait: 2, entry: 1000000, boss: 55000, office: 160000, freight: 95, duty: 0.08, returns: 0.24, back: 95, agent: 0.13, shops: 45, taste: { basic: 1.15, standard: 1, premium: 1 },
      note: 'Many who care about sneakers, and many who sell them. Customs on every pair, and a pound that moves a lot.', season: [0.86, 0.82, 0.98, 1.08, 1.12, 1.0, 0.92, 1.0, 1.02, 0.96, 1.2, 1.4],
      newcomers: [
        { id: 'brickyard', like: 'neon', name: 'Brickyard', idea: 'New and loud', plan: 'Two designers with a large following.', price: 1120, brand: 48, aware: 24, shops: 8, lines: 1, most: 5, loan: 200000, cash: 1515717, units: 390 },
        { id: 'tanner', like: 'midtown', name: 'Tanner Row', idea: 'Plain and solid', plan: 'An old name with new owners.', price: 980, brand: 50, aware: 24, shops: 21, lines: 1, most: 5, loan: 200000, cash: 1515717, units: 422 },
        { id: 'penny', like: 'pocket', name: 'Pennyfoot', idea: 'Lowest price', plan: 'Buys large series and sells them fast.', price: 760, brand: 42, aware: 24, shops: 15, lines: 1, most: 5, loan: 200000, cash: 1515717, units: 487 },
      ],
      rivals: [
        { id: 'camden', like: 'neon', name: 'Camden Sole', idea: 'Always new', plan: 'A new model every season, sold with artists and long queues.', price: 1180, brand: 62, aware: 60, shops: 16, lines: 3, most: 6, cash: 1200000, units: 900 },
        { id: 'harrow', like: 'holm', name: 'Harrow & Finch', idea: 'Classic premium', plan: 'Handmade look, high prices and never a sale.', price: 1480, brand: 72, aware: 50, shops: 24, lines: 2, most: 4, cash: 1300000, units: 420 },
        { id: 'bargate', like: 'pocket', name: 'Bargate Shoes', idea: 'Lowest price', plan: 'Shops in every high street, and a price tag that is hard to beat.', price: 780, brand: 42, aware: 58, shops: 34, lines: 3, most: 7, cash: 1500000, units: 1100 },
      ] },
    { id: 'us', prefs: { mix: { low: 0.95, mid: 1.15, high: 0.9 }, price: 0.9, name: 1.2, service: 1.4, habit: 1.2 }, grows: { basic: [0, 12], standard: [0.2, 24], premium: [0.6, 45] }, name: 'United States', in: 'the United States', cur: 'USD', rate: 10, step: 1, swing: 0.024, size: 5, dear: 1.16, adCost: 1.45, wait: 3, entry: 3500000, boss: 80000, office: 400000, freight: 160, duty: 0.15, returns: 0.18, back: 130, agent: 0.15, shops: 110, taste: { basic: 0.95, standard: 1.05, premium: 1 },
      note: 'Five times as many buyers as Sweden and high prices. Long freight, high customs, and ads that cost more than anywhere else.', season: [0.84, 0.86, 1.04, 1.08, 1.06, 0.96, 0.98, 1.16, 1.0, 0.9, 1.22, 1.36],
      newcomers: [
        { id: 'ridge', like: 'midtown', name: 'Ridgeway', idea: 'Plain and solid', plan: 'A clothing chain that has begun to sell shoes.', price: 1060, brand: 50, aware: 24, shops: 32, lines: 2, most: 9, loan: 200000, cash: 2297397, units: 686 },
        { id: 'volt', like: 'neon', name: 'Voltage Six', idea: 'New and loud', plan: 'Started by a group of players and their fans.', price: 1290, brand: 48, aware: 24, shops: 11, lines: 2, most: 9, loan: 200000, cash: 2297397, units: 633 },
        { id: 'stillwater', like: 'holm', name: 'Stillwater', idea: 'Small and exclusive', plan: 'Few models, made to be repaired.', price: 1560, brand: 58, aware: 24, shops: 14, lines: 2, most: 9, loan: 200000, cash: 2297397, units: 317 },
      ],
      rivals: [
        { id: 'dash', like: 'neon', name: 'Dash Union', idea: 'Always new', plan: 'Spends more on being seen than most companies sell for.', price: 1350, brand: 66, aware: 72, shops: 40, lines: 6, most: 14, cash: 4000000, units: 2600 },
        { id: 'lakeside', like: 'midtown', name: 'Lakeside Athletic', idea: 'Safe middle', plan: 'Sells ordinary shoes in malls all over the country.', price: 1090, brand: 56, aware: 62, shops: 60, lines: 6, most: 14, cash: 4000000, units: 2200 },
        { id: 'footbarn', like: 'pocket', name: 'Footbarn', idea: 'Lowest price', plan: 'Warehouses outside every city. Wants to be the cheapest and win on volume.', price: 840, brand: 42, aware: 64, shops: 58, lines: 6, most: 14, cash: 4000000, units: 2600 },
      ] },
  ],
  // Choices when the company is started
  setup: {
    place: [
      { id: 'home', icon: 'home', name: 'Start small', idea: 'from home', note: 'From home, you alone and with a little money. You buy finished pairs from a supplier abroad and pay the invoice after 30 days. No rent, staff or production.' },
      { id: 'factory', icon: 'factory', name: 'Start big', idea: 'with your own production', note: 'Your own production, with premises, a line and staff from the first day. More money, and a lot to pay every month.' },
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
