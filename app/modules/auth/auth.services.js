import User from '../../models/user.model.js'
import OTP from '../../models/otp.model.js'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import sendEmail from '../../utils/sendEmail.js'
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  BadRequestError,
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

/**
 * Generate a 6-digit OTP, hash it, save to DB, and send via email
 */
const generateAndSendOTP = async (email) => {
  // Delete any existing OTPs for this email
  await OTP.deleteMany({ email })

  // Generate 6-digit OTP
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString()

  // Hash OTP before storing
  const hashedOTP = await bcrypt.hash(otpCode, 10)

  // Save hashed OTP to DB (will auto-expire via TTL index)
  await OTP.create({ email, otp: hashedOTP })

  // Send OTP via email
  await sendEmail(
    email,
    'Saraha App - Email Verification Code',
    `
    <div style="font-family: Arial, sans-serif; max-width: 400px; margin: 0 auto; padding: 20px; text-align: center;">
      <h2 style="color: #333;">Email Verification</h2>
      <p style="color: #666;">Your verification code is:</p>
      <h1 style="color: #4CAF50; font-size: 36px; letter-spacing: 8px; margin: 20px 0;">${otpCode}</h1>
      <p style="color: #999; font-size: 14px;">This code will expire in <strong>5 minutes</strong>.</p>
    </div>
    `,
  )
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

  // Generate and send OTP
  await generateAndSendOTP(email)

  res.status(201).json({
    message: 'User created successfully. Please check your email for verification code.',
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
    },
  })
}

export const login = async (req, res, next) => {
  const { email, password } = req.body

  const user = await User.findOne({ email, isDeleted: false })
  if (!user) {
    throw new UnauthorizedError('Invalid Credentials')
  }

  // Block login for unverified users
  if (!user.isVerified) {
    throw new UnauthorizedError('Please verify your email first')
  }

  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) {
    throw new UnauthorizedError('Invalid Credentials')
  }

  const { accessToken, refreshToken } = generateTokens(user._id)

  res.status(200).json({
    message: 'Login successful',
    tokens: { accessToken, refreshToken },
  })
}

export const verifyOTP = async (req, res, next) => {
  const { email, otp } = req.body

  // Find the OTP record (if expired, MongoDB TTL already deleted it)
  const otpRecord = await OTP.findOne({ email })
  if (!otpRecord) {
    throw new BadRequestError('OTP expired or not found. Please request a new one.')
  }

  // Compare the provided OTP with the hashed one
  const isValid = await bcrypt.compare(otp, otpRecord.otp)
  if (!isValid) {
    throw new BadRequestError('Invalid OTP')
  }

  // Mark user as verified
  const user = await User.findOneAndUpdate(
    { email },
    { isVerified: true },
    { new: true },
  )

  if (!user) {
    throw new NotFoundError('User not found')
  }

  // Delete the used OTP
  await OTP.deleteMany({ email })

  // Generate tokens now that user is verified
  const tokens = generateTokens(user._id)

  res.status(200).json({
    message: 'Email verified successfully',
    tokens,
  })
}

export const resendOTP = async (req, res, next) => {
  const { email } = req.body

  const user = await User.findOne({ email, isDeleted: false })
  if (!user) {
    throw new NotFoundError('User not found')
  }

  if (user.isVerified) {
    throw new BadRequestError('Email is already verified')
  }

  // Generate and send new OTP
  await generateAndSendOTP(email)

  res.status(200).json({
    message: 'Verification code sent successfully. Please check your email.',
  })
}

export const refreshToken = async (req, res, next) => {
  const tokenFromHeader = req.headers.refreshtoken

  try {
    const decoded = jwt.verify(
      tokenFromHeader,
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
      throw error
    }
    if (error.name === 'TokenExpiredError') {
      throw new UnauthorizedError('Refresh token expired. Please login again.')
    }
    throw new UnauthorizedError('Invalid refresh token')
  }
}
