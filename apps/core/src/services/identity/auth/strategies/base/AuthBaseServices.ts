import { SendEmail } from '@server/emails';
import { COOKIES, OTP_TTL } from '@server/protect';
import { Role } from '@server/types';
import {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from 'express';
import createError from 'http-errors';
import { ReasonPhrases, StatusCodes } from 'http-status-codes';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { Crypto } from 'node-encryptor';
import { env } from '../../../../../configs/env';
import { UserModel } from '../../../../../models/identity/auth/user/UserModel';
import { AuthEngine } from '../../engine/AuthEngine';
import { Signature } from '../../engine/types';
import { SigninRequest, type SignupRequest, type VerifyRequest } from './types';

export class AuthBaseServices extends AuthEngine {
  static signup: RequestHandler = async (
    req: SignupRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const { familyName, givenName, email, password } = req.body;

    const existing = await UserModel.findOne({ 'profile.email': email })
      .select('isVerified')
      .lean();

    if (existing?.isVerified) {
      return next(
        createError(
          StatusCodes.BAD_REQUEST,
          'This email is already registered. Use a different email address.',
        ),
      );
    }

    const { token, otp } = await this.createOtp(email);

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      if (existing) {
        await UserModel.deleteOne(
          { _id: existing._id, isVerified: false },
          { session },
        );
      }

      await UserModel.create(
        [
          {
            profile: { familyName, givenName, email },
            auth: { password },
            role: [Role.ADMIN],
            isActive: false,
            isVerified: false,
            otp: { code: Crypto.hmac(otp, env.CRYPTO_SECRET) },
            expireAt: new Date(Date.now() + OTP_TTL * 60 * 1000),
          },
        ],
        { session },
      );

      await new SendEmail({
        user: { name: familyName, email },
        otp,
      }).verifyEmail();

      await session.commitTransaction();
    } catch (error) {
      await session.abortTransaction();
      return next(error);
    } finally {
      await session.endSession();
    }

    res.cookie(...this.cookie('OTP', token, true));

    res.status(StatusCodes.OK).json({
      status: ReasonPhrases.OK,
      message: 'Verification code sent successfully to your email address.',
      payload: { token },
    });
  };

  static verify: RequestHandler = async (
    req: VerifyRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const { email } = jwt.verify(
      req.signedCookies[COOKIES.OTP],
      env.CRYPTO_SECRET,
    ) as { email: string };

    const user = await UserModel.findOneAndUpdate(
      { 'profile.email': email, isVerified: false },
      { $inc: { 'otp.attempts': 1 } },
      { returnDocument: 'before' },
    );

    if (!user) {
      return next(
        createError(
          StatusCodes.BAD_REQUEST,
          'Account not found. Please sign up again.',
        ),
      );
    }

    if ((user.otp?.attempts ?? 0) >= 5) {
      return next(
        createError(
          StatusCodes.TOO_MANY_REQUESTS,
          'Too many incorrect attempts. Please try again after 10 minutes.',
        ),
      );
    }

    const otp = Crypto.hmac(req.body.otp, env.CRYPTO_SECRET);
    if (!Crypto.safeCompare(String(otp), String(user.otp?.code))) {
      return next(
        createError(
          StatusCodes.BAD_REQUEST,
          'Incorrect OTP. Please try again.',
        ),
      );
    }

    await UserModel.updateOne(
      { _id: user._id },
      {
        $set: { isVerified: true, isActive: true },
        $unset: { otp: '', expireAt: '' },
      },
    );

    this.clearCookie(res, 'OTP');

    res.status(StatusCodes.CREATED).json({
      status: ReasonPhrases.CREATED,
      message: 'Your account has been successfully verified.',
    });
  };

  static signin: RequestHandler = async (
    req: SigninRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const { email, password, remember } = req.body;

    const user = await UserModel.findOne({
      'profile.email': email,
      role: { $in: [Role.ADMIN] },
    })
      .select('+auth.password')
      .exec();

    const isValid = await user?.comparePassword(password);

    if (!user || !isValid) {
      return next(
        createError(
          StatusCodes.NOT_FOUND,
          'Incorrect email or password. Please check your credentials and try again.',
        ),
      );
    }

    req.self = user;
    req.remember = remember;

    next();
  };

  static createSession: RequestHandler = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const { self, remember } = req;
    const { id, role, profile } = self;
    const ip = String(req.ip);
    const timezone = String(req.headers['x-timezone']);
    const deviceId = String(req.headers['x-device-id']);
    // const browser = String(req.useragent?.browser);
    // const os = String(req.useragent?.os);

    const [accessToken, refreshToken] = this.rotateToken({
      id: id,
      ip: req.ip,
      role: role,
      remember: remember,
      timezone: timezone,
      deviceId: deviceId,
    });

    await this.storeSession({
      user: self,
      ip: ip,
      useragent: req.useragent,
      accessToken,
      refreshToken,
    });

    res.cookie(...this.cookie('ACCESS', accessToken, remember));
    res.cookie(...this.cookie('REFRESH', refreshToken, remember));

    res.status(StatusCodes.OK).json({
      status: ReasonPhrases.OK,
      message: `Welcome back ${profile?.displayName}.`,
      payload: {
        accessToken,
        refreshToken,
        role,
      },
    });
  };

  static refreshToken: RequestHandler = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const cookie = req.cookies[COOKIES.REFRESH];
    const { remember, id, token, timezone, deviceId } = jwt.verify(
      cookie,
      env.REFRESH_TOKEN,
    ) as Signature;
    const hashedRefresh = Crypto.hmac(cookie, env.CRYPTO_SECRET);
    const user = await UserModel.findById(id).orFail();

    const [accessToken, refreshToken] = this.rotateToken({
      id: id,
      ip: req.ip,
      timezone: timezone,
      role: user?.role,
      remember: remember,
      deviceId: deviceId,
    });

    await this.rotateSession({
      id,
      oldToken: token,
      newToken: accessToken,
      oldRefreshToken: hashedRefresh,
      newRefreshToken: refreshToken,
      user: user,
    });

    res.cookie(...this.cookie('ACCESS', accessToken, remember));
    res.cookie(...this.cookie('REFRESH', refreshToken, remember));

    res.status(StatusCodes.OK).json({
      status: ReasonPhrases.OK,
      message: 'Token refreshed successfully.',
      payload: {
        accessToken,
        refreshToken,
      },
    });
  };

  static signout: RequestHandler = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const { accessToken, self, deviceId } = req;

    await this.removeASession({
      id: self.id,
      token: Crypto.hmac(accessToken, env.CRYPTO_SECRET),
      deviceId: deviceId,
    });

    this.clearCookies(res);

    res.status(StatusCodes.OK).json({
      status: ReasonPhrases.OK,
      message: 'You have been successfully signed out.',
    });
  };

  static findProfile: RequestHandler = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const user = req.self;

    res.status(StatusCodes.OK).json({
      status: ReasonPhrases.OK,
      message: 'Profile retrieved successfully',
      payload: { user },
    });
  };
}
