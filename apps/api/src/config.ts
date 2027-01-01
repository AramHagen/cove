/** Settings from the environment (apps/api/.env in development). */
export const config = {
  port: Number(process.env.PORT ?? 4000),
  /** The database, e.g. a MongoDB Atlas connection string. */
  mongodbUri: process.env.MONGODB_URI ?? '',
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
