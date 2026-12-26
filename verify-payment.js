const crypto = require('crypto');
const { guard } = require('./_shop');

module.exports = async (req, res) => {
  if (guard(req, res)) return;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    console.error('RAZORPAY_KEY_SECRET is missing');
    return res.status(500).json({ error: 'Payment check is not ready.' });
  }
  const { razorpay_order_id: order, razorpay_payment_id: payment, razorpay_signature: signature } = req.body || {};
  if (![order, payment, signature].every((x) => typeof x === 'string' && x)) {
    return res.status(400).json({ success: false, error: 'Payment details are missing.' });
  }
  const expected = Buffer.from(crypto.createHmac('sha256', secret).update(order + '|' + payment).digest('hex'));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) {
    return res.status(400).json({ success: false, error: 'The payment signature does not match.' });
  }
  return res.status(200).json({ success: true, order_id: order, payment_id: payment });
};
