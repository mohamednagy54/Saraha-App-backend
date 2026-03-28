import mongoose from 'mongoose'

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  otp: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['email-verify', '2fa-enable', '2fa-login', 'forgot-password'],
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 300, // TTL: 5 minutes (300 seconds)
  },
})

otpSchema.index({ email: 1, type: 1 }, { unique: true })

const OTP = mongoose.model('OTP', otpSchema)

export default OTP
