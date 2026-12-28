import { json, getUser, db, paystack } from './_billing.js';

// Returns Paystack's own page where the customer changes their card or cancels
export async function POST(request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: 'Please sign in again.' }, 401);
    const [row] = await db(`billing?user_id=eq.${user.id}&select=subscription_code`);
    if (!row?.subscription_code) return json({ error: 'No subscription found yet.' }, 404);
    const data = await paystack(`subscription/${encodeURIComponent(row.subscription_code)}/manage/link`);
    return json({ url: data.link });
  } catch (err) {
    console.error(err);
    return json({ error: 'Could not open subscription settings.' }, 500);
  }
}
