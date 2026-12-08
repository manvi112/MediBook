import { ZodError } from 'zod';

// Turns a Zod schema into Express middleware.
// `source` is the part of the request to check: 'body', 'query' or 'params'.
// On success the parsed (and type-coerced) data replaces req.body, so every
// controller can trust what it receives and no longer checks fields by hand.
const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});

  if (!result.success) {
    const errors = result.error.issues.map(issue => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));

    return res.status(400).json({
      success: false,
      message: errors[0].message,
      errors,
    });
  }

  if (source === 'body') {
    req.body = result.data;
  }

  next();
};

export default validate;
