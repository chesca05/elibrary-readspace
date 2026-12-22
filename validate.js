import { AppError } from '../utils/errors.js';

// Checks req.body against a zod schema. On failure returns field-level messages
// that both the web and Android apps can show next to the right input.
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const details = {};
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? 'form');
      if (details[field]) continue;
      details[field] = issue.code === 'invalid_type' ? 'This field is required.' : issue.message;
    }
    return next(new AppError(400, 'VALIDATION_ERROR', 'Please correct the errors and try again.', details));
  }
  req.body = result.data; // cleaned values (trimmed, lowercased email)
  next();
};
