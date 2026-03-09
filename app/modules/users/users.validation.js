import Joi from 'joi'

export const updateProfileSchema = Joi.object({
  name: Joi.string().min(3).max(50).optional(),
  phone: Joi.string().optional(),
  age: Joi.number().min(18).max(60).optional(),
})
