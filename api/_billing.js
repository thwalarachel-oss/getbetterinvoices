// Shared server code. Files starting with "_" are not public URLs on Vercel.
export const PRICES = {
  monthly: { amount: 19900, plan: () => process.env.PAYSTACK_PLAN_MONTHLY, months: 1 },
  yearly: { amount: 199000, plan: () => process.env.PAYSTACK_PLAN_YEARLY, months: 12 },
};

const supabaseUrl = () => (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');

export const json = (body, status = 200) => Response.json(body, { status });

// Who is calling? Ask Supabase to check their sign-in token.
export async function getUser(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer /i, '');
  if (!token) return null;
  const res = await fetch(`${supabaseUrl()}/auth/v1/user`, {
    headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${token}` },
  });
  return res.ok ? res.json() : null;
}

// Database access with the service role key. Never expose this key to the browser.
export async function db(path, { method = 'GET', body, prefer = 'return=representation' } = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await fetch(`${supabaseUrl()}/rest/v1/${path}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: prefer },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Database error ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : [];
}

export async function paystack(path, body) {
  const res = await fetch(`https://api.paystack.co/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status === false) throw new Error(data.message || `Paystack error ${res.status}`);
  return data.data;
}

export const isPaid = (row) => Boolean(row?.current_period_end) && new Date(row.current_period_end) > new Date();

