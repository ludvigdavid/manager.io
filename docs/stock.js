// Pairs in and out of stock, month by month. Only closed months, nothing here looks ahead.
import { COMPANY as C } from './company.js';
import * as Mk from './markets.js';

const name = C.product[0].toUpperCase() + C.product.slice(1);
/** One month in pairs: what was there, what came in, what was sold and what is left. */
export const flow = h => (a => ({ m: h.m, own: (h.place || 'factory') === 'factory', open: h.units + a.sold - (h.direct || 0) + (h.aged?.n || 0) - h.made, aged: h.aged || null, made: h.made, direct: h.direct || 0, sold: a.sold - (h.direct || 0), online: h.online - (h.direct || 0), shops: h.sold - h.online, abroad: a.sold - h.sold, missed: a.missed, left: h.units, worth: h.b.inventory, revenue: h.pl.revenue }))(Mk.all(h));
/** The items on sale. There is one model at a time, so the list has one item. Every view goes through this list. */
export const items = s => [{ id: 'main', name, units: s.units, worth: s.b.inventory, months: s.history.map(flow) }];
/** Days a pair stood in stock on average: the average stock divided by what was sold. Null when nothing was sold. */
export const days = list => { const sold = list.reduce((a, x) => a + x.sold, 0); return sold ? Math.round(list.reduce((a, x) => a + (x.open + x.left) / 2, 0) / sold * 30) : null; };
