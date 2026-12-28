import { PRICES, json, getUser, db, paystack, isPaid } from './_billing.js';

export async function POST(request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: 'Please sign in again.' }, 401);
    const { interval } = await request.json().catch(() => ({}));
    const price = PRICES[interval];
    if (!price || !price.plan()) return json({ error: 'That plan is not set up.' }, 400);

    const [row] = await db(`billing?user_id=eq.${user.id}&select=*`);
    if (isPaid(row) && row.status === 'active') return json({ error: 'You already have an active subscription.' }, 409);

    // Link the Paystack customer to this account before they pay
    const customer = await paystack('customer', { email: user.email });
    await db('billing?on_conflict=user_id', {
      method: 'POST',
      prefer: 'resolution=merge-duplicates,return=representation',
      body: { user_id: user.id, email: user.email, customer_code: customer.customer_code, updated_at: new Date().toISOString() },
    });

    const checkout = await paystack('transaction/initialize', {
      email: user.email,
      amount: price.amount,
      currency: 'ZAR',
      plan: price.plan(),
      channels: ['card'],
      callback_url: `${process.env.APP_URL}/?billing=return`,
      metadata: { user_id: user.id },
    });
    return json({ url: checkout.authorization_url });
  } catch (err) {
    console.error(err);
    return json({ error: 'Could not start the payment. Try again.' }, 500);
  }
}

