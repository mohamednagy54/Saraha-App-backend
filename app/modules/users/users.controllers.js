import { Router } from 'express'
import authentication from '../../middleware/authentication.js'
import * as userService from './users.services.js'
import { asyncHandler } from '../../utils/errorHandling.js'

const router = Router()

// Get logged-in user profile
router.get('/profile', authentication, asyncHandler(userService.getProfile))

export default router
