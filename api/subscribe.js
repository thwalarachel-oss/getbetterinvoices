import { PRICES, json, getUser, db, paystack } from './_billing.js';

// Starts a Paystack checkout. The billing row is saved first, so the webhook can find this customer.
export async function POST(request) {
  try {
    const user = await getUser(request);
    if (!user?.id || !user?.email) return json({ error: 'Please sign in again.' }, 401);

    const { interval } = await request.json().catch(() => ({}));
    const yearly = interval === 'yearly';
    const price = PRICES[yearly ? 'yearly' : 'monthly'];

    // Paystack returns the existing customer if this email is already known
    const customer = await paystack('customer', { email: user.email });
    await db('billing?on_conflict=user_id', {
      method: 'POST',
      body: { user_id: user.id, customer_code: customer.customer_code, updated_at: new Date().toISOString() },
      prefer: 'resolution=merge-duplicates,return=representation',
    });

    const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://getbetterinvoices.com';
    const plan = (price.plan() || '').trim();
    const data = await paystack('transaction/initialize', {
      email: user.email,
      amount: String(price.amount),
      currency: 'ZAR',
      callback_url: `${site}/?billing=return`,
      metadata: JSON.stringify({ user_id: user.id, interval: yearly ? 'yearly' : 'monthly' }),
      ...(plan ? { plan } : {}),
    });
    return json({ url: data.authorization_url });
  } catch (err) {
    console.error('api/subscribe error:', err);
    return json({ error: 'Could not start checkout. Please try again.' }, 500);
  }
}
