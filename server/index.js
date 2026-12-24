import mongoose from 'mongoose'
import { createApp } from './app.js'

const { MONGO_URL = 'mongodb://127.0.0.1:27017/karachi_home_studio', API_URL = 'http://127.0.0.1:8020', PORT = 5180 } = process.env

// Keeps trying, so MongoDB may also start later.
async function connect() {
  try {
    await mongoose.connect(MONGO_URL, { serverSelectionTimeoutMS: 3000 })
    console.log('Saving to MongoDB')
  } catch (error) {
    console.error('MongoDB does not answer, trying again:', error.message)
    setTimeout(connect, 5000)
  }
}

connect()
createApp({ api: API_URL }).listen(PORT, '127.0.0.1', () => console.log(`Karachi Home Studio server on http://localhost:${PORT}`))
