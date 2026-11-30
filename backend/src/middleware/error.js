export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || (err.status >= 400 && err.status < 600 ? err.status : 500);
  const message = err.message || 'Internal Server Error';

  if (statusCode >= 500) {
    console.error(`[ERROR 500] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    statusCode,
    ...(err.details && { details: err.details }),
    ...(err.fields && { fields: err.fields }),
  });
}
