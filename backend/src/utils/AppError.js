export class AppError extends Error {
  constructor(statusCode, message, extra = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    Object.assign(this, extra);
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export const badRequest = (msg = 'Bad Request', extra) => new AppError(400, msg, extra);
export const unauthorized = (msg = 'Authentication required', extra) => new AppError(401, msg, extra);
export const forbidden = (msg = 'Access denied', extra) => new AppError(403, msg, extra);
export const notFound = (msg = 'Not Found', extra) => new AppError(404, msg, extra);
export const conflict = (msg = 'Conflict', extra) => new AppError(409, msg, extra);
export const internalError = (msg = 'Internal server error', extra) => new AppError(500, msg, extra);
