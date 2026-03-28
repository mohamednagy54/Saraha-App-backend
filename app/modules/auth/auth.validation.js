import Joi from 'joi'

export const signupSchema = Joi.object({
  name: Joi.string().min(3).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  phone: Joi.string().required(),
  age: Joi.number().min(18).max(60).optional(),
})

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
})



export const verifyOtpSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
})

export const resendOtpSchema = Joi.object({
  email: Joi.string().email().required(),
})

export const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
})

export const resetPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
  newPassword: Joi.string().min(8).required(),
  confirmNewPassword: Joi.valid(Joi.ref('newPassword')).required(),
})

export const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
  confirmNewPassword: Joi.valid(Joi.ref('newPassword')).required(),
})

export const verify2faSchema = Joi.object({
  otp: Joi.string().length(6).required(),
})

export const login2faSchema = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
})

export const disable2faSchema = Joi.object({
  password: Joi.string().required(),
})
