import rateLimit from 'express-rate-limit';

export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
export const AUTH_RATE_LIMIT_MAX = 20;

export const createAuthRateLimiter = ({
  windowMs = AUTH_RATE_LIMIT_WINDOW_MS,
  limit = AUTH_RATE_LIMIT_MAX
} = {}) =>
  rateLimit({
    windowMs,
    limit,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        message: 'Too many authentication attempts. Please try again later.',
        errors: []
      });
    }
  });

export const authRateLimiter = createAuthRateLimiter();
