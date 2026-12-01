import { ACCESS_TTL, CookieService, REFRESH_TTL } from '@server/protect';
import { Role } from '@server/types';
import jwt from 'jsonwebtoken';
import { Crypto } from 'node-encryptor';
import { env } from '../../../../configs/env';

export class TokenService extends CookieService {
  protected static rotateToken = (payload: {
    id: string;
    ip?: string;
    timezone?: string;
    deviceId: string;
    role: Role[];
    remember?: boolean;
  }): [string, string] => {
    const { id, role, remember, ip, timezone, deviceId } = payload;

    const accessToken = jwt.sign(
      { id, role, ip, timezone, deviceId },
      env.ACCESS_TOKEN,
      {
        expiresIn: ACCESS_TTL * 60,
        algorithm: 'HS256',
      },
    );

    const refreshToken = jwt.sign(
      {
        id,
        role,
        remember,
        timezone,
        deviceId: Crypto.hmac(deviceId, env.CRYPTO_SECRET),
        token: Crypto.hmac(accessToken, env.CRYPTO_SECRET),
        ip,
      },
      env.REFRESH_TOKEN,
      {
        expiresIn: REFRESH_TTL * 24 * 60 * 60,
        algorithm: 'HS256',
      },
    );

    return [accessToken, refreshToken];
  };
}
