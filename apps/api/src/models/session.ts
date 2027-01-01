import { model, Schema } from 'mongoose';

const sessionSchema = new Schema(
  {
    /**
     * A hash of the token in the browser's cookie, so someone who reads the
     * database still can't sign in as anyone.
     */
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    /** MongoDB deletes the session once this time has passed. */
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { versionKey: false },
);

export const SessionModel = model('Session', sessionSchema);
