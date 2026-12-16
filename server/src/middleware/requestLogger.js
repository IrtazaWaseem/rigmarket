export const requestLogger = (req, res, next) => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    const userId = req.user?.id || 'anonymous';

    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ` +
        `status=${res.statusCode} user=${userId} duration=${durationMs.toFixed(2)}ms`
    );
  });

  next();
};
