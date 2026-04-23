import 'dotenv/config';

function required(name, fallback = '') {
  const v = process.env[name] ?? fallback;
  if (!v && fallback === '') {
    throw new Error(`Missing required env: ${name}`);
  }
  return v;
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/restaurant_saas'),
  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET', 'dev-access-secret-min-32-characters!!'),
    refreshSecret: required('JWT_REFRESH_SECRET', 'dev-refresh-secret-min-32-characters!'),
    accessExpires: process.env.JWT_ACCESS_EXPIRES || '15m',
    refreshExpires: process.env.JWT_REFRESH_EXPIRES || '7d',
  },
  integration: {
    hmacSecret: required('INTEGRATION_HMAC_SECRET', 'dev-integration-hmac-secret-key'),
    maxSkewSeconds: Number(process.env.INTEGRATION_MAX_SKEW_SECONDS) || 300,
    /** Per-key window for WhatsApp ingest rate limiting */
    ingestRateLimitWindowMs: Number(process.env.INTEGRATION_RL_WINDOW_MS) || 60_000,
    ingestRateLimitMax: Number(process.env.INTEGRATION_RL_MAX) || 120,
  },
  allowOpenRegistration: process.env.ALLOW_OPEN_REGISTRATION === 'true',
  /** One-time bootstrap for first super_admin via POST /api/v1/setup/super-admin */
  setupSecret: process.env.SETUP_SECRET || '',
  /** Comma-separated browser origins (e.g. https://app.example.com,https://admin.example.com) */
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3001')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  /** WhatsApp session TTL used when extending `expiresAt` */
  whatsappSessionTtlHours: Number(process.env.WHATSAPP_SESSION_TTL_HOURS) || 72,
};
