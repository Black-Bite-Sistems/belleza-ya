import { loadApiConfig } from './config/env.js';
import { createApiApp } from './interfaces/http/app.js';

const config = loadApiConfig();
const app = createApiApp(config);

app.listen(config.port, () => {
  console.log(`Belleza-Ya API listening on port ${config.port} (${config.nodeEnv})`);
});
