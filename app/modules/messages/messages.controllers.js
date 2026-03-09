import { Router } from 'express'
import authentication from '../../middleware/authentication.js'
import validate from '../../middleware/validation.js'
import * as messageValidation from './messages.validation.js'
import * as messageService from './messages.services.js'
import { asyncHandler } from '../../utils/errorHandling.js'

const router = Router()

// Middleware to handle optional authentication for sending messages
const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) {
    return authentication(req, res, next)
  }
  next()
}

// Send message (Optional Auth for senderId)
router.post(
  '/',
  optionalAuth,
  validate(messageValidation.sendMessageSchema),
  asyncHandler(messageService.sendMessage),
)

// Get inbox (Requires Auth)
router.get('/', authentication, asyncHandler(messageService.getInbox))

export default router
