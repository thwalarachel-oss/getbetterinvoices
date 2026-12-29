# GetBetterInvoices

Invoicing for South African businesses. React and Vite, Supabase for sign-in and data, Paystack for subscriptions, hosted on Vercel.

## 1. Database
Run `supabase/setup.sql` in the Supabase SQL Editor.

## 2. Vercel environment variables

| Name | Where to find it |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key. Secret: never add `VITE_` to its name |
| `PAYSTACK_SECRET_KEY` | Paystack secret key |
| `PAYSTACK_PLAN_MONTHLY` | Code of a R199 monthly plan in Paystack |
| `PAYSTACK_PLAN_YEARLY` | Code of a R1,990 annual plan in Paystack |

Without the two plan codes, customers are charged once and the subscription does not renew.

Redeploy after changing a variable.

## 3. Paystack webhook
In Paystack settings, set the webhook URL to `https://getbetterinvoices.com/api/paystack-webhook`.
Test and live mode each have their own URL, keys and plans.

## 4. Test before going live
1. Use Paystack test keys and test plan codes.
2. Create an account and subscribe from Settings.
3. Return to the app. Settings should show Pro and a paid-until date.
4. Use "Change card or cancel" and check that cancelling works.
