import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { getDBStatus } from './config/db.js';
import { centralErrorHandler } from './middleware/errorMiddleware.js';
import { notFoundHandler } from './middleware/notFoundMiddleware.js';
import { requestLogger } from './middleware/requestLogger.js';
import authRoutes from './routes/authRoutes.js';
import buildRoutes from './routes/buildRoutes.js';
import listingRoutes from './routes/listingRoutes.js';
import offerRoutes from './routes/offerRoutes.js';
import { AppError } from './utils/AppError.js';

export const createApp = ({ registerExtraRoutes } = {}) => {
  const app = express();

  if (process.env.TRUST_PROXY) {
    app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);
  }

  // 1. Security headers
  app.use(helmet());

  // 2. CORS restricted to configured CLIENT_URL (supports comma-separated origins)
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser clients (Postman, curl, server-to-server) and configured frontend
        const normalized = origin ? origin.replace(/\/$/, '') : '';
        if (!origin || allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new AppError('Origin not allowed by CORS', 403));
      },
      credentials: true
    })
  );

  // 3. JSON body parsing with 100kb limit
  app.use(express.json({ limit: '100kb' }));

  // 4. Request telemetry logger
  if (process.env.NODE_ENV !== 'test') {
    app.use(requestLogger);
  }

  // 5. Health-check endpoint
  app.get('/api/health', (req, res) => {
    res.status(200).json({
      success: true,
      service: 'rigmarket-api',
      status: 'ok',
      database: getDBStatus(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  // Optional hook for test-only probe routes (unused in production)
  if (typeof registerExtraRoutes === 'function') {
    registerExtraRoutes(app);
  }

  // Domain routers
  app.use('/api/auth', authRoutes);
  app.use('/api/listings', listingRoutes);
  app.use('/api/builds', buildRoutes);
  app.use('/api/offers', offerRoutes);

  // 6. 404 handler for unmatched routes
  app.use(notFoundHandler);

  // 7. Centralized error handler (must be registered last)
  app.use(centralErrorHandler);

  return app;
};

export default createApp();
