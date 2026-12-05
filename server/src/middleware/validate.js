import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const key = source === 'params' ? 'validatedParams' : source === 'query' ? 'validatedQuery' : 'validated';
      req[key] = schema.parse(req[source]);
      next();
    } catch (error) {
      if (!(error instanceof ZodError)) return next(error);
      const details = error.issues.map(({ path, message }) => ({
        field: path.join('.'),
        message,
      }));
      next(new ApiError(400, 'Validation failed', details));
    }
  };
}
