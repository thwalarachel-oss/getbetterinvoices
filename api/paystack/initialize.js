export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ error: 'Missing PAYSTACK_SECRET_KEY' });
  }

  const { email, planCode, amountZar, userId, callbackUrl } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: 'Customer email is required' });
  }

  const payload = {
    email,
    currency: 'ZAR',
    ...(planCode
      ? { plan: planCode }
      : { amount: Math.round((Number(amountZar) || 149) * 100) }),
    callback_url:
      callbackUrl || 'https://getbetterinvoices.vercel.app/?billing=verified',
    metadata: {
      app: 'getbetterinvoices',
      user_id: userId || null,
      plan_tier: 'pro',
    },
  };

  try {
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok || !data.status) {
      return res.status(502).json({
        error: data.message || 'Paystack initialization failed',
      });
    }

    return res.status(200).json({
      authorization_url: data.data.authorization_url,
      reference: data.data.reference,
    });
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Unexpected error initializing Paystack checkout',
    });
  }
}

