// Conexión reutilizable a MongoDB Atlas (solo servidor)
import { MongoClient } from 'mongodb'

const uri = process.env.MONGODB_URI
if (!uri) throw new Error('Falta MONGODB_URI en .env.local')

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined
}

const clientPromise = global._mongoClientPromise ?? new MongoClient(uri).connect()
if (process.env.NODE_ENV !== 'production') {
  global._mongoClientPromise = clientPromise
}

export default clientPromise
