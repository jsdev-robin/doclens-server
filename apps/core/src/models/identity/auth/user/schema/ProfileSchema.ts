import { Schema } from 'mongoose';
import { AvatarSchema } from './AvatarSchema';

export const ProfileSchema = new Schema(
  {
    familyName: { type: String, required: true, trim: true },
    givenName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    avatar: { type: AvatarSchema },
  },
  { _id: false, toObject: { virtuals: true }, toJSON: { virtuals: true } },
);

ProfileSchema.virtual('displayName').get(function () {
  return `${this.familyName ?? ''} ${this.givenName ?? ''}`.trim();
});
