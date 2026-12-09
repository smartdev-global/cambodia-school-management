import mongoose from 'mongoose';

export async function connectDB(uri) {
  const targetUri = uri || process.env.MONGODB_URI;
  if (!targetUri) {
    throw new Error('MONGODB_URI is not defined');
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(targetUri);
  return mongoose.connection;
}
