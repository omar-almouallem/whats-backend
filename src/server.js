import app from './app.js';
import { config } from './config/index.js';
import { connectDb } from './db/connect.js';

try {
  await connectDb();
} catch (err) {
  console.error('MongoDB connection failed', err);
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`API listening on port ${config.port}`);
});
