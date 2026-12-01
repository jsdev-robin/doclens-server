import { Role } from '@server/types';
import express, { type Router } from 'express';
import { validationRequest } from 'express-zod-guard';
import { AuthProtect } from '../../controllers/AuthProtect';
import { AuthBaseServices } from '../../services/identity/auth/strategies/base/AuthBaseServices';
import { AuthBaseSchema } from '../../validations/identity/auth/AuthBaseSchema';

const router: Router = express.Router();

// ============================== Public Routes ==========================
router.post(
  '/signup',
  validationRequest(AuthBaseSchema.signup),
  AuthBaseServices.signup,
);

router.post(
  '/verify',
  validationRequest(AuthBaseSchema.verify),
  AuthBaseServices.verify,
);

router.post(
  '/signin',
  validationRequest(AuthBaseSchema.signin),
  AuthBaseServices.signin,
  AuthBaseServices.createSession,
);

router.post('/refresh-token', AuthBaseServices.refreshToken);

// ============================== userProtected Routes =======================
router.use(
  AuthProtect.validateToken,
  AuthProtect.requireAuth,
  AuthProtect.restrictTo([Role.ADMIN, Role.FINANCE, Role.MANAGER]),
);

router.route('/profile').get(AuthBaseServices.findProfile);
router.post('/signout', AuthBaseServices.signout);

export default router;
