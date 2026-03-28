import User from '../../models/user.model.js'
import { NotFoundError, BadRequestError } from '../../utils/customErrors.js'
import { unlink } from 'fs/promises'

export const getProfile = async (req, res, next) => {
  const user = await User.findById(req.user._id).select('-password')
  if (!user || user.isDeleted) {
    throw new NotFoundError('User not found')
  }
  res.status(200).json({ message: 'Success', user })
}

export const updateProfile = async (req, res, next) => {
  const { name, phone, age } = req.body
  const user = await User.findByIdAndUpdate(
    req.user._id,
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
    req.user._id,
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
    throw new BadRequestError('No image file provided')
  }

  const user = await User.findById(req.user._id)
  if (!user || user.isDeleted) {
    throw new NotFoundError('User not found')
  }

  const imagePath = req.file.path.replace(/\\/g, '/')

  // Task 9: Archive old image to gallery
  if (user.profileImage && user.profileImage !== '') {
    user.gallery.push(user.profileImage)
  }

  user.profileImage = imagePath
  await user.save()

  res.status(200).json({
    message: 'Profile image updated successfully',
    profileImage: imagePath,
  })
}

export const removeProfileImage = async (req, res, next) => {
  const user = await User.findById(req.user._id)
  if (!user || !user.profileImage) {
    throw new BadRequestError('No profile image to remove')
  }

  const filePath = user.profileImage

  // Task 8: Delete from disk
  try {
    await unlink(filePath)
  } catch (err) {
    if (err.code !== 'ENOENT') throw err
  }

  user.profileImage = ''
  await user.save()

  res.status(200).json({ message: 'Profile image removed' })
}

export const uploadCoverImages = async (req, res, next) => {
  const incomingFiles = req.files || []
  const user = await User.findById(req.user._id)

  if (!user || user.isDeleted) {
    // Task 10: Delete newly uploaded files from disk if validation fails
    for (const file of incomingFiles) {
      await unlink(file.path).catch(() => {})
    }
    throw new NotFoundError('User not found')
  }

  const existingCount = user.coverImages.length
  const incomingCount = incomingFiles.length

  if (existingCount + incomingCount !== 2) {
    // Task 10: Delete newly uploaded files from disk
    for (const file of incomingFiles) {
      await unlink(file.path).catch(() => {})
    }
    throw new BadRequestError(
      `Total cover images must equal exactly 2. You have ${existingCount}, uploaded ${incomingCount}.`,
    )
  }

  const newPaths = incomingFiles.map((file) => file.path.replace(/\\/g, '/'))
  user.coverImages.push(...newPaths)
  await user.save()

  res.status(200).json({
    message: 'Cover images uploaded successfully',
    coverImages: user.coverImages,
  })
}

export const getPublicProfile = async (req, res, next) => {
  const { userId } = req.params

  // Determine if visitor is the profile owner
  const isSelf = req.user?._id.toString() === userId
  let user

  if (!isSelf) {
    // Atomic increment of visit count (skip self-visits)
    user = await User.findByIdAndUpdate(
      userId,
      { $inc: { visitCount: 1 } },
      { new: true },
    ).select('-password')
  } else {
    user = await User.findById(userId).select('-password')
  }

  if (!user || user.isDeleted) {
    throw new NotFoundError('User not found')
  }

  // Build basic public profile
  const profile = {
    _id: user._id,
    name: user.name,
    profileImage: user.profileImage,
    coverImages: user.coverImages,
    gallery: user.gallery,
  }

  // Expose visitCount only to admins
  if (req.user?.role === 'admin') {
    profile.visitCount = user.visitCount
  }

  res.status(200).json({
    message: 'Profile fetched successfully',
    profile,
  })
}
