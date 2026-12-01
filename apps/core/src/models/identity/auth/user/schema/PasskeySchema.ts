import { Schema } from 'mongoose';

export const PasskeySchema = new Schema(
  {
    isEnabled: { type: Boolean, default: false },
    enabledAt: { type: Date },
    count: { type: Number, default: 0 },
  },
  { _id: false },
);
