import { Schema } from 'mongoose';

export const EncryptedSchema = new Schema(
  {
    salt: { type: String, required: true },
    iv: { type: String, required: true },
    data: { type: String, required: true },
  },
  { _id: false },
);
