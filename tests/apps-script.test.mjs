import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../google-apps-script/Code.js', import.meta.url), 'utf8');

function harness({ mailThrows = false } = {}) {
  const rows = [];
  const cells = {};
  const mails = [];
  const cacheStore = new Map();
  const sheet = {
    appendRow: row => rows.push(row),
    getLastRow: () => rows.length + 1,
    getRange: (r, c) => ({ setValue: v => { cells[`${r},${c}`] = v; }, setNumberFormat: () => {} }),
    getParent: () => ({ getUrl: () => 'https://docs.google.com/spreadsheets/d/test' }),
  };
  const ctx = {
    console: { error: () => {} },
    Date, JSON, Math, Number, String, Array,
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => (key === 'NOTIFY_EMAIL' ? 'owner@example.com' : null) }) },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }) },
    CacheService: { getScriptCache: () => ({ get: k => cacheStore.get(k) ?? null, put: (k, v) => cacheStore.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    MailApp: { sendEmail: msg => { if (mailThrows) throw new Error('quota'); mails.push(msg); } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'fallback@example.com' }) },
  };
  vm.createContext(ctx);
  vm.runInContext(source, ctx);
  const post = body => ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } });
  return { post, rows, cells, mails };
}

const valid = { name: 'Maria Silva', email: 'Maria@Example.com', phone: '+1 603 555 0100', city: 'Concord', service: 'Office cleaning', website: '', elapsedMs: 9000 };

test('valid lead is saved to the sheet and emailed to the owner', () => {
  const h = harness();
  const res = h.post(valid);
  assert.deepEqual(res, { received: true, emailSent: true });
  assert.equal(h.rows.length, 1);
  const [received, name, email, phone, city, service, status, notes, alert] = h.rows[0];
  assert.ok(received instanceof Date);
  assert.equal(name, 'Maria Silva');
  assert.equal(email, 'maria@example.com');
  assert.equal(phone, "'+1 603 555 0100");
  assert.equal(city, 'Concord');
  assert.equal(service, 'Office cleaning');
  assert.equal(status, 'New');
  assert.equal(notes, '');
  assert.equal(alert, 'Pending');
  assert.equal(h.cells['2,9'], 'Sent');
  assert.equal(h.mails.length, 1);
  assert.equal(h.mails[0].to, 'owner@example.com');
  assert.equal(h.mails[0].replyTo, 'maria@example.com');
  assert.match(h.mails[0].subject, /Office cleaning, Maria Silva \(Concord\)/u);
});

test('honeypot and too-fast submissions are silently dropped', () => {
  const h = harness();
  assert.deepEqual(h.post({ ...valid, website: 'spam.example' }), { received: true });
  assert.deepEqual(h.post({ ...valid, elapsedMs: 300 }), { received: true });
  assert.equal(h.rows.length, 0);
  assert.equal(h.mails.length, 0);
});

test('invalid fields are rejected without saving', () => {
  const h = harness();
  assert.equal(h.post({ ...valid, email: 'not-an-email' }).field, 'email');
  assert.equal(h.post({ ...valid, name: '  ' }).field, 'name');
  assert.equal(h.post({ ...valid, service: 'Window washing' }).field, 'service');
  assert.equal(h.post({ ...valid, city: 'x'.repeat(121) }).field, 'city');
  assert.equal(h.post('not json').error, 'invalid_request');
  assert.equal(h.rows.length, 0);
});

test('formula injection is neutralised and HTML is escaped in the email', () => {
  const h = harness();
  h.post({ ...valid, name: '=HYPERLINK("http://evil")', city: '<b>Bow</b>' });
  assert.equal(h.rows[0][1], `'=HYPERLINK("http://evil")`);
  assert.ok(!h.mails[0].htmlBody.includes('<b>Bow</b>'));
  assert.ok(h.mails[0].htmlBody.includes('&lt;b&gt;Bow&lt;/b&gt;'));
});

test('a quick duplicate of the same request is not stored twice', () => {
  const h = harness();
  h.post(valid);
  assert.equal(h.post(valid).duplicate, true);
  assert.equal(h.rows.length, 1);
});

test('lead stays in the sheet when the email fails', () => {
  const h = harness({ mailThrows: true });
  assert.deepEqual(h.post(valid), { received: true, emailSent: false });
  assert.equal(h.rows.length, 1);
  assert.equal(h.cells['2,9'], 'Failed');
});
