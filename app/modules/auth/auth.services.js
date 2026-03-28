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
  LockedError,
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
const generateAndSendOTP = async (email, type) => {
  // Delete any existing OTPs for this email and type
  await OTP.deleteMany({ email, type })

  // Generate 6-digit OTP
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString()

  // Hash OTP before storing
  const hashedOTP = await bcrypt.hash(otpCode, 10)

  // Save hashed OTP to DB (will auto-expire via TTL index)
  await OTP.create({ email, otp: hashedOTP, type })

  // Determine email subject based on type
  let subject = 'Saraha App - OTP'
  if (type === 'email-verify') subject = 'Saraha App - Email Verification Code'
  if (type === '2fa-login') subject = 'Saraha App - 2FA Login Code'
  if (type === 'forgot-password') subject = 'Saraha App - Password Reset Code'

  // Send OTP via email
  await sendEmail(
    email,
    subject,
    `
    <div style="font-family: Arial, sans-serif; max-width: 400px; margin: 0 auto; padding: 20px; text-align: center;">
      <h2 style="color: #333;">OTP Code</h2>
      <p style="color: #666;">Your code is:</p>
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
    emailVerificationDeadline: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h deadline
  })

  // Generate and send OTP for email verification
  await generateAndSendOTP(email, 'email-verify')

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

  // Check login ban
  if (user.lockUntil && user.lockUntil > Date.now()) {
    const remaining = Math.ceil((user.lockUntil - Date.now()) / 60000)
    throw new LockedError(`Account banned. Try again in ${remaining} minutes`)
  }

  // Block login for unverified users
  if (!user.isVerified) {
    throw new UnauthorizedError('Please verify your email first')
  }

  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) {
    // Increment attempts
    user.loginAttempts += 1
    if (user.loginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 5 * 60 * 1000)
      user.loginAttempts = 0
    }
    await user.save()
    throw new UnauthorizedError('Invalid Credentials')
  }

  // Reset attempts on success
  user.loginAttempts = 0
  user.lockUntil = null
  await user.save()

  // Handle 2FA
  if (user.twoFactorEnabled) {
    await generateAndSendOTP(user.email, '2fa-login')
    return res.status(200).json({
      message: 'OTP sent to email. Please verify to complete login.',
      require2FA: true,
    })
  }

  const { accessToken, refreshToken } = generateTokens(user._id)

  res.status(200).json({
    message: 'Login successful',
    tokens: { accessToken, refreshToken },
  })
}

export const verifyOTP = async (req, res, next) => {
  const { email, otp } = req.body

  // Find the OTP record by email and type
  const otpRecord = await OTP.findOne({ email, type: 'email-verify' })
  if (!otpRecord) {
    throw new BadRequestError('OTP expired or not found. Please request a new one.')
  }

  // Compare the provided OTP with the hashed one
  const isValid = await bcrypt.compare(otp, otpRecord.otp)
  if (!isValid) {
    throw new BadRequestError('Invalid OTP')
  }

  // Mark user as verified and clear deadline
  const user = await User.findOneAndUpdate(
    { email },
    { isVerified: true, emailVerificationDeadline: null },
    { new: true },
  )

  if (!user) {
    throw new NotFoundError('User not found')
  }

  // Delete only the verified OTP
  await OTP.deleteMany({ email, type: 'email-verify' })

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
  await generateAndSendOTP(email, 'email-verify')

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

export const forgotPassword = async (req, res, next) => {
  const { email } = req.body

  const user = await User.findOne({ email, isDeleted: false })

  // Security: always return 200, but only send OTP if user exists and is verified
  if (user && user.isVerified) {
    await generateAndSendOTP(email, 'forgot-password')
  }

  res.status(200).json({
    message: 'If this email exists and is verified, a reset OTP has been sent.',
  })
}

export const resetPassword = async (req, res, next) => {
  const { email, otp, newPassword } = req.body

  // Find OTP record by email and type
  const otpRecord = await OTP.findOne({ email, type: 'forgot-password' })
  if (!otpRecord) {
    throw new BadRequestError('OTP expired or invalid.')
  }

  // Verify OTP
  const isValid = await bcrypt.compare(otp, otpRecord.otp)
  if (!isValid) {
    throw new BadRequestError('Invalid OTP')
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 10)

  // Update user password and timestamp
  const user = await User.findOneAndUpdate(
    { email },
    {
      password: hashedPassword,
      passwordChangedAt: new Date(),
    },
    { new: true },
  )

  if (!user) {
    throw new NotFoundError('User not found')
  }

  // Delete the used OTP
  await OTP.deleteMany({ email, type: 'forgot-password' })

  res.status(200).json({
    message: 'Password reset successfully',
  })
}

export const updatePassword = async (req, res, next) => {
  const { currentPassword, newPassword } = req.body
  const userId = req.user._id

  const user = await User.findById(userId)
  if (!user) {
    throw new NotFoundError('User not found')
  }

  // Verify current password
  const isMatch = await bcrypt.compare(currentPassword, user.password)
  if (!isMatch) {
    throw new BadRequestError('Current password is incorrect')
  }

  // Enforce new ≠ current
  if (currentPassword === newPassword) {
    throw new BadRequestError('New password must be different from current password')
  }

  // Hash and save
  const hashedPassword = await bcrypt.hash(newPassword, 10)
  user.password = hashedPassword
  user.passwordChangedAt = new Date()
  await user.save()

  res.status(200).json({
    message: 'Password updated successfully',
  })
}

export const enable2FA = async (req, res, next) => {
  const { email } = req.user
  await generateAndSendOTP(email, '2fa-enable')
  res.status(200).json({ message: 'OTP sent to email for 2FA activation' })
}

export const verifyEnable2FA = async (req, res, next) => {
  const { otp } = req.body
  const { email } = req.user

  const otpRecord = await OTP.findOne({ email, type: '2fa-enable' })
  if (!otpRecord) throw new BadRequestError('OTP expired or invalid')

  const isValid = await bcrypt.compare(otp, otpRecord.otp)
  if (!isValid) throw new BadRequestError('Invalid OTP')

  await User.findByIdAndUpdate(req.user._id, { twoFactorEnabled: true })
  await OTP.deleteMany({ email, type: '2fa-enable' })

  res.status(200).json({ message: '2FA enabled successfully' })
}

export const disable2FA = async (req, res, next) => {
  const { password } = req.body
  const user = await User.findById(req.user._id)
  if (!user) throw new NotFoundError('User not found')

  // Verify password before disabling 2FA
  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) throw new BadRequestError('Incorrect password')

  user.twoFactorEnabled = false
  await user.save()

  res.status(200).json({ message: '2FA disabled successfully' })
}

export const loginVerify2FA = async (req, res, next) => {
  const { email, otp } = req.body

  const otpRecord = await OTP.findOne({ email, type: '2fa-login' })
  if (!otpRecord) throw new BadRequestError('OTP expired or invalid')

  const isValid = await bcrypt.compare(otp, otpRecord.otp)
  if (!isValid) throw new BadRequestError('Invalid OTP')

  const user = await User.findOne({ email, isDeleted: false })
  if (!user) throw new NotFoundError('User not found')

  await OTP.deleteMany({ email, type: '2fa-login' })
  const tokens = generateTokens(user._id)

  res.status(200).json({ message: 'Login successful', tokens })
}
