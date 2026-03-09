export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

export const globalErrorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500
  res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
    errors: err.errors || undefined, // For validation errors
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  })
}
