// Cachen från föreläsning 8: värmeskåpet. Det som ligger här behöver köket inte laga igen.
import { createClient } from 'redis';
import { logger } from './logger.js';

// Ingen REDIS_URL = ingen cache. Appen fungerar ändå, bara lite långsammare.
export const redis = process.env.REDIS_URL
  ? createClient({
      url: process.env.REDIS_URL,
      // Är Redis nere ska kommandon misslyckas direkt, inte vänta i en kö.
      // Annars hänger varje förfrågan tills Redis kommer tillbaka.
      disableOfflineQueue: true,
    })
  : null;

if (redis) {
  // Krävs: annars kraschar appen om Redis försvinner
  redis.on('error', (err) => logger.error(`Redis-fel: ${err.message || err.code}`));

  // Ingen await: servern ska starta även om Redis inte svarar.
  // Cachen är ett plus, inte ett krav. Klienten försöker själv ansluta igen.
  redis.connect().catch((err) => logger.error(`Kunde inte ansluta till Redis: ${err.message}`));
} else {
  logger.info('REDIS_URL saknas: kör utan cache');
}

// De tre funktionerna nedan är det enda resten av appen använder.
// Går något fel med Redis loggar vi det och fortsätter som om cachen var tom.

// Hämta ett värde. null = finns inte i cachen (eller ingen cache alls).
export async function readCache(key) {
  if (!redis?.isReady) return null;
  try {
    const cached = await redis.get(key);
    return cached === null ? null : JSON.parse(cached);
  } catch (err) {
    logger.warn(`Kunde inte läsa cachen: ${err.message}`);
    return null;
  }
}

// Spara ett värde i ett antal sekunder
export async function writeCache(key, seconds, value) {
  if (!redis?.isReady) return;
  try {
    await redis.setEx(key, seconds, JSON.stringify(value));
  } catch (err) {
    logger.warn(`Kunde inte skriva till cachen: ${err.message}`);
  }
}

// Släng alla nycklar som börjar med prefix, t.ex. 'dishes:' när menyn ändras.
// SCAN går igenom nycklarna en bit i taget, utan att låsa Redis som KEYS gör.
export async function clearCache(prefix) {
  if (!redis?.isReady) return;
  try {
    for await (const keys of redis.scanIterator({ MATCH: `${prefix}*` })) {
      if (keys.length > 0) await redis.del(keys);
    }
  } catch (err) {
    logger.warn(`Kunde inte tömma cachen: ${err.message}`);
  }
}
