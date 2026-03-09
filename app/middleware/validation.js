import { BadRequestError } from '../utils/customErrors.js'

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false })
  if (error) {
    const err = new BadRequestError('Validation error')
    err.errors = error.details.map((d) => d.message)
    return next(err)
  }
  next()
}

export default validate
