import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  const isJsonError = err.type === 'entity.parse.failed';
  const isTooLarge = err.type === 'entity.too.large';
  const status = err.status ?? (isJsonError || isTooLarge ? 400 : 500);
  let message = 'Internal server error';

  if (err instanceof ApiError) message = err.message;
  else if (isJsonError) message = 'Invalid JSON request body';
  else if (isTooLarge) message = 'Request body is too large';

  if (status >= 500) {
    console.error('Unhandled request error', {
      method: req.method,
      path: req.originalUrl,
      code: err.code,
      name: err.name,
    });
  }

  if (res.headersSent) return next(err);

  const body = { error: { message } };
  if (err.details) body.error.details = err.details;
  if (status >= 500 && process.env.NODE_ENV === 'development') body.error.code = err.code;
  res.status(status).json(body);
}
