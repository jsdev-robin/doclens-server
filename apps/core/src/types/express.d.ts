import { Role, type IUser } from '@server/types';

declare global {
  namespace Express {
    interface Request {
      self: IUser;
      userId: string;
      displayName: string;
      role: Role[];
      actor: {
        id: string;
        name: string;
        role: Role[];
        at: Date;
      };
      remember?: boolean;
      accessToken: string;
      timezone: string;
      deviceId: string;
    }
  }
}

export {};
