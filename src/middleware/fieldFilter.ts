import { Request, Response, NextFunction } from 'express';

function pick(
  obj: Record<string, unknown>,
  fields: string[]
): Record<string, unknown> {
  return fields.reduce((acc, key) => {
    if (key in obj) acc[key] = obj[key];
    return acc;
  }, {} as Record<string, unknown>);
}

export function fieldFilter(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.query.fields) {
    next();
    return;
  }

  const fields = (req.query.fields as string)
    .split(',')
    .map(f => f.trim())
    .filter(Boolean);

  const originalJson = res.json.bind(res);

  res.json = function (data: unknown): Response {
    if (Array.isArray(data)) {
      return originalJson(
        data.map(item => pick(item as Record<string, unknown>, fields))
      );
    }
    return originalJson(pick(data as Record<string, unknown>, fields));
  };

  next();
}
