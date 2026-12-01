import { OTP_TTL, REFRESH_TTL } from '@server/protect';
import { IUser } from '@server/types';
import { randomInt } from 'crypto';
import { AgentDetails } from 'express-useragent';
import jwt from 'jsonwebtoken';
import { Crypto } from 'node-encryptor';
import { env } from '../../../../configs/env';
import { ipinfo } from '../../../../configs/ipinfo';
import { SessionModel } from '../../../../models/identity/auth/user/SessionModel';
import { DeviceModel } from '../../../../models/notifications/devices/DeviceModel';
import { RedisSession } from './RedisSession';
import { OtpResult } from './types';

export class AuthEngine extends RedisSession {
  protected static createOtp = async (email: string): Promise<OtpResult> => {
    const otp = randomInt(100000, 1000000).toString().padStart(6, '0');
    const token = jwt.sign({ email }, env.CRYPTO_SECRET, {
      expiresIn: OTP_TTL * 60,
    });

    return { token, otp };
  };

  protected static storeSession = async (payload: {
    useragent?: AgentDetails;
    user: IUser;
    ip: string;
    accessToken: string;
    refreshToken: string;
  }): Promise<void> => {
    const { user, accessToken, refreshToken, ip, useragent } = payload;
    const { id } = user;
    const lookupIp = await ipinfo.lookupIp(ip);
    const accessHmac = Crypto.hmac(accessToken, env.CRYPTO_SECRET);
    const refreshHmac = Crypto.hmac(refreshToken, env.CRYPTO_SECRET);
    const session = await SessionModel.startSession();

    try {
      session.startTransaction();

      await SessionModel.create(
        [
          {
            user: id,
            accessToken: accessHmac,
            refreshToken: refreshHmac,
            ipinfo: lookupIp,
            useragent: useragent,
          },
        ],
        { session },
      );

      await this.storeRedisSession({ user, accessHmac, refreshHmac });

      await session.commitTransaction();
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      await session.endSession();
    }
  };

  protected static rotateSession = async (payload: {
    id: string;
    oldToken: string;
    newToken: string;
    oldRefreshToken: string;
    newRefreshToken: string;
    user: IUser;
  }): Promise<void> => {
    const { id, oldToken, newToken, oldRefreshToken, newRefreshToken, user } =
      payload;
    const accessHmac = Crypto.hmac(newToken, env.CRYPTO_SECRET);
    const refreshHmac = Crypto.hmac(newRefreshToken, env.CRYPTO_SECRET);
    const session = await SessionModel.startSession();

    try {
      session.startTransaction();

      await SessionModel.findOneAndUpdate(
        {
          user: id,
          accessToken: oldToken,
          refreshToken: oldRefreshToken,
        },
        {
          $set: {
            accessToken: accessHmac,
            refreshToken: refreshHmac,
            expiresAt: new Date(Date.now() + REFRESH_TTL * 24 * 60 * 60 * 1000),
          },
        },
        { session },
      );

      await this.rotateRedisSession({
        id,
        oldAccessHmac: oldToken,
        oldRefreshHmac: oldRefreshToken,
        accessHmac,
        refreshHmac,
        user: user,
      });

      await session.commitTransaction();
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      await session.endSession();
    }
  };

  protected static removeASession = async (payload: {
    id: string;
    token: string;
    deviceId: string;
  }): Promise<void> => {
    const { id, token, deviceId } = payload;
    const session = await SessionModel.startSession();

    try {
      session.startTransaction();

      const doc = await SessionModel.findOneAndUpdate(
        { user: id, accessToken: token },
        { $set: { status: false } },
        { session, returnDocument: 'after' },
      );

      await DeviceModel.deleteMany({ userId: id, deviceId }, { session });

      await this.removeRedisSession({
        id,
        accessHmac: token,
        refreshHmac: doc?.refreshToken,
      });

      await session.commitTransaction();
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      await session.endSession();
    }
  };

  protected static removeOtherSessions = async (payload: {
    id: string;
    accessToken: string;
  }): Promise<void> => {
    const { id, accessToken } = payload;
    const accessHmac = Crypto.hmac(accessToken, env.CRYPTO_SECRET);
    const session = await SessionModel.startSession();

    try {
      session.startTransaction();

      const current = await SessionModel.findOne(
        { user: id, accessToken: accessHmac },
        null,
        { session },
      );

      await SessionModel.deleteMany(
        { user: id, accessToken: { $ne: accessHmac } },
        { session },
      );

      await this.removeOtherRedisSessions({
        id,
        accessHmac,
        refreshHmac: current?.refreshToken,
      });

      await session.commitTransaction();
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      await session.endSession();
    }
  };
}
