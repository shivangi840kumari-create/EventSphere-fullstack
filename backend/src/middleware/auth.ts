import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env';
import { IUser, Role, User } from '../models/User';
import { forbidden, unauthorized } from '../utils/errors';
import { HydratedDocument } from 'mongoose';

declare module 'express-serve-static-core' {
  interface Request {
    user?: HydratedDocument<IUser>;
  }
}

export function signToken(user: { _id: unknown; role: Role }): string {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: String(user._id),
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (!/^Bearer$/i.test(scheme || '') || !token) throw unauthorized('Authentication required: missing Bearer token');
  let sub: string;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    if (!payload.sub) throw new Error('no subject');
    sub = payload.sub;
  } catch {
    throw unauthorized('Invalid or expired token');
  }
  // Re-load the user so role changes / deleted accounts take effect immediately.
  const user = await User.findById(sub);
  if (!user) throw unauthorized('Invalid token: user no longer exists');
  req.user = user;
  next();
}

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw unauthorized();
    if (!roles.includes(req.user.role)) throw forbidden('Admin access required');
    next();
  };
