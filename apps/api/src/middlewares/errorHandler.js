import { sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

export function errorHandler(err, req, res, _next) {
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(res, `Duplicate value for ${field}`, 409);
  }
  if (err?.name === 'CastError') {
    return sendError(res, 'Invalid resource identifier', 400);
  }
  if (err?.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || err.message || 'Validation error';
    return sendError(res, firstMsg, 400);
  }
  if (err?.name === 'MulterError') {
    return sendError(res, err.message || 'File upload error', 400);
  }
  const status = err.statusCode || err.status || 500;
  const message = status >= 500 ? 'Internal Server Error' : err.message;
  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(err);
  }
  return sendError(res, message, status);
}
