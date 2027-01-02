/** Settings from the environment (apps/api/.env in development). */
const port = Number(process.env.PORT ?? 4000);

/** TRUST_PROXY as Express takes it: a number of hops, or named addresses. */
export function trustProxy(value: string | undefined): number | string {
  if (!value) return 'loopback';
  return /^\d+$/.test(value) ? Number(value) : value;
}

export const config = {
  port,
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
  /**
   * Which proxies in front of the API to believe about who a request is
   * from (Express's "trust proxy"): the web app passes requests on, and
   * rate limits count per customer's address, not the web server's. By
   * default only a proxy on this machine; a number is how many hops to trust,
   * e.g. 2 for the web app's host and this API's host.
   */
  trustProxy: trustProxy(process.env.TRUST_PROXY),
};
