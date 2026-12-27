// Shared helpers. Prices are read from index.html, so you change a price in one place only.
const fs = require('fs');
const path = require('path');

let shop;
function loadShop() {
  if (shop) return shop;
  const html = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8').replace(/\r\n/g, '\n');
  const read = (name, pattern) => {
    const m = html.match(pattern);
    if (!m) throw new Error(name + ' was not found in index.html');
    return new Function('return (' + m[1] + ')')();
  };
  shop = {
    SHOP: read('SHOP', /const SHOP=(\{[\s\S]*?\n\});/),
    PRICES: read('PRICES', /const PRICES=(\{[\s\S]*?\n\});/),
    BAGS: read('BAGS', /const BAGS=(\[[\s\S]*?\n\]);/),
    FRESH: read('FRESH', /const FRESH=(\{.*\});/),
    SINGLES: read('SINGLES', /const SINGLES=(\[[\s\S]*?\n\]);/),
  };
  return shop;
}

class BadRequest extends Error {}

// Works out the real amount in paise. The amount sent by the browser is never trusted.
function amountFor({ items, pickup, pin }) {
  const { SHOP, PRICES, BAGS, FRESH, SINGLES } = loadShop();
  if (!Array.isArray(items) || !items.length || items.length > 100) throw new BadRequest('Your order is empty.');
  let total = 0;
  for (const x of items) {
    const qty = x && x.qty;
    if (!Number.isInteger(qty) || qty < 1 || qty > 9999) throw new BadRequest('Please check the quantity.');
    if (x.id === 'fresh') {
      if (!pickup && !FRESH.pin.test(String(pin))) throw new BadRequest('The fresh set is only for Tirupati.');
      total += FRESH.price * qty;
      continue;
    }
    if (typeof x.id === 'string' && x.id.startsWith('s~')) {
      const [, id, size] = x.id.split('~');
      const item = SINGLES.find((i) => i[0] === id);
      const each = item && Object.hasOwn(item[6], size) ? Number(item[6][size]) : 0;
      if (!each) throw new BadRequest('One item has no fixed price. Please order it on WhatsApp.');
      total += each * qty;
      continue;
    }
    const price = Object.hasOwn(PRICES, x.id) ? Number(PRICES[x.id]) : 0;
    const bag = Number.isInteger(x.bag) ? BAGS[x.bag] : null;
    if (!price || !bag) throw new BadRequest('One pack has no fixed price. Please order it on WhatsApp.');
    total += (price + (bag.extra || 0)) * qty;
  }
  if (!pickup) {
    const p = String(pin || '');
    if (!/^[1-9]\d{5}$/.test(p)) throw new BadRequest('Please check the PIN code.');
    if (!SHOP.allIndia && (!/^5[123]/.test(p) || p === '533464')) throw new BadRequest('We cannot take payment for this PIN code yet.');
    const D = SHOP.delivery;
    const free = D.freeAbove !== '' && total >= Number(D.freeAbove);
    const charge = free ? 0 : SHOP.localPin.test(p) ? D.tirupati : D.other;
    total += Number(charge) || 0; // empty: the shop confirms the delivery charge on WhatsApp
  }
  return Math.round(total * 100);
}

// Allows only your own website to call the backend. Returns true when the request is already answered.
function guard(req, res) {
  const allowed = (process.env.ALLOWED_ORIGINS || 'https://nomitraspiritual.com,https://www.nomitraspiritual.com')
    .split(',').map((x) => x.trim()).filter(Boolean);
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  res.setHeader('Cache-Control', 'no-store');
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') { res.status(204).end(); return true; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST.' }); return true; }
  return false;
}

module.exports = { amountFor, guard, BadRequest };
