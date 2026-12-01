import { COOKIES } from '@server/protect';
import { Role } from '@server/types';
import { parseCookie } from 'cookie';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { type ExtendedError, type Socket } from 'socket.io';
import { env } from '../../configs/env';

export function wsAuth(socket: Socket, next: (err?: ExtendedError) => void) {
  const parsed = parseCookie(socket.handshake.headers.cookie ?? '');
  const token = cookieParser.signedCookie(
    String(parsed[COOKIES.ACCESS]),
    env.CRYPTO_SECRET,
  );

  if (!token) {
    return next(new Error('unauthorized'));
  }

  try {
    const decoded = jwt.verify(token, String(env.ACCESS_TOKEN)) as {
      id: string;
      role: Role[];
    };
    socket.data.userId = decoded.id;
    socket.data.role = decoded.role;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
}
