import type { Request, Response, NextFunction } from 'express';
import type { ZodTypeAny } from 'zod';

type ValidationTarget = 'body' | 'query' | 'params';

export function validate(schema: ZodTypeAny, target: ValidationTarget = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[target]);

      // Express 5 defines `req.query` as a getter-only property on the prototype,
      // so a plain assignment throws "Cannot set property query". Using
      // Object.defineProperty creates an own data property on the instance that
      // shadows the prototype getter. Works for body, query, and params.
      Object.defineProperty(req, target, {
        value: parsed,
        writable: true,
        configurable: true,
        enumerable: true,
      });

      next();
    } catch (err) {
      next(err);
    }
  };
}