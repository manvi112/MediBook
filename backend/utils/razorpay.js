import crypto from 'crypto';

// Talks to Razorpay's REST API directly with fetch, so no SDK package is needed.
// Only three things are used: creating an order, and checking the two kinds of
// signature Razorpay sends back.


const API = 'https://api.razorpay.com/v1';

export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID;

const basicAuth = () =>
  Buffer
    .from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`)
    .toString('base64');

export const isRazorpayConfigured = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const sameSignature = (expected, received) => {
  if (typeof received !== 'string') return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export const createOrder = async ({ amount, receipt, notes }) => {
  if (!isRazorpayConfigured()) {
    throw new Error('Razorpay keys are not set (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)');
  }

  const response = await fetch(`${API}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${basicAuth()}` },
    body: JSON.stringify({ amount, currency: 'INR', receipt, notes }),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Razorpay order failed: ${body?.error?.description ?? response.status}`);
  }
  return body;
};

export const createRefund = async ({ paymentId, amount, notes }) => {
  if (!isRazorpayConfigured()) {
    throw new Error('Razorpay keys are not set (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)');
  }

  const response = await fetch(`${API}/payments/${paymentId}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${basicAuth()}` },
    body: JSON.stringify({ amount, speed: 'normal', notes }),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error?.description ?? `Razorpay refund failed (${response.status})`);
  }
  return body;
};

export const verifyPaymentSignature = ({ orderId, paymentId, signature }) => {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET ?? '')
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return sameSignature(expected, signature);
};

export const verifyWebhookSignature = (rawBody, signature) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) return false;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  return sameSignature(expected, signature);
};
