// Controllers säger VAD som händer. Rutterna (routes/) säger VAR.
import { httpError } from '../utils/httpError.js';
import { CATEGORIES, parseId, validateDish, pickDishFields } from '../validation.js';
import * as db from '../../db/db.js';
import { readCache, writeCache, clearCache } from '../cache.js';
import { logger } from '../logger.js';

// Hur länge en kopia av menyn får ligga i cachen
const CACHE_SECONDS = 60;

// GET /dishes?category=main&maxPrice=200 – båda filtren är valfria
export async function listDishes(req, res) {
  // req.query är alltid text: ?maxPrice=200 ger '200'
  const { category } = req.query;
  if (category !== undefined && !CATEGORIES.includes(category)) {
    throw httpError(400, `category måste vara en av: ${CATEGORIES.join(', ')}`);
  }
  const maxPrice = req.query.maxPrice === undefined ? undefined : Number(req.query.maxPrice);
  if (Number.isNaN(maxPrice)) throw httpError(400, 'maxPrice måste vara ett tal');

  // Nyckeln måste innehålla ALLA filter. Annars kan svaret på
  // ?category=main&maxPrice=200 skickas till den som frågade efter ?category=main.
  const cacheKey = `dishes:${category ?? 'all'}:${maxPrice ?? 'any'}`;

  const cached = await readCache(cacheKey);
  if (cached) {
    logger.info(`Hämtar rätter från cache (${cacheKey})`);
    return res.json(cached);
  }

  const dishes = await db.readDishes({ category, maxPrice });
  await writeCache(cacheKey, CACHE_SECONDS, dishes);
  logger.info(`Hämtar rätter från databas (${cacheKey})`);
  res.json(dishes);
}

// GET /dishes/:id
// Kolla att id:t är giltigt, hämta sedan rätten från databasen
export async function getDish(req, res) {
  const dish = await db.readDish(parseId(req.params.id));
  if (!dish) return res.status(404).json({ error: 'Rätten finns inte' });

  res.json(dish);
}

// När menyn ändras slänger vi alla kopior: vi vet inte vilka filter som berörs
// (en rätt kan till exempel byta kategori, eller bli billigare än maxPrice).

// POST /dishes
export async function createDish(req, res) {
  const errors = validateDish(req.body);
  if (errors.length > 0) return res.status(400).json({ errors });

  const dish = await db.createDish(pickDishFields(req.body));
  await clearCache('dishes:');
  res.status(201).json(dish);
}

// PATCH /dishes/:id – ändra bara de fält som skickas
export async function updateDish(req, res) {
  const id = parseId(req.params.id);
  const errors = validateDish(req.body, { partial: true });
  if (errors.length > 0) return res.status(400).json({ errors });

  const dish = await db.updateDish(id, pickDishFields(req.body));
  if (!dish) return res.status(404).json({ error: 'Rätten finns inte' });

  await clearCache('dishes:');
  res.json(dish);
}

// DELETE /dishes/:id
export async function deleteDish(req, res) {
  const deleted = await db.deleteDish(parseId(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Rätten finns inte' });

  await clearCache('dishes:');
  res.status(204).end(); // 204 = gick bra, men ingen body att skicka
}
