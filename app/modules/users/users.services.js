import User from '../../models/user.model.js'
import { NotFoundError } from '../../utils/customErrors.js'

export const getProfile = async (req, res, next) => {
  const { userId } = req.user

  const user = await User.findById(userId).select('-password')
  if (!user) {
    throw new NotFoundError('User not found')
  }

  res.status(200).json({ message: 'User profile fetched successfully', user })
}
