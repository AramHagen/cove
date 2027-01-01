import mongoose from 'mongoose';

/** Connects to MongoDB; queries wait for the connection rather than fail. */
export async function connect(uri: string) {
  await mongoose.connect(uri);
}

export async function disconnect() {
  await mongoose.disconnect();
}
