export const ACCESS_TTL = 30; // minutes
export const REFRESH_TTL = 3; // days
export const OTP_TTL = 10; // minutes

export const ACCESS_COOKIE_EXP = {
  expires: new Date(Date.now() + ACCESS_TTL * 60 * 1000),
  maxAge: ACCESS_TTL * 60 * 1000,
};

export const REFRESH_COOKIE_EXP = {
  expires: new Date(Date.now() + REFRESH_TTL * 24 * 60 * 60 * 1000),
  maxAge: REFRESH_TTL * 24 * 60 * 60 * 1000,
};

export const OTP_COOKIE_EXP = {
  expires: new Date(Date.now() + OTP_TTL * 60 * 1000),
  maxAge: OTP_TTL * 60 * 1000,
};

export const ENABLE_SIGNATURE = {
  signed: true,
};

export const ENABLE_DEVTUNNELS = false;

export const COOKIES = {
  ACCESS: 'xsa1fe7',
  REFRESH: 'xsa2be3',
  OTP: 'xsa3cd9',
};

export type CookieType = keyof typeof COOKIES;
export const COOKIE_EXPIRY = {
  ACCESS: ACCESS_COOKIE_EXP,
  REFRESH: REFRESH_COOKIE_EXP,
  OTP: OTP_COOKIE_EXP,
} as const;
export const SIGNED_COOKIES: CookieType[] = ['ACCESS', 'OTP'];
