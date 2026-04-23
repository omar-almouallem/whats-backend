import mongoose from 'mongoose';
import { config } from '../config/index.js';

export async function connectDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri);
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
