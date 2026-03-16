import 'dotenv/config'
import express from 'express'

import * as allRouter from './modules/index.js'
import { connectDB } from './DB/index.js'
import { NotFoundError } from './utils/customErrors.js'
import { globalErrorHandler } from './utils/errorHandling.js'

const PORT = process.env.PORT || 3000
const app = express()

app.use(express.json())
app.use('/uploads', express.static('uploads'))

connectDB()

app.use('/auth', allRouter.authRouter)
app.use('/users', allRouter.userRouter)
app.use('/messages', allRouter.messageRouter)

app.use((req, res, next) => {
  next(new NotFoundError(`Route ${req.originalUrl} not found`))
})

app.use(globalErrorHandler)

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})

