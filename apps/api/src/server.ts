import { loadApiConfig } from './config/env.js';
import { MemoryStore } from './infrastructure/memory-store.js';
import { PostgresStore } from './infrastructure/postgres-store.js';
import { createApiApp } from './interfaces/http/app.js';

const config = loadApiConfig();
const store = config.databaseUrl
  ? new PostgresStore(config.databaseUrl)
  : new MemoryStore(config.defaultLoyaltyThreshold);

const app = createApiApp(config, store);

app.listen(config.port, () => {
  const backend = config.databaseUrl ? 'PostgreSQL (RLS)' : 'In-Memory';
  console.log(`Belleza-Ya API listening on port ${config.port} (${config.nodeEnv}, ${backend})`);
});
