import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mongoose from 'mongoose';
import { apiRouter } from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';
import { AppError } from './utils/errors.js';
import { config } from './config/index.js';

const app = express();

if (config.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

app.use(compression());

app.use(
  cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin) {
        return callback(null, true);
      }
      if (config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (config.nodeEnv !== 'production') {
        return callback(null, true);
      }
      return callback(null, false);
    },
  }),
);

app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  }),
);

app.get('/health', (_req, res) => {
  res.json({ ok: true, env: config.nodeEnv });
});

app.get('/health/ready', (_req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({ ok, mongo: mongoose.connection.readyState });
});

app.use('/api', apiRouter);

app.use((_req, _res, next) => {
  next(new AppError('NOT_FOUND', 'Route not found', 404));
});

app.use(errorHandler);

export default app;
