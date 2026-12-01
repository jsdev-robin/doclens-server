import { type CookieOptions, type Request, type Response } from 'express';
import {
  COOKIE_EXPIRY,
  COOKIES,
  CookieType,
  ENABLE_DEVTUNNELS,
  SIGNED_COOKIES,
} from './constants';

export class CookieService {
  protected static extractToken(req: Request): string | undefined {
    const authHeader = req.headers['authorization'];
    return authHeader?.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : undefined;
  }

  private static options(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'none',
      secure: true,
      path: '/',
      domain: ENABLE_DEVTUNNELS ? 'devtunnels.ms' : process.env.DOMAIN,
    };
  }

  private static config(type: CookieType) {
    return {
      name: COOKIES[type],
      expires: COOKIE_EXPIRY[type],
      options: this.options(),
      signed: SIGNED_COOKIES.includes(type),
    };
  }

  protected static cookie = (
    type: CookieType,
    payload = '',
    remember = false,
  ): [string, string, CookieOptions] => {
    const base = this.config(type);

    const options = remember
      ? {
          ...base.options,
          ...base.expires,
          signed: base.signed,
        }
      : {
          ...base.options,
          signed: base.signed,
        };

    return [base.name, payload, options];
  };

  protected static clearCookie = (res: Response, type: CookieType) => {
    const { name, options } = this.config(type);
    res.clearCookie(name, options);
  };

  protected static clearCookies = (res: Response) => {
    (Object.keys(COOKIES) as CookieType[]).forEach((key) => {
      const { name, options } = this.config(key);
      res.clearCookie(name, options);
    });
  };
}
