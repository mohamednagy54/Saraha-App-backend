import Joi from 'joi'

export const sendMessageSchema = Joi.object({
  content: Joi.string().max(500).required(),
  receiverId: Joi.string().hex().length(24).required(),
})
