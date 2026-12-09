import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  await connectDB(env.mongodbUri);
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`API running at http://localhost:${env.port}`);
    console.log(`Swagger docs at http://localhost:${env.port}/api/docs`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
