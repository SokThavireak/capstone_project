import type { RequestHandler } from 'express';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function rejectUntrustedMutationOrigins(
  allowedOrigins: readonly string[],
): RequestHandler {
  const trusted = new Set(allowedOrigins);
  return (req, res, next) => {
    const origin = req.headers.origin;
    if (!SAFE_METHODS.has(req.method) && origin !== undefined && !trusted.has(origin)) {
      res.status(403).json({ statusCode: 403, message: 'Request origin is not allowed' });
      return;
    }
    next();
  };
}
