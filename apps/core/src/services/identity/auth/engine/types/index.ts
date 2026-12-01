import { Role } from '@server/types';

export type OtpResult = {
  token: string;
  otp: string;
};

export interface Signature {
  ip: string;
  id: string;
  role: Role[];
  remember: boolean;
  token: string;
  timezone?: string;
  deviceId: string;
}
