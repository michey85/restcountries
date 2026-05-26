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
  const raw = req.query.fields;
  if (!raw) { next(); return; }
  const fields = (
    Array.isArray(raw)
      ? (raw as unknown[]).filter((f): f is string => typeof f === 'string').flatMap(f => f.split(','))
      : typeof raw === 'string'
        ? raw.split(',')
        : []
  )
    .map((f: string) => f.trim())
    .filter(Boolean);

  const originalJson = res.json.bind(res);

  res.json = function (data: unknown): Response {
    if (res.statusCode >= 400) {
      return originalJson(data);
    }
    if (Array.isArray(data)) {
      return originalJson(
        data.map(item => pick(item as Record<string, unknown>, fields))
      );
    }
    return originalJson(pick(data as Record<string, unknown>, fields));
  };

  next();
}
