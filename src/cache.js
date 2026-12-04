import { createClient } from 'redis';

export const redis = createClient({
  url: "redis://localhost:6379",
});

// Krävs: annars kraschar appen om Redis försvinner
redis.on('error', (err) => {
  console.error('Redis-fel:', err.message);
});

// Top-level await fungerar i ESM
await redis.connect();