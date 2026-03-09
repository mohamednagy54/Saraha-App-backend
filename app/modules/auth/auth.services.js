import User from '../../models/user.model.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../utils/customErrors.js'

const ALGORITHM = 'aes-256-cbc'
const ENCRYPTION_KEY = Buffer.from(
  process.env.ENCRYPTION_KEY || '01234567890123456789012345678901',
)
const IV_LENGTH = 16

const encryptPhone = (text) => {
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv)
  let encrypted = cipher.update(text)
  encrypted = Buffer.concat([encrypted, cipher.final()])
  return iv.toString('hex') + ':' + encrypted.toString('hex')
}

const generateTokens = (userId) => {
  const accessToken = jwt.sign(
    { userId },
    process.env.JWT_ACCESS_SECRET || 'your_access_secret_here',
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' },
  )
  const refreshToken = jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET || 'your_refresh_secret_here',
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d' },
  )
  return { accessToken, refreshToken }
}

export const signup = async (req, res, next) => {
  const { name, email, password, phone, age } = req.body

  const existingUser = await User.findOne({ email })
  if (existingUser) {
    throw new ConflictError('Email already exists')
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  const encryptedPhone = encryptPhone(phone)

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    phone: encryptedPhone,
    age,
  })

  const { accessToken, refreshToken } = generateTokens(user._id)

  res.status(201).json({
    message: 'User created successfully',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
    },
    tokens: { accessToken, refreshToken },
  })
}

export const login = async (req, res, next) => {
  const { email, password } = req.body

  const user = await User.findOne({ email })
  if (!user) {
    throw new UnauthorizedError('User not found or invalid password')
  }

  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) {
    throw new UnauthorizedError('User not found or invalid password')
  }

  const { accessToken, refreshToken } = generateTokens(user._id)

  res.status(200).json({
    message: 'Login successful',
    tokens: { accessToken, refreshToken },
  })
}

export const refreshToken = async (req, res, next) => {
  const { refreshToken: tokenFromBody } = req.body

  try {
    const decoded = jwt.verify(
      tokenFromBody,
      process.env.JWT_REFRESH_SECRET || 'your_refresh_secret_here',
    )

    const user = await User.findById(decoded.userId)
    if (!user) {
      throw new NotFoundError('User not found')
    }

    const tokens = generateTokens(user._id)

    res.status(200).json({
      message: 'Token refreshed successfully',
      tokens,
    })
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error // Re-throw NotFoundError to global wrapper
    }
    if (error.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Refresh token expired. Please login again.')
    }
    throw new UnauthorizedError('Invalid refresh token')
  }
}
