import { Schema } from 'mongoose';
import { PasskeySchema } from './PasskeySchema';
import { TwoFaSchema } from './TwoFaSchema';

export const AuthSchema = new Schema(
  {
    password: { type: String, select: false },
    passkey: { type: PasskeySchema },
    twoFa: { type: TwoFaSchema },
  },
  { _id: false },
);
