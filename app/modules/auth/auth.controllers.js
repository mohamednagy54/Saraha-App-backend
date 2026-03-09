import { Router } from 'express'
import validate from '../../middleware/validation.js'
import * as authValidation from './auth.validation.js'
import * as authService from './auth.services.js'

const router = Router()

router.post(
  '/signup',
  validate(authValidation.signupSchema),
  authService.signup,
)

router.post('/login', validate(authValidation.loginSchema), authService.login)

router.post(
  '/refresh',
  validate(authValidation.refreshSchema),
  authService.refreshToken,
)

export default router
