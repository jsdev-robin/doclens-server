import { Schema } from 'mongoose';

export const AvatarSchema = new Schema(
  {
    public_id: { type: String },
    url: { type: String },
  },
  { _id: false },
);
