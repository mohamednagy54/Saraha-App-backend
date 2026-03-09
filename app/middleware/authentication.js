import jwt from 'jsonwebtoken'
import { UnauthorizedError } from '../utils/customErrors.js'

const authentication = (req, res, next) => {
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
    req.user = { userId: decoded.userId }

    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Token expired'))
    }
    return next(new UnauthorizedError('Invalid token'))
  }
}

export default authentication
