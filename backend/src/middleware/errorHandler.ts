import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../utils/errors';

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ success: false, message: err.message, ...(err.details ? { details: err.details } : {}) });
  }
  // MongoDB duplicate key (unique index) -> 409
  if (err && (err.code === 11000 || err.code === 11001)) {
    const key = Object.keys(err.keyPattern || err.keyValue || {})[0];
    const message =
      key === 'eventCode' ? 'Event code already exists' : key === 'email' ? 'Email is already registered' : 'Duplicate value';
    return res.status(409).json({ success: false, message });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: details[0] || 'Validation failed', details });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ success: false, message: `Invalid value for ${err.path}` });
  }
  // body-parser: malformed JSON / payload too large
  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    return res.status(400).json({ success: false, message: 'Malformed JSON request body' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Request body too large' });
  }
  console.error('Unexpected error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
}
