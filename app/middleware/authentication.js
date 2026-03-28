import jwt from 'jsonwebtoken'
import { UnauthorizedError } from '../utils/customErrors.js'
import User from '../models/user.model.js'

const authentication = async (req, res, next) => {
  try {
    const { authorization } = req.headers

    if (!authorization) {
      return next(new UnauthorizedError('Token is required'))
    }

    const token = authorization.startsWith('Bearer ')
      ? authorization.split(' ')[1]
      : authorization

    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET || 'your_access_secret_here',
    )

    const user = await User.findById(decoded.userId)
    if (!user || user.isDeleted) {
      return next(new UnauthorizedError('User not found or deleted'))
    }

    // Check if password was changed after token issuance
    if (user.passwordChangedAt) {
      const changedAt = parseInt(user.passwordChangedAt.getTime() / 1000, 10)
      if (decoded.iat < changedAt) {
        return next(
          new UnauthorizedError('Password changed. Please log in again.'),
        )
      }
    }

    req.user = user

    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Token expired'))
    }
    return next(new UnauthorizedError('Invalid token'))
  }
}

export default authentication
