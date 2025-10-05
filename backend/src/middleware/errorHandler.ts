import { Request, Response, NextFunction } from 'express';

type PrismaLikeError = {
  code?: string;
  message?: string;
};

const isUniqueConstraintError = (error: unknown): error is PrismaLikeError => {
  return typeof error === 'object' && error !== null && 'code' in error;
};

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (isUniqueConstraintError(err) && err.code === 'P2002') {
    return res.status(409).json({ message: 'Reference code already exists.' });
  }

  const status = res.statusCode >= 400 ? res.statusCode : 500;
  if (err instanceof Error) {
    return res.status(status).json({ message: err.message });
  }

  return res.status(status).json({ message: 'Unexpected error' });
}
