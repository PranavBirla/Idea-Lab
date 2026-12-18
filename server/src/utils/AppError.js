export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const notFoundError = (message = 'Resource not found') =>
  new AppError(message, 404, 'NOT_FOUND');

export const unauthorizedError = (message = 'Authentication required') =>
  new AppError(message, 401, 'UNAUTHORIZED');

export const forbiddenError = (message = 'You do not have permission to perform this action') =>
  new AppError(message, 403, 'FORBIDDEN');

export const conflictError = (message = 'Resource conflict', details = null) =>
  new AppError(message, 409, 'CONFLICT', details);

