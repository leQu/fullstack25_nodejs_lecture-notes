// Controllers säger VAD som händer. Rutterna (routes/) säger VAR.
import { httpError } from '../utils/httpError.js';
import { parseDishId, validateDish, pickDishFields } from '../validation.js';
import * as db from '../../db/db.js';
import { redis } from '../cache.js';

// GET /dishes?category=main&maxPrice=200
export async function listDishes(req, res) {
  // req.query är alltid text: ?maxPrice=200 ger '200'
  const { category } = req.query;
  if (!category) {
    return res.status(400).json({ error: 'category måste vara satt' });
  }
  const cachedDishes = await redis.get(`dishes:${category}`);
  if (cachedDishes) {
    console.log('Hämtar rätter från cache');
    return res.json(JSON.parse(cachedDishes));
  }
  const maxPrice = req.query.maxPrice === undefined ? undefined : Number(req.query.maxPrice);
  if (Number.isNaN(maxPrice)) throw httpError(400, 'maxPrice måste vara ett tal');

  const dishes = await db.readDishes({ category, maxPrice });
  await redis.setEx(`dishes:${category}`, 5, JSON.stringify(dishes));
  console.log('Hämtar rätter från databas');
  res.json(dishes);
}

// GET /dishes/:id
//Kolla att id:t är giltigt, hämta sedan rätten från databasen, vänta på svaret och spara det som dish
export async function getDish(req, res) {
  const dish = await db.readDish(parseDishId(req.params.id));
  if (!dish) return res.status(404).json({ error: 'Rätten finns inte' });

  res.json(dish);
}

// POST /dishes
export async function createDish(req, res) {
  const errors = validateDish(req.body);
  if (errors.length > 0) return res.status(400).json({ errors });
  const dish = await db.createDish(pickDishFields(req.body))  
  res.status(201).json(dish);
}

// PATCH /dishes/:id – ändra bara de fält som skickas
export async function updateDish(req, res) {
  const id = parseDishId(req.params.id);
  const errors = validateDish(req.body, { partial: true });
  if (errors.length > 0) return res.status(400).json({ errors });
  await redis.del(`dishes:${req.body.category}`);
  const dish = await db.updateDish(id, pickDishFields(req.body));
  if (!dish) return res.status(404).json({ error: 'Rätten finns inte' });

  res.json(dish);
}

// DELETE /dishes/:id
export async function deleteDish(req, res) {
  const deleted = await db.deleteDish(parseDishId(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Rätten finns inte' });

  res.status(204).end(); // 204 = gick bra, men ingen body att skicka
}
