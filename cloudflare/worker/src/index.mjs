import { validateLead } from './validation.mjs';

const jsonBaseHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

function response(body, status, origin = '', allowedOrigins = []) {
  const headers = new Headers(jsonBaseHeaders);
  if (origin && allowedOrigins.includes(origin)) {
    headers.set('access-control-allow-origin', origin);
    headers.set('access-control-allow-methods', 'POST, OPTIONS');
    headers.set('access-control-allow-headers', 'content-type');
    headers.set('vary', 'Origin');
  }
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

function csv(value) {
  return String(value ?? '').split(',').map(item => item.trim()).filter(Boolean);
}

async function verifyTurnstile(token, env, fetchImpl) {
  if (!token || !env.TURNSTILE_SECRET_KEY) return false;
  const expectedHosts = csv(env.TURNSTILE_HOSTNAMES).map(host => host.toLowerCase());
  if (!expectedHosts.length) return false;

  const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  const result = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  if (!result.ok) return false;
  const verification = await result.json();
  return verification.success === true
    && expectedHosts.includes(String(verification.hostname ?? '').toLowerCase());
}

function notificationText(lead) {
  return [
    'New website request',
    '',
    `Name: ${lead.name}`,
    `Email: ${lead.email}`,
    `Phone: ${lead.phone || 'Not provided'}`,
    `City: ${lead.city || 'Not provided'}`,
    `Service: ${lead.service}`,
  ].join('\n');
}

async function sendNotification(lead, env, fetchImpl) {
  const result = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [env.LEAD_NOTIFICATION_EMAIL],
      reply_to: lead.email,
      subject: `New ${lead.service} request`,
      text: notificationText(lead),
    }),
  });
  return result.ok;
}

export async function handleRequest(request, env, options = {}) {
  const fetchImpl = options.fetch ?? fetch;
  const logger = options.logger ?? console;
  const uuid = options.uuid ?? (() => crypto.randomUUID());
  const now = options.now ?? (() => new Date());
  const origin = request.headers.get('origin') ?? '';
  const allowedOrigins = csv(env.ALLOWED_ORIGINS);
  const requestUrl = new URL(request.url);

  if (requestUrl.pathname !== '/submit') return response({ error: 'not_found' }, 404, origin, allowedOrigins);
  if (request.method === 'OPTIONS') {
    return allowedOrigins.includes(origin)
      ? response({}, 204, origin, allowedOrigins)
      : response({ error: 'origin_not_allowed' }, 403);
  }
  if (!origin || !allowedOrigins.includes(origin)) {
    return response({ error: 'origin_not_allowed' }, 403);
  }
  if (request.method !== 'POST') return response({ error: 'method_not_allowed' }, 405, origin, allowedOrigins);

  const mailConfigured = env.RESEND_API_KEY && env.RESEND_FROM_EMAIL && env.LEAD_NOTIFICATION_EMAIL;
  if (!env.DB || !mailConfigured || !env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_HOSTNAMES) {
    return response({ error: 'service_not_configured' }, 503, origin, allowedOrigins);
  }

  let payload;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > 8192) {
      return response({ error: 'request_too_large' }, 413, origin, allowedOrigins);
    }
    payload = JSON.parse(raw);
  } catch {
    return response({ error: 'invalid_request' }, 400, origin, allowedOrigins);
  }

  // Neutral success keeps automated honeypot submissions out of D1 and email.
  if (payload && typeof payload === 'object' && typeof payload.website === 'string' && payload.website.trim()) {
    return response({ received: true }, 201, origin, allowedOrigins);
  }

  const validated = validateLead(payload);
  if (!validated.ok) return response({ error: 'invalid_lead', field: validated.field }, 400, origin, allowedOrigins);

  let verified = false;
  try {
    verified = await verifyTurnstile(String(payload.turnstileToken ?? ''), env, fetchImpl);
  } catch (error) {
    logger.error('Turnstile verification failed:', error instanceof Error ? error.name : 'unknown');
  }
  if (!verified) return response({ error: 'verification_failed' }, 400, origin, allowedOrigins);

  const lead = validated.value;
  const id = uuid();
  const receivedAt = now().toISOString();
  try {
    await env.DB.prepare(`
      INSERT INTO leads (id, name, email, phone, city, service, created_at, notification_status)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'pending')
    `).bind(id, lead.name, lead.email, lead.phone, lead.city, lead.service, receivedAt).run();
  } catch (error) {
    logger.error('Lead storage failed:', error instanceof Error ? error.name : 'unknown');
    return response({ error: 'request_not_saved' }, 500, origin, allowedOrigins);
  }

  let emailSent = false;
  try {
    emailSent = await sendNotification(lead, env, fetchImpl);
    if (!emailSent) logger.error('Lead notification failed with a non-success response.');
  } catch (error) {
    logger.error('Lead notification failed:', error instanceof Error ? error.name : 'unknown');
  }

  try {
    await env.DB.prepare(`
      UPDATE leads
      SET notification_status = ?1, notification_sent_at = ?2
      WHERE id = ?3
    `).bind(emailSent ? 'sent' : 'failed', emailSent ? now().toISOString() : null, id).run();
  } catch (error) {
    logger.error('Lead notification status update failed:', error instanceof Error ? error.name : 'unknown');
  }

  return response({ received: true, emailSent }, 201, origin, allowedOrigins);
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
