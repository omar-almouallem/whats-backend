/**
 * Lightweight smoke checks for API + (optional) WhatsApp ingest HMAC.
 * Run from backend directory: node scripts/e2e-smoke.mjs
 *
 * Env (optional):
 *   SMOKE_EMAIL / SMOKE_PASSWORD — staff or super_admin login
 *   SMOKE_PHONE_NUMBER_ID + SMOKE_WA_ID — if set, POST /integration/whatsapp/incoming once
 */
import 'dotenv/config';
import { createHmac } from 'crypto';

const API = (process.env.SMOKE_API_BASE || 'http://localhost:3000/api/v1').replace(/\/$/, '');

async function main() {
  const ready = await fetch(`${API.replace(/\/api\/v1$/, '')}/health/ready`);
  const readyJson = await ready.json();
  if (!ready.ok) {
    console.error('FAIL: /health/ready', ready.status, readyJson);
    process.exit(1);
  }
  console.log('OK: /health/ready', readyJson);

  const email = process.env.SMOKE_EMAIL;
  const password = process.env.SMOKE_PASSWORD;
  if (email && password) {
    const login = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const loginJson = await login.json();
    if (!login.ok) {
      console.error('FAIL: /auth/login', login.status, loginJson);
      process.exit(1);
    }
    console.log('OK: /auth/login', loginJson.staff?.role);

    const token = loginJson.accessToken;
    const admin = await fetch(`${API}/admin/restaurants`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const adminJson = await admin.json();
    if (!admin.ok) {
      console.warn('WARN: /admin/restaurants', admin.status, adminJson);
    } else {
      console.log('OK: /admin/restaurants count', Array.isArray(adminJson) ? adminJson.length : '?');
    }
  } else {
    console.log('SKIP: SMOKE_EMAIL / SMOKE_PASSWORD not set');
  }

  const phoneNumberId = process.env.SMOKE_PHONE_NUMBER_ID;
  const waId = process.env.SMOKE_WA_ID || '15551234567';
  const secret = process.env.INTEGRATION_HMAC_SECRET;
  if (phoneNumberId && secret) {
    const bodyObj = {
      phoneNumberId,
      waId,
      profileName: 'Smoke',
      messageId: `wamid.smoke.${Date.now()}`,
      type: 'text',
      text: 'MENU',
    };
    const rawBody = JSON.stringify(bodyObj);
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = createHmac('sha256', secret)
      .update(`${ts}.${rawBody}`, 'utf8')
      .digest('hex');
    const ing = await fetch(`${API}/integration/whatsapp/incoming`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Timestamp': ts,
        'X-Signature': sig,
      },
      body: rawBody,
    });
    const ingJson = await ing.json();
    if (!ing.ok) {
      console.error('FAIL: ingest', ing.status, ingJson);
      process.exit(1);
    }
    console.log('OK: ingest duplicate=', ingJson.duplicate, 'replies=', ingJson.replies?.length);
  } else {
    console.log('SKIP: SMOKE_PHONE_NUMBER_ID or INTEGRATION_HMAC_SECRET not set');
  }

  console.log('Smoke finished.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
