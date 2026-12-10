import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`API running at http://localhost:${env.port}`);
    console.log(`Swagger docs at http://localhost:${env.port}/api/docs`);
  });

  connectDB(env.mongodbUri)
    .then(() => console.log('MongoDB connected'))
    .catch((err) => {
      console.error('MongoDB connection error:', err);
    });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
