import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLead } from '../cloudflare/worker/src/validation.mjs';

test('normalizes valid lead fields and discards unrecognized input', () => {
  const result = validateLead({
    name: '  Jamie Example  ',
    email: 'JAMIE@example.com',
    phone: ' (603) 555-0142 ',
    city: ' Concord ',
    service: 'Painting',
    status: 'admin',
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.value, {
    name: 'Jamie Example',
    email: 'jamie@example.com',
    phone: '(603) 555-0142',
    city: 'Concord',
    service: 'Painting',
  });
});

test('rejects a malformed email', () => {
  assert.equal(validateLead({ name: 'Jamie', email: 'not-an-email', service: 'Painting' }).field, 'email');
});

test('rejects a service that is not on the public form', () => {
  assert.equal(validateLead({ name: 'Jamie', email: 'jamie@example.com', service: 'Roofing' }).field, 'service');
});

test('rejects missing required values, unsupported control characters, and overlong text', () => {
  assert.equal(validateLead({ name: '', email: 'jamie@example.com', service: 'Painting' }).field, 'name');
  assert.equal(validateLead({ name: 'Jamie\u0000', email: 'jamie@example.com', service: 'Painting' }).field, 'name');
  assert.equal(validateLead({ name: 'Jamie\nBcc: intruder@example.com', email: 'jamie@example.com', service: 'Painting' }).field, 'name');
  assert.equal(validateLead({ name: 'J'.repeat(121), email: 'jamie@example.com', service: 'Painting' }).field, 'name');
});

test('rejects non-object request bodies', () => {
  assert.equal(validateLead(null).ok, false);
  assert.equal(validateLead([]).ok, false);
});
