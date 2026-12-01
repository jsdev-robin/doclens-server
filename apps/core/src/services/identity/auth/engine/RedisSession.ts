import { REFRESH_TTL } from '@server/protect';
import { IUser } from '@server/types';
import { RedisClient } from '../../../../configs/redis';
import { TokenService } from './TokenService';

export class RedisSession extends TokenService {
  protected static storeRedisSession = async (payload: {
    user: IUser;
    accessHmac: string;
    refreshHmac: string;
  }): Promise<void> => {
    const { user, accessHmac, refreshHmac } = payload;
    const { id } = user;
    const accessKey = `${id}:access`;
    const refreshKey = `${id}:refresh`;
    const userKey = `${id}:user`;

    const p = RedisClient.multi();
    p.SADD(accessKey, accessHmac);
    p.SADD(refreshKey, refreshHmac);
    p.json.SET(userKey, '$', Object(user));
    p.EXPIRE(accessKey, REFRESH_TTL * 24 * 60 * 60);
    p.EXPIRE(refreshKey, REFRESH_TTL * 24 * 60 * 60);
    p.EXPIRE(userKey, REFRESH_TTL * 24 * 60 * 60);
    await p.exec();
  };

  protected static rotateRedisSession = async (payload: {
    id: string;
    oldAccessHmac: string;
    oldRefreshHmac: string;
    accessHmac: string;
    refreshHmac: string;
    user: IUser;
  }): Promise<void> => {
    const { id, oldAccessHmac, oldRefreshHmac, accessHmac, refreshHmac, user } =
      payload;
    const accessKey = `${id}:access`;
    const refreshKey = `${id}:refresh`;
    const userKey = `${id}:user`;

    const p = RedisClient.multi();
    p.SREM(accessKey, oldAccessHmac);
    p.SADD(accessKey, accessHmac);
    p.SREM(refreshKey, oldRefreshHmac);
    p.SADD(refreshKey, refreshHmac);
    p.json.SET(userKey, '$', Object(user));
    p.EXPIRE(accessKey, REFRESH_TTL * 24 * 60 * 60);
    p.EXPIRE(refreshKey, REFRESH_TTL * 24 * 60 * 60);
    p.EXPIRE(userKey, REFRESH_TTL * 24 * 60 * 60);
    await p.exec();
  };

  protected static removeRedisSession = async (payload: {
    id: string;
    accessHmac: string;
    refreshHmac?: string;
  }): Promise<void> => {
    const { id, accessHmac, refreshHmac } = payload;

    const p = RedisClient.multi();
    p.SREM(`${id}:access`, accessHmac);
    if (refreshHmac) {
      p.SREM(`${id}:refresh`, refreshHmac);
    }
    await p.exec();
  };

  protected static removeOtherRedisSessions = async (payload: {
    id: string;
    accessHmac: string;
    refreshHmac?: string;
  }): Promise<void> => {
    const { id, accessHmac, refreshHmac } = payload;
    const accessKey = `${id}:access`;
    const refreshKey = `${id}:refresh`;

    const p = RedisClient.multi();
    p.DEL(accessKey);
    p.SADD(accessKey, accessHmac);
    p.EXPIRE(accessKey, REFRESH_TTL * 24 * 60 * 60);
    p.DEL(refreshKey);
    if (refreshHmac) {
      p.SADD(refreshKey, refreshHmac);
      p.EXPIRE(refreshKey, REFRESH_TTL * 24 * 60 * 60);
    }
    await p.exec();
  };

  protected static refreshRedisCache = async (user: IUser): Promise<void> => {
    const userKey = `${user.id}:user`;

    const p = RedisClient.multi();
    p.json.SET(userKey, '$', Object(user));
    p.EXPIRE(userKey, REFRESH_TTL * 24 * 60 * 60);
    await p.exec();
  };
}
