export const normalizeError = (err) => {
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

  // Custom operational errors (AppError)
  if (err.isOperational && err.statusCode) {
    return {
      statusCode: err.statusCode,
      message: err.message || 'Request failed',
      errors: Array.isArray(err.errors) ? err.errors : []
    };
  }

  // Fallback for unexpected / non-operational errors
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
