const MAX_LENGTH = Object.freeze({ name: 120, email: 254, phone: 32, city: 120 });
export const LEAD_SERVICES = Object.freeze([
  'Recurring cleaning',
  'Office cleaning',
  'Post-construction',
  'Painting',
]);

function text(value, field, { required = false } = {}) {
  if (typeof value !== 'string') return { ok: false, field };
  const normalized = value.trim();
  if (required && !normalized) return { ok: false, field };
  if (normalized.length > MAX_LENGTH[field]) return { ok: false, field };
  if (/[\u0000-\u001f\u007f]/u.test(normalized)) {
    return { ok: false, field };
  }
  return { ok: true, value: normalized };
}

export function validateLead(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, field: 'payload' };
  }

  const name = text(payload.name, 'name', { required: true });
  if (!name.ok) return name;

  const email = text(payload.email, 'email', { required: true });
  if (!email.ok || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email.value)) {
    return { ok: false, field: 'email' };
  }

  const phone = text(payload.phone ?? '', 'phone');
  if (!phone.ok) return phone;
  const city = text(payload.city ?? '', 'city');
  if (!city.ok) return city;

  if (typeof payload.service !== 'string' || !LEAD_SERVICES.includes(payload.service.trim())) {
    return { ok: false, field: 'service' };
  }

  return {
    ok: true,
    value: {
      name: name.value,
      email: email.value.toLowerCase(),
      phone: phone.value,
      city: city.value,
      service: payload.service.trim(),
    },
  };
}
