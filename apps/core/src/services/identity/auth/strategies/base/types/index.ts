import { type Request } from 'express';
import { z } from 'zod';
import { AuthBaseSchema } from '../../../../../../validations/identity/auth/AuthBaseSchema';

export type SignupRequest = Request<
  unknown,
  unknown,
  z.infer<typeof AuthBaseSchema.signup.body>
>;

export type VerifyRequest = Request<
  unknown,
  unknown,
  z.infer<typeof AuthBaseSchema.verify.body>
>;

export type SigninRequest = Request<
  unknown,
  unknown,
  z.infer<typeof AuthBaseSchema.signin.body>
>;
