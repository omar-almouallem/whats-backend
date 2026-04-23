import { config } from '../config/index.js';
import { AppError } from '../utils/errors.js';
import { hmacSha256Hex, timingSafeEqualString } from '../utils/cryptoUtil.js';

/**
 * HMAC over `${timestamp}.${rawBody}` with secret INTEGRATION_HMAC_SECRET
 * Headers: X-Timestamp (unix seconds), X-Signature (hex)
 */
export function integrationHmacAuth(req, _res, next) {
  const ts = req.headers['x-timestamp'];
  const sig = req.headers['x-signature'];
  if (!ts || !sig) {
    return next(new AppError('UNAUTHORIZED', 'Missing integration signature', 401));
  }
  const now = Math.floor(Date.now() / 1000);
  const t = Number(ts);
  if (!Number.isFinite(t)) {
    return next(new AppError('UNAUTHORIZED', 'Invalid timestamp', 401));
  }
  if (Math.abs(now - t) > config.integration.maxSkewSeconds) {
    return next(new AppError('UNAUTHORIZED', 'Stale request', 401));
  }
  const raw = req.rawBody;
  if (raw === undefined || raw === null) {
    return next(new AppError('INTERNAL_ERROR', 'Raw body not captured', 500));
  }
  const payload = `${ts}.${raw}`;
  const expected = hmacSha256Hex(config.integration.hmacSecret, payload);
  if (!timingSafeEqualString(String(sig).toLowerCase(), expected.toLowerCase())) {
    return next(new AppError('UNAUTHORIZED', 'Bad signature', 401));
  }
  return next();
}
