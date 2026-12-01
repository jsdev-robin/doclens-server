import { Schema } from 'mongoose';
import { EncryptedSchema } from './EncryptedSchema';

export const TwoFaSchema = new Schema(
  {
    isEnabled: { type: Boolean, default: false },
    enabledAt: { type: Date },
    secret: { type: EncryptedSchema, select: false },
    backupCodes: { type: [EncryptedSchema], select: false },
  },
  { _id: false },
);
