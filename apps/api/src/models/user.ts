import { model, Schema } from 'mongoose';

const userSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    /** Stored lowercase, so each address has one account. */
    email: { type: String, required: true, unique: true, lowercase: true },
    /**
     * From hashPassword: never the password itself. Missing for accounts
     * made with Google, which can't sign in with a password.
     */
    passwordHash: { type: String },
    /** Google's id for the account, once it has signed in with Google. */
    googleId: { type: String, unique: true, sparse: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false },
);

export const UserModel = model('User', userSchema);
