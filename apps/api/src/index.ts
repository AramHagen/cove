import 'dotenv/config';
import { app } from './app.js';
import { config } from './config.js';
import { connect } from './db.js';

if (!config.mongodbUri) {
  console.error('Set MONGODB_URI in apps/api/.env (see .env.example).');
  process.exit(1);
}

await connect(config.mongodbUri);
app.listen(config.port, () => {
  console.log(`Cove API listening on port ${config.port}`);
});
