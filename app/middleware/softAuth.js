import jwt from 'jsonwebtoken'
import User from '../models/user.model.js'

export const softAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization

  if (!authHeader?.startsWith('Bearer ')) {
    return next() // No token, proceed unauthenticated
  }

  try {
    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(
      token,
      process.env.JWT_ACCESS_SECRET || 'your_access_secret_here',
    )

    const user = await User.findById(decoded.userId)
    if (user && !user.isDeleted) {
      req.user = user
    }
  } catch (error) {
    // Ignore invalid/expired tokens for softAuth, proceed unauthenticated
  }

  next()
}
