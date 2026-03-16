import { UnauthorizedError } from '../utils/customErrors.js'

const validateRefreshToken = (req, res, next) => {
  const refreshToken = req.headers.refreshtoken

  if (!refreshToken) {
    return next(new UnauthorizedError('Refresh token is required'))
  }

  next()
}

export default validateRefreshToken
