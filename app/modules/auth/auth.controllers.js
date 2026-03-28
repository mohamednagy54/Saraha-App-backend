import { Router } from 'express'
import validate from '../../middleware/validation.js'
import * as authValidation from './auth.validation.js'
import * as authService from './auth.services.js'
import { asyncHandler } from '../../utils/errorHandling.js'
import validateRefreshToken from '../../middleware/validateRefreshToken.js'
import authentication from '../../middleware/authentication.js'

const router = Router()

router.post(
  '/signup',
  validate(authValidation.signupSchema),
  asyncHandler(authService.signup),
)

router.post(
  '/login',
  validate(authValidation.loginSchema),
  asyncHandler(authService.login),
)

router.post(
  '/refresh',
  validateRefreshToken,
  asyncHandler(authService.refreshToken),
)

router.post(
  '/verify-otp',
  validate(authValidation.verifyOtpSchema),
  asyncHandler(authService.verifyOTP),
)

router.post(
  '/resend-otp',
  validate(authValidation.resendOtpSchema),
  asyncHandler(authService.resendOTP),
)

router.post(
  '/forgot-password',
  validate(authValidation.forgotPasswordSchema),
  asyncHandler(authService.forgotPassword),
)

router.post(
  '/reset-password',
  validate(authValidation.resetPasswordSchema),
  asyncHandler(authService.resetPassword),
)

router.put(
  '/password',
  authentication,
  validate(authValidation.updatePasswordSchema),
  asyncHandler(authService.updatePassword),
)

// 2FA Routes
router.post(
  '/2fa/enable',
  authentication,
  asyncHandler(authService.enable2FA),
)

router.post(
  '/2fa/verify-enable',
  authentication,
  validate(authValidation.verify2faSchema),
  asyncHandler(authService.verifyEnable2FA),
)

router.post(
  '/2fa/disable',
  authentication,
  validate(authValidation.disable2faSchema),
  asyncHandler(authService.disable2FA),
)

router.post(
  '/2fa/login-verify',
  validate(authValidation.login2faSchema),
  asyncHandler(authService.loginVerify2FA),
)

export default router
