import { InferSchemaType, Model, Schema, model } from 'mongoose';

const UseragentSchema = new Schema(
  {
    browser: String,
    os: String,
    platform: String,
    isMobile: Boolean,
    isDesktop: Boolean,
    isTablet: Boolean,
    isBot: Schema.Types.Mixed,
    source: String,
  },
  { _id: false },
);

const IpinfoSchema = new Schema(
  {
    ip: String,
    city: String,
    region: String,
    country: String,
    countryCode: String,
    loc: String,
    org: String,
    postal: String,
    timezone: String,
    privacy: {
      vpn: Boolean,
      proxy: Boolean,
      tor: Boolean,
      relay: Boolean,
      hosting: Boolean,
    },
  },
  { _id: false },
);

export const SessionSchema = new Schema(
  {
    accessToken: {
      type: String,
      required: true,
    },
    refreshToken: {
      type: String,
      required: true,
    },
    useragent: UseragentSchema,
    ipinfo: IpinfoSchema,
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
    user: {
      type: Schema.Types.ObjectId,
    },
  },
  {
    timestamps: true,
    writeConcern: { w: 'majority', j: true, wtimeout: 5000 },
  },
);

SessionSchema.index({ user: 1, accessToken: 1 }, { unique: true });
SessionSchema.index({ user: 1, refreshToken: 1 }, { unique: true });
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type TSession = InferSchemaType<typeof SessionSchema>;
export const SessionModel: Model<TSession> = model<TSession>(
  'Session',
  SessionSchema,
);
