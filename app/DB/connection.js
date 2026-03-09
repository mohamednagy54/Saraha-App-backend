import mongoose from 'mongoose'

const connectDB = () => {
  mongoose
    .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/saraha-app')
    .then(() => {
      console.log('Database connected')
    })
    .catch((err) => {
      console.log('Database connection error', err)
    })
}

export { connectDB }
