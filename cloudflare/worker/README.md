# Lead intake — Cloudflare Workers + D1 + Resend

This Worker is the server-side endpoint for the public quote form. It validates each request, verifies Cloudflare Turnstile, stores the lead in D1, then sends an email through Resend. There is no client dashboard. The Worker exposes no read endpoint for the D1 table.

## Current status

- Worker code, D1 migration, frontend wiring, and Node tests are in the repository.
- `backend-config.js` intentionally leaves the Worker URL and Turnstile public site key blank. The live website therefore continues to label the form as preview-only and does not submit data.
- The recipient email is not configured yet. The Worker fails closed until its D1 binding, Turnstile settings, Resend sender, API key, and recipient address are configured.
- The dashboard/Supabase files were removed from this branch. No database, Worker, Resend domain, or secret was created or deployed.

## Test locally

From the repository root:

```sh
npm test
node --check script.js
node --check cloudflare/worker/src/index.mjs
```

The Node tests inject a fake D1 binding and fake Turnstile/Resend responses; they do not send email or contact production services.

## Provision Cloudflare when the client email is available

1. Authenticate Wrangler to the Cloudflare account that should own the service.
2. From `cloudflare/worker/`, create the database with `npx wrangler d1 create nunes-cleaning-leads`. Copy its generated ID into `wrangler.toml`, replacing `SET_AFTER_D1_CREATE`; never invent an ID.
3. Apply the schema with `npx wrangler d1 migrations apply DB --remote` from `cloudflare/worker/`.
4. Register the published hostname in Cloudflare Turnstile and verify a sender domain in Resend. Decide the sender address; the client destination email will be added when supplied.
5. Deploy the Worker from `cloudflare/worker/` with `npx wrangler deploy`. Until its required settings exist, it returns `503` and the public form remains disabled.
6. Add Worker secrets through Wrangler or the Cloudflare Dashboard: `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `LEAD_NOTIFICATION_EMAIL`. Secret values must not be committed. `wrangler secret put` deploys a new Worker version immediately; set each value only in the secure prompt/dashboard.
7. Test a valid submission and confirm the D1 row plus email delivery. Also verify invalid services, invalid email, wrong Turnstile hostname, and an unlisted origin are rejected. A request remains stored in D1 if Resend fails, with notification status marked `failed`.
8. Only after the end-to-end test succeeds, add the Worker URL and Turnstile **site key** to `backend-config.js`, then push the static site. Never put `RESEND_API_KEY` or `TURNSTILE_SECRET_KEY` in browser code.

The form must remain in preview mode until all of the above is configured and an end-to-end test succeeds.

## Lead count

D1 retains each accepted request even if Resend is unavailable. To inspect total volume from the Cloudflare D1 console or Wrangler, run:

```sql
SELECT COUNT(*) AS total_leads FROM leads;
```

Notification state is stored as `pending`, `sent`, or `failed`. The Worker has no public route for listing leads or counts.
