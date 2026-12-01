import { OTP_TTL } from '@server/protect';
import { IUser, Role, UserDocument } from '@server/types';
import { compare, hash } from 'bcryptjs';
import { model, Model, Schema } from 'mongoose';
import { AuthSchema } from './schema/AuthSchema';
import { ProfileSchema } from './schema/ProfileSchema';

const UserSchema = new Schema<IUser>(
  {
    profile: { type: ProfileSchema, required: true },
    auth: { type: AuthSchema },
    role: {
      type: [{ type: String, enum: Object.values(Role) }],
      default: [Role.GUEST],
    },
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    expireAt: {
      type: Date,
      default: null,
    },
    otp: {
      code: { type: String },
      expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + OTP_TTL * 60 * 1000),
      },
      attempts: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    id: true,
    toObject: {
      virtuals: true,
      transform: (_, ret: Partial<IUser>) => {
        delete ret.auth?.password;
        delete ret.otp;
        return ret;
      },
    },
    toJSON: {
      virtuals: true,
      transform: (_, ret: Partial<IUser>) => {
        delete ret.auth?.password;
        delete ret.otp;
        return ret;
      },
    },
  },
);

UserSchema.index({ 'profile.email': 1 }, { unique: true });
UserSchema.index({ 'profile.email': 1, role: 1 });
UserSchema.index(
  { 'profile.phone': 1 },
  {
    unique: true,
    partialFilterExpression: { 'profile.phone': { $type: 'string' } },
  },
);
UserSchema.index({ role: 1, isActive: 1 });
UserSchema.index({ createdAt: -1 });
UserSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

UserSchema.pre('save', async function () {
  if (!this.isModified('auth.password') || !this.auth?.password) {
    return;
  }
  this.auth.password = await hash(this.auth.password, 12);
});

UserSchema.methods.comparePassword = async function (
  this: UserDocument,
  password: string,
): Promise<boolean> {
  if (!this.auth?.password) {
    return false;
  }
  return compare(password, this.auth.password);
};

export const UserModel: Model<IUser> = model<IUser>('User', UserSchema);
