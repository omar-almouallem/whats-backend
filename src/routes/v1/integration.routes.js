import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { integrationController } from '../../controllers/integration.controller.js';
import { integrationHmacAuth, validate } from '../../middleware/index.js';
import { whatsappIngestBody, whatsappOutgoingBody } from '../../validators/integration.js';
import { config } from '../../config/index.js';

export const integrationRoutes = Router();

const integrationLimiter = rateLimit({
  windowMs: config.integration.ingestRateLimitWindowMs,
  max: config.integration.ingestRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
});

integrationRoutes.use(integrationLimiter);

integrationRoutes.post(
  '/whatsapp/ingest',
  integrationHmacAuth,
  validate(whatsappIngestBody),
  integrationController.whatsappIngest,
);

integrationRoutes.post(
  '/whatsapp/incoming',
  integrationHmacAuth,
  validate(whatsappIngestBody),
  integrationController.whatsappIngest,
);

integrationRoutes.post(
  '/whatsapp/outgoing',
  integrationHmacAuth,
  validate(whatsappOutgoingBody),
  integrationController.whatsappOutgoing,
);
