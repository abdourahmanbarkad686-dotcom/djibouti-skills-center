import { createApp } from './app.js';
import { env, allowedOrigins } from './config/env.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Djibouti Skills Center API running on http://localhost:${env.PORT}`);
  console.log(`Allowed frontend origins: ${allowedOrigins.join(', ')}`);
});