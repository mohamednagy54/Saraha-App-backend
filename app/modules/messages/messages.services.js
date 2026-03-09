import Message from '../../models/message.model.js'
import User from '../../models/user.model.js'
import { NotFoundError } from '../../utils/customErrors.js'

export const sendMessage = async (req, res, next) => {
  const { content, receiverId } = req.body
  const senderId = req.user ? req.user.userId : null

  // Check if receiver exists and is not deleted
  const receiver = await User.findOne({ _id: receiverId, isDeleted: false })
  if (!receiver) {
    throw new NotFoundError('Receiver not found or account is deleted')
  }

  const message = await Message.create({
    content,
    receiverId,
    senderId,
  })

  res.status(201).json({ message: 'Message sent successfully', data: message })
}

export const getInbox = async (req, res, next) => {
  const messages = await Message.find({ receiverId: req.user.userId })
    .populate('senderId', 'name email')
    .sort({ createdAt: -1 })

  res.status(200).json({ message: 'Success', messages })
}
