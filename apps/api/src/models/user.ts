import { model, Schema } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    /** Stored lowercase, so each address has one account. */
    email: { type: String, required: true, unique: true, lowercase: true },
    /** From hashPassword: never the password itself. */
    passwordHash: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false },
);

export const UserModel = model('User', userSchema);
