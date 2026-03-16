import authentication from '../../middleware/authentication.js'
import validate from '../../middleware/validation.js'
import upload from '../../middleware/multer.js'
import * as userValidation from './users.validation.js'
import * as userService from './users.services.js'
import { asyncHandler } from '../../utils/errorHandling.js'
import { Router } from 'express'

const router = Router()

// Get profile
router.get('/profile', authentication, asyncHandler(userService.getProfile))

// Update profile
router.put(
  '/profile',
  authentication,
  validate(userValidation.updateProfileSchema),
  asyncHandler(userService.updateProfile),
)

// Upload profile image
router.put(
  '/profile/image',
  authentication,
  upload.single('profileImage'),
  asyncHandler(userService.uploadProfileImage),
)

// Soft delete
router.delete('/profile', authentication, asyncHandler(userService.softDelete))

export default router
