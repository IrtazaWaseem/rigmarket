const toStringArray = (value) => {
  if (!Array.isArray(value)) {
    return value ? [String(value)] : [];
  }
  return value.map((item) => String(item));
};

export const normalizeError = (err) => {
  if (!err || typeof err !== 'object') {
    return {
      statusCode: 500,
      message: 'Internal server error',
      errors: []
    };
  }

  // Malformed JSON body from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return {
      statusCode: 400,
      message: 'Invalid JSON payload',
      errors: ['Request body contains malformed JSON']
    };
  }

  // Request body exceeds express.json({ limit: '100kb' })
  if (err.type === 'entity.too.large' || err.status === 413) {
    return {
      statusCode: 413,
      message: 'Request payload too large',
      errors: ['Request body exceeds the 100kb limit']
    };
  }

  // Defensive fallback for unmapped JWT verification errors
  if (err.name === 'TokenExpiredError') {
    return {
      statusCode: 401,
      message: 'Authentication token has expired',
      errors: []
    };
  }

  if (err.name === 'JsonWebTokenError') {
    return {
      statusCode: 401,
      message: 'Invalid authentication token',
      errors: []
    };
  }

  // Mongoose invalid ObjectId / type cast failure
  if (err.name === 'CastError') {
    return {
      statusCode: 400,
      message: `Invalid ${err.path}: ${err.value}`,
      errors: [`Invalid value for field '${err.path}'`]
    };
  }

  // Mongoose schema validation failure
  if (err.name === 'ValidationError') {
    const fieldErrors = Object.values(err.errors || {}).map((e) => e.message);
    return {
      statusCode: 400,
      message: 'Validation failed',
      errors: fieldErrors
    };
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || err.keyPattern || {});
    const fieldLabel = fields.length > 0 ? fields.join(', ') : 'resource';
    return {
      statusCode: 409,
      message: `Duplicate value for ${fieldLabel}`,
      errors: fields.map((f) => `${f} already exists`)
    };
  }

  // Custom operational errors (AppError / CompatibilityInputError)
  if (err.isOperational && Number.isInteger(err.statusCode)) {
    return {
      statusCode: err.statusCode,
      message: err.message || 'Request failed',
      errors: toStringArray(err.errors)
    };
  }

  // Fallback for unexpected / non-operational exceptions (never leak stack or internals)
  return {
    statusCode: 500,
    message: 'Internal server error',
    errors: []
  };
};

// eslint-disable-next-line no-unused-vars
export const centralErrorHandler = (err, req, res, next) => {
  const { statusCode, message, errors } = normalizeError(err);

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};
