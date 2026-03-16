import { Router } from 'express'
import validate from '../../middleware/validation.js'
import * as authValidation from './auth.validation.js'
import * as authService from './auth.services.js'
import { asyncHandler } from '../../utils/errorHandling.js'
import validateRefreshToken from '../../middleware/validateRefreshToken.js'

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

export default router
