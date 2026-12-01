import { IUser, Role } from '@server/types';
import {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import createError from 'http-errors';
import { StatusCodes } from 'http-status-codes';
import jwt from 'jsonwebtoken';
import { Crypto } from 'node-encryptor';
import { type RedisClientType } from 'redis';
import { COOKIES } from './engine/constants.js';
import { CookieService } from './engine/CookieService.js';

export class Protect extends CookieService {
  protected readonly redis: RedisClientType;
  constructor(options: { redis: RedisClientType }) {
    super();
    this.redis = options.redis;
  }

  public validateToken: RequestHandler = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const cookie = req.signedCookies[COOKIES.ACCESS];
    if (!cookie) {
      return next(
        createError(
          StatusCodes.UNAUTHORIZED,
          'Your session has expired. Please log in again.',
        ),
      );
    }

    const { id, branch, timezone, deviceId, role } = jwt.verify(
      cookie,
      String(process.env.ACCESS_TOKEN),
    ) as {
      id: string;
      branch: string;
      timezone: string;
      deviceId: string;
      role: Role[];
    };

    req.userId = id;
    req.branch = branch;
    req.timezone = timezone;
    req.accessToken = cookie;
    req.deviceId = deviceId;
    req.role = role;

    next();
  };

  public requireAuth: RequestHandler = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const { userId, accessToken } = req;

    const p = this.redis.multi();
    p.SISMEMBER(
      `${userId}:access`,
      Crypto.hmac(accessToken, String(process.env.CRYPTO_SECRET)),
    );
    p.json.GET(`${userId}:user`);
    const [token, user] = await p.exec();

    if (!token || !user) {
      CookieService.clearCookies(res);
      return next(
        createError(
          StatusCodes.UNAUTHORIZED,
          'Your session has expired. Please log in again.',
        ),
      );
    }

    req.self = user as unknown as IUser;
    req.displayName = `${req.self.profile.givenName} ${req.self.profile.familyName}`;

    next();
  };

  public restrictTo = (roles: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
      const hasRole = req?.role?.some((role) => roles.includes(role));
      if (!hasRole) {
        return next(
          createError(
            StatusCodes.FORBIDDEN,
            'You do not have permission to perform this action.',
          ),
        );
      }

      next();
    };
  };

  public requireBranch: RequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    if (!req.branch) {
      return next(
        createError(
          StatusCodes.FORBIDDEN,
          'No branch is selected for this session.',
        ),
      );
    }

    if (!/^[0-9a-fA-F]{24}$/.test(req.branch)) {
      return next(createError(StatusCodes.BAD_REQUEST, 'Invalid branch id.'));
    }

    next();
  };

  public validateTimezone: RequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    const timezone = req.headers['x-timezone'];

    try {
      new Intl.DateTimeFormat('en-US', { timeZone: String(timezone) });
      req.timezone = String(timezone);
    } catch {
      req.timezone = 'UTC';
    }

    next();
  };
}
