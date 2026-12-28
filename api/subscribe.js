// api/subscribe.js
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(rest|auth)\/v1$/i, '');
  const SUPABASE_ANON_KEY = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const PAYSTACK_SECRET_KEY = (process.env.PAYSTACK_SECRET_KEY || '').trim();

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(500).json({ error: 'Supabase environment variables are missing on Vercel.' });
  }
  if (!PAYSTACK_SECRET_KEY) {
    return res.status(500).json({ error: 'PAYSTACK_SECRET_KEY is missing on Vercel.' });
  }

  // 1. Read the Bearer token sent by billingRequest() in src/App.jsx
  const authHeader = req.headers.authorization || req.headers.Authorization || '';
  const match = String(authHeader).match(/^Bearer\s+(.+)$/i);
  const accessToken = match ? match[1].trim() : '';

  if (!accessToken) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token.' });
  }

  try {
    // 2. Verify the user directly with Supabase Auth
    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const user = await userRes.json().catch(() => null);
    if (!userRes.ok || !user?.id || !user?.email) {
      return res.status(401).json({ error: 'Invalid or expired sign-in session. Please sign in again.' });
    }

    // 3. Pick interval and optional Paystack plan code
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const isYearly = body.interval === 'yearly';

    const amount = isYearly ? 199000 : 19900; // R1,990/yr or R199/mo in cents
    const planCode = isYearly
      ? (process.env.PAYSTACK_PLAN_YEARLY || '').trim()
      : (process.env.PAYSTACK_PLAN_MONTHLY || '').trim();

    const origin =
      req.headers.origin ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : 'https://getbetterinvoices.com');

    const payload = {
      email: user.email,
      amount: String(amount),
      currency: 'ZAR',
      callback_url: `${origin}/?billing=return`,
      metadata: JSON.stringify({
        user_id: user.id,
        interval: isYearly ? 'yearly' : 'monthly',
      }),
    };

    if (planCode) {
      payload.plan = planCode;
    }

    // 4. Initialize Paystack transaction
    const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const psData = await psRes.json().catch(() => ({}));
    if (!psRes.ok || !psData?.status || !psData?.data?.authorization_url) {
      return res.status(502).json({
        error: psData?.message || 'Could not initialize Paystack checkout.',
      });
    }

    return res.status(200).json({ url: psData.data.authorization_url });
  } catch (err) {
    console.error('api/subscribe error:', err);
    return res.status(500).json({ error: err?.message || 'Server error while starting checkout.' });
  }
}

