import { HydratedDocument, Types } from 'mongoose';

export enum Role {
  GUEST = 'guest',
  ADMIN = 'admin',
  MANAGER = 'manager',
  CHEF = 'chef',
  STOREKEEPER = 'storekeeper',
  ACCOUNTANT = 'accountant',
}

export interface IEncrypted {
  salt: string;
  iv: string;
  data: string;
}

export interface IAvatar {
  public_id?: string;
  url?: string;
}

export interface IProfile {
  familyName: string;
  givenName: string;
  displayName?: string;
  email: string;
  phone?: string;
  avatar?: IAvatar;
}

export interface IPasskey {
  isEnabled: boolean;
  enabledAt?: Date;
  count: number;
}

export interface ITwoFa {
  isEnabled: boolean;
  enabledAt?: Date;
  secret?: IEncrypted;
  backupCodes?: IEncrypted[];
}

export interface IAuth {
  password?: string;
  passkey?: IPasskey;
  twoFa?: ITwoFa;
}

export interface IOtp {
  code?: string;
  expiresAt?: Date;
  attempts: number;
}

export interface IUser {
  _id: Types.ObjectId;
  id: string;
  profile: IProfile;
  auth?: IAuth;
  otp?: IOtp;
  role: Role[];
  branch?: Types.ObjectId;
  isActive: boolean;
  isVerified: boolean;
  expireAt?: Date;
  createdAt: Date;
  updatedAt: Date;

  comparePassword: (password: string) => Promise<boolean>;
}

export type UserDocument = HydratedDocument<IUser>;
