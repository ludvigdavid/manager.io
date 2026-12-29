// Everything that is specific to the company. Swap this file to play another business.
export const COMPANY = {
  defaultName: 'Nord Sneakers',
  product: 'sneakers', unit: 'pair', units: 'pairs',
  // January to December
  season: [0.82, 0.85, 1.05, 1.18, 1.2, 1.0, 0.86, 1.06, 1.08, 0.98, 1.1, 1.3],
  price: { min: 500, max: 1900, step: 10, start: 990 },
  wholesaleShare: 0.65, // what a retailer pays, as a share of the online price
  shipping: 65,         // freight, card fees and returns per online pair
  qualities: [
    { id: 'basic', name: 'Basic', note: 'Synthetic upper, simple sole', material: 150, ref: 790, target: 38, reach: 1.6 },
    { id: 'standard', name: 'Standard', note: 'Leather mix, cushioned sole', material: 245, ref: 1000, target: 56, reach: 1 },
    { id: 'premium', name: 'Premium', note: 'Full leather, made to be resoled', material: 370, ref: 1340, target: 80, reach: 0.5 },
  ],
  channels: [
    { id: 'social', name: 'Social media ads', note: 'Quick reach, fades quickly', cost: 25000, aware: 7, brand: 0 },
    { id: 'creators', name: 'Creators and athletes', note: 'Reach and a little reputation', cost: 55000, aware: 11, brand: 1 },
    { id: 'outdoor', name: 'Outdoor and transit', note: 'Broad reach at a high price', cost: 110000, aware: 18, brand: 1 },
    { id: 'community', name: 'Running clubs and events', note: 'Little reach, builds reputation', cost: 35000, aware: 3, brand: 3 },
  ],
  promos: [
    { id: 'none', name: 'No promotion', note: 'Full price online', cut: 0, lift: 1, brand: 0 },
    { id: 'members', name: 'Member offer, 10% off', note: 'A small lift, easy on reputation', cut: 0.1, lift: 1.08, brand: -0.5 },
    { id: 'sale', name: 'Sale, 25% off', note: 'Clears stock, wears on reputation', cut: 0.25, lift: 1.15, brand: -4 },
  ],
  line: { cost: 450000, capacity: 800, rent: 15000, life: 60 },
  worker: { wage: 40000, output: 250, name: 'production staff' },
  rep: { wage: 50000, retailers: 12 },
  overhead: { rent: 40000, admin: 105000, perHead: 7000, freeHeads: 4 },
  model: { cost: 240000, months: 3 },
};
