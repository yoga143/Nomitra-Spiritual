const Razorpay = require('razorpay');
const { amountFor, guard, BadRequest } = require('./_shop');

const cut = (v) => String(v || '').slice(0, 250);

module.exports = async (req, res) => {
  if (guard(req, res)) return;
  const { RAZORPAY_KEY_ID: key_id, RAZORPAY_KEY_SECRET: key_secret } = process.env;
  if (!key_id || !key_secret) {
    console.error('RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET is missing');
    return res.status(500).json({ error: 'Online payment is not ready yet. Please choose another way to pay.' });
  }
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (!Number.isInteger(body.amount) || body.amount < 100) throw new BadRequest('The smallest amount is ₹1.');
    if (body.currency !== 'INR') throw new BadRequest('Only INR is accepted.');
    if (!/^NS-\d{6}-[A-Z0-9]{6}-[A-Z0-9]{5}$/.test(body.receipt || '')) throw new BadRequest('Please check the order number.');
    const amount = amountFor(body);
    if (amount !== body.amount) return res.status(409).json({ error: 'The price has changed. Please refresh the page and try again.' });

    const c = body.customer && typeof body.customer === 'object' ? body.customer : {};
    const order = await new Razorpay({ key_id, key_secret }).orders.create({
      amount,
      currency: 'INR',
      receipt: body.receipt,
      // Shown in the Razorpay Dashboard, so you have the order even if the customer never sends the WhatsApp message
      notes: {
        order_no: body.receipt,
        items: cut(body.items.map((x) => x.id + ' x' + x.qty + ' (bag ' + (Number(x.bag) + 1) + ')').join(', ')),
        name: cut(c.name),
        mobile: cut(c.mobile),
        delivery: body.pickup ? 'Shop pickup' : cut(c.address),
        needed_by: cut(c.date),
        note: cut(c.note),
      },
    });
    return res.status(200).json({ order_id: order.id, amount: order.amount, currency: order.currency, key_id });
  } catch (e) {
    if (e instanceof BadRequest) return res.status(400).json({ error: e.message });
    console.error('create-order failed', e.statusCode, e.error || e.message);
    if (e.statusCode === 401) return res.status(401).json({ error: 'Online payment is not set up correctly. Please choose another way to pay.' });
    return res.status(500).json({ error: 'Online payment is not working now. Please try again, or choose another way to pay.' });
  }
};
