import User from '../../models/user.model.js'
import { NotFoundError } from '../../utils/customErrors.js'

export const getProfile = async (req, res, next) => {
  const user = await User.findById(req.user.userId).select('-password')
  if (!user || user.isDeleted) {
    throw new NotFoundError('User not found')
  }
  res.status(200).json({ message: 'Success', user })
}

export const updateProfile = async (req, res, next) => {
  const { name, phone, age } = req.body
  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { name, phone, age },
    { new: true, runValidators: true },
  ).select('-password')

  if (!user || user.isDeleted) {
    throw new NotFoundError('User not found')
  }

  res.status(200).json({ message: 'Profile updated successfully', user })
}

export const softDelete = async (req, res, next) => {
  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { isDeleted: true },
    { new: true },
  )

  if (!user) {
    throw new NotFoundError('User not found')
  }

  res.status(200).json({ message: 'Profile deleted successfully' })
}

export const uploadProfileImage = async (req, res, next) => {
  if (!req.file) {
    throw new NotFoundError('No image file provided')
  }

  const imagePath = req.file.path.replace(/\\/g, '/')

  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { profileImage: imagePath },
    { new: true },
  ).select('-password')

  if (!user || user.isDeleted) {
    throw new NotFoundError('User not found')
  }

  res.status(200).json({
    message: 'Profile image uploaded successfully',
    profileImage: imagePath,
  })
}
