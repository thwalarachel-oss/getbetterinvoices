import { createHmac, timingSafeEqual } from 'node:crypto';
import { PRICES, json, db } from './_billing.js';

const matches = (secret, message, signature) => {
  const expected = Buffer.from(createHmac('sha512', secret).update(message).digest('hex'));
  const given = Buffer.from(String(signature || ''));
  return expected.length === given.length && timingSafeEqual(expected, given);
};

// Accept only messages that Paystack really signed
function verified(headers, raw) {
  const signingSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  const header = headers.get('paystack-signature');
  if (signingSecret && header) {
    const parts = header.split(',').map((p) => p.trim().split('='));
    const time = parts.find(([k]) => k === 't')?.[1];
    if (time && Math.abs(Date.now() / 1000 - Number(time)) <= 300) {
      if (parts.some(([k, v]) => k === 'v1' && matches(signingSecret, `${time}.${raw}`, v.split(':').pop()))) return true;
    }
  }
  // Older signature, made with the secret key
  return Boolean(process.env.PAYSTACK_SECRET_KEY) && matches(process.env.PAYSTACK_SECRET_KEY, raw, headers.get('x-paystack-signature'));
}

const addMonths = (date, months) => {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
};

const update = (filter, body) => db(`billing?${filter}`, { method: 'PATCH', body: { ...body, updated_at: new Date().toISOString() } });

export async function POST(request) {
  const raw = await request.text();
  if (!verified(request.headers, raw)) return json({ error: 'Bad signature' }, 401);

  try {
    const { event, data } = JSON.parse(raw);
    const customer = data?.customer?.customer_code;
    if (!customer) return json({ ignored: true });
    const byCustomer = `customer_code=eq.${encodeURIComponent(customer)}`;

    if (event === 'charge.success') {
      const planCode = data.plan?.plan_code || data.plan_object?.plan_code || (typeof data.plan === 'string' ? data.plan : '');
      const price = Object.values(PRICES).find((p) => (planCode ? p.plan() === planCode : p.amount === data.amount));
      if (!price || data.currency !== 'ZAR' || data.amount < price.amount) return json({ ignored: true });
      const [row] = await db(`billing?${byCustomer}&select=current_period_end`);
      if (!row) return json({ ignored: true });
      const paidUntil = addMonths(data.paid_at || data.paidAt || Date.now(), price.months);
      const current = row.current_period_end ? new Date(row.current_period_end) : new Date(0);
      // Keeping the later date makes a repeated message harmless
      await update(byCustomer, { status: 'active', current_period_end: new Date(Math.max(paidUntil, current)).toISOString() });
    } else if (event === 'subscription.create') {
      await update(byCustomer, { subscription_code: data.subscription_code, status: 'active' });
    } else if (event === 'subscription.not_renew' || event === 'subscription.disable') {
      await update(`${byCustomer}&subscription_code=eq.${encodeURIComponent(data.subscription_code)}`, { status: 'cancelled' });
    } else if (event === 'invoice.payment_failed') {
      await update(byCustomer, { status: 'attention' });
    }
    return json({ received: true });
  } catch (err) {
    console.error(err);
    return json({ error: 'Try again' }, 500); // Paystack retries
  }
}

