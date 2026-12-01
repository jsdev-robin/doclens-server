import { Role, type IUser } from '@server/types';

declare global {
  namespace Express {
    interface Request {
      self: IUser;
      userId: string;
      displayName?: string;
      role?: Role[];
      branch?: Types.ObjectId;
      remember?: boolean;
      accessToken: string;
      timezone: string;
      deviceId: string;
    }
  }
}

export {};
