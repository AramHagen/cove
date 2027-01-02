/** Settings from the environment (apps/api/.env in development). */
const port = Number(process.env.PORT ?? 4000);

export const config = {
  port,
  /** Where browsers reach this API; links to attachments start with it. */
  publicUrl: process.env.PUBLIC_URL ?? `http://localhost:${port}`,
  /** The database, e.g. a MongoDB Atlas connection string. */
  mongodbUri: process.env.MONGODB_URI ?? '',
  /** Google sign-in's OAuth client, from Google Cloud Console. */
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  },
  /** Writes Cove's replies; a free key from console.groq.com. */
  groqApiKey: process.env.GROQ_API_KEY ?? '',
  /** Which of Groq's free models replies; they change, so it can be swapped. */
  groqModel: process.env.GROQ_MODEL ?? 'openai/gpt-oss-120b',
  /** The model that replies when the customer sends images: it can see them. */
  groqVisionModel: process.env.GROQ_VISION_MODEL ?? 'qwen/qwen3.8-27b',
  /** Session cookies only travel over HTTPS in production. */
  secureCookies: process.env.NODE_ENV === 'production',
  /** Where the web app runs; only it may call the API from a browser. */
  webOrigins: (
    process.env.WEB_ORIGINS ?? 'http://localhost:3000,http://localhost:3001'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
