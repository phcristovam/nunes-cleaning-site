import test from 'node:test';
import assert from 'node:assert/strict';
import { handleRequest } from '../cloudflare/worker/src/index.mjs';

const origin = 'https://phcristovam.github.io';
const validPayload = {
  name: 'Jamie Example',
  email: 'jamie@example.com',
  phone: '(603) 555-0142',
  city: 'Concord',
  service: 'Painting',
  turnstileToken: 'test-turnstile-token',
};

function makeDatabase() {
  const calls = [];
  return {
    calls,
    prepare(sql) {
      return {
        bind(...values) {
          return { run: async () => { calls.push({ sql, values }); return { success: true }; } };
        },
      };
    },
  };
}

function makeEnv(DB = makeDatabase(), overrides = {}) {
  return {
    DB,
    ALLOWED_ORIGINS: origin,
    TURNSTILE_HOSTNAMES: 'phcristovam.github.io',
    TURNSTILE_SECRET_KEY: 'test-only-secret',
    RESEND_API_KEY: 'test-only-secret',
    RESEND_FROM_EMAIL: 'Nunes Leads <verified@example.com>',
    LEAD_NOTIFICATION_EMAIL: 'client@example.com',
    ...overrides,
  };
}

function makeRequest(payload = validPayload, requestOrigin = origin) {
  return new Request('https://worker.example/submit', {
    method: 'POST',
    headers: { origin: requestOrigin, 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

test('accepts a lead only after server-side Turnstile verification, stores it, and sends email', async () => {
  const DB = makeDatabase();
  const fetchCalls = [];
  const fetchImpl = async (url, options) => {
    fetchCalls.push({ url: String(url), options });
    if (String(url).includes('siteverify')) {
      return Response.json({ success: true, hostname: 'phcristovam.github.io' });
    }
    return Response.json({ id: 'email_test' }, { status: 200 });
  };

  const response = await handleRequest(makeRequest(), makeEnv(DB), {
    fetch: fetchImpl,
    uuid: () => 'lead-test-id',
    now: () => new Date('2026-12-06T12:00:00.000Z'),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.deepEqual(body, { received: true, emailSent: true });
  assert.equal(DB.calls.length, 2);
  assert.match(DB.calls[0].sql, /INSERT INTO leads/u);
  assert.deepEqual(DB.calls[0].values.slice(0, 6), ['lead-test-id', 'Jamie Example', 'jamie@example.com', '(603) 555-0142', 'Concord', 'Painting']);
  assert.match(DB.calls[1].sql, /notification_status = \?1/u);
  assert.equal(fetchCalls.length, 2);
  assert.equal(fetchCalls[1].options.headers.authorization, 'Bearer test-only-secret');
  assert.deepEqual(JSON.parse(fetchCalls[1].options.body).to, ['client@example.com']);
});

test('keeps a verified lead in D1 and records notification failure if Resend is unavailable', async () => {
  const DB = makeDatabase();
  const fetchImpl = async url => String(url).includes('siteverify')
    ? Response.json({ success: true, hostname: 'phcristovam.github.io' })
    : Response.json({ message: 'provider unavailable' }, { status: 503 });

  const response = await handleRequest(makeRequest(), makeEnv(DB), {
    fetch: fetchImpl,
    uuid: () => 'lead-stored-id',
    now: () => new Date('2026-12-06T12:00:00.000Z'),
    logger: { error() {} },
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.deepEqual(body, { received: true, emailSent: false });
  assert.equal(DB.calls.length, 2);
  assert.deepEqual(DB.calls[1].values, ['failed', null, 'lead-stored-id']);
});

test('rejects requests from an unlisted origin before touching D1', async () => {
  const DB = makeDatabase();
  const response = await handleRequest(makeRequest(validPayload, 'https://attacker.example'), makeEnv(DB), {
    fetch: async () => { throw new Error('must not call external services'); },
  });
  assert.equal(response.status, 403);
  assert.equal(DB.calls.length, 0);
});

test('does not store a filled honeypot', async () => {
  const DB = makeDatabase();
  const payload = { ...validPayload, website: 'bot-filled-this' };
  const response = await handleRequest(makeRequest(payload), makeEnv(DB), {
    fetch: async () => { throw new Error('must not call external services'); },
  });
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { received: true });
  assert.equal(DB.calls.length, 0);
});

test('rejects invalid services before storing or sending', async () => {
  const DB = makeDatabase();
  const response = await handleRequest(makeRequest({ ...validPayload, service: 'Roofing' }), makeEnv(DB), {
    fetch: async () => { throw new Error('must not call external services'); },
  });
  assert.equal(response.status, 400);
  assert.equal(DB.calls.length, 0);
});

test('answers an allowed CORS preflight without touching D1', async () => {
  const DB = makeDatabase();
  const response = await handleRequest(new Request('https://worker.example/submit', {
    method: 'OPTIONS',
    headers: { origin },
  }), makeEnv(DB));
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.equal(DB.calls.length, 0);
});

test('rejects a failed or wrong-host Turnstile token before storing', async () => {
  const DB = makeDatabase();
  const fetchImpl = async () => Response.json({ success: true, hostname: 'attacker.example' });
  const response = await handleRequest(makeRequest(), makeEnv(DB), { fetch: fetchImpl });
  assert.equal(response.status, 400);
  assert.equal(DB.calls.length, 0);
});

test('rejects oversized JSON before external calls or D1 writes', async () => {
  const DB = makeDatabase();
  const request = new Request('https://worker.example/submit', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'x'.repeat(9000) }),
  });
  const response = await handleRequest(request, makeEnv(DB), {
    fetch: async () => { throw new Error('must not call external services'); },
  });
  assert.equal(response.status, 413);
  assert.equal(DB.calls.length, 0);
});

test('fails closed when D1 cannot store the lead', async () => {
  const DB = {
    calls: [],
    prepare(sql) {
      return { bind(...values) { return { run: async () => { DB.calls.push({ sql, values }); throw new Error('synthetic database failure'); } }; } };
    },
  };
  let emailAttempted = false;
  const fetchImpl = async url => {
    if (String(url).includes('siteverify')) return Response.json({ success: true, hostname: 'phcristovam.github.io' });
    emailAttempted = true;
    return Response.json({ id: 'unexpected' });
  };
  const response = await handleRequest(makeRequest(), makeEnv(DB), {
    fetch: fetchImpl,
    logger: { error() {} },
  });
  assert.equal(response.status, 500);
  assert.equal(emailAttempted, false);
  assert.equal(DB.calls.length, 1);
});

test('fails closed when required mail or verification settings are missing', async () => {
  const DB = makeDatabase();
  const response = await handleRequest(makeRequest(), makeEnv(DB, { LEAD_NOTIFICATION_EMAIL: '' }), {
    fetch: async () => { throw new Error('must not call external services'); },
  });
  assert.equal(response.status, 503);
  assert.equal(DB.calls.length, 0);
});
