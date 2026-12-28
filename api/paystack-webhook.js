import crypto from 'crypto';

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).send('Method not allowed');
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secretKey || !supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({ error: 'Missing server environment variables' });
  }

  const rawBody = await readRawBody(req);
  const signature = req.headers['x-paystack-signature'];
  const expectedSignature = crypto
    .createHmac('sha512', secretKey)
    .update(rawBody)
    .digest('hex');

  if (!signature || signature !== expectedSignature) {
    return res.status(401).json({ error: 'Invalid Paystack signature' });
  }

  const event = JSON.parse(rawBody.toString('utf8'));
  if (event.event !== 'charge.success') {
    return res.status(200).json({ received: true, ignored: event.event });
  }

  const tx = event.data || {};
  const metadata = tx.metadata || {};
  if (metadata.app && metadata.app !== 'getbetterinvoices') {
    return res.status(200).json({ received: true, ignored: 'other_app' });
  }

  const entitlementRow = {
    user_id: metadata.user_id || null,
    email: tx.customer?.email || null,
    app_slug: 'getbetterinvoices',
    plan_tier: metadata.plan_tier || 'pro',
    status: 'active',
    paystack_reference: tx.reference,
    updated_at: new Date().toISOString(),
  };

  const response = await fetch(
    `${supabaseUrl}/rest/v1/user_entitlements?on_conflict=paystack_reference`,
    {
      method: 'POST',
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(entitlementRow),
    }
  );

  if (!response.ok) {
    const details = await response.text();
    return res.status(502).json({ error: 'Supabase upsert failed', details });
  }

  return res.status(200).json({ received: true });
}

