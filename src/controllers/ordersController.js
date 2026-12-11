import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import * as db from '../../db/db.js';
import { logOrder, countDishesSold, orderLogFile } from '../logs/orderLog.js';
import { parseId, validateOrder } from '../validation.js';

// Håll ett tal inom gränser (föreläsning 8)
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// GET /orders?page=1&limit=10 – en sida beställningar, nyast först, med namnet på rätten
export async function listOrders(req, res) {
  // Gränser: ingen kan be om sida -5 eller 100 000 beställningar på en gång
  const page = clamp(Number.parseInt(req.query.page) || 1, 1, 1000);
  const limit = clamp(Number.parseInt(req.query.limit) || 10, 1, 50);

  const orders = await db.readOrderPage(page, limit);
  const allDishes = await db.readDishes();

  // Koppla ihop beställning och rätt för hand. I SQL heter det här en JOIN.
  const dishNames = new Map(allDishes.map((dish) => [dish.id, dish.name]));
  const items = orders.map((order) => ({
    ...order.toObject(),
    dishName: dishNames.get(order.dishId.toString()) ?? '(Borttagen rätt)',
  }));

  res.json({ page, limit, items });
}

// GET /orders/:id
export async function getOrder(req, res) {
  const order = await db.readOrder(parseId(req.params.id));
  if (!order) return res.status(404).json({ error: 'Beställningen finns inte' });

  res.json(order);
}

// POST /orders
export async function createOrder(req, res) {
  const errors = validateOrder(req.body);
  if (errors.length > 0) return res.status(400).json({ errors });

  const { dishId, quantity, table } = req.body;
  const dish = await db.readDish(dishId);
  if (!dish) {
    return res.status(400).json({ errors: [`Rätt ${dishId} finns inte på menyn`] });
  }

  const order = await db.createOrder({ dishId, quantity, table });
  logOrder(order, dish);
  res.status(201).json(order);
}

// GET /orders/stats – läser orderloggen rad för rad.
// Obs: på Render töms disken vid omstart, och då börjar statistiken om från noll.
export async function orderStats(req, res) {
  res.json(await countDishesSold());
}

// GET /orders/log – hela loggen till klienten. res är en Writable stream.
export async function streamOrderLog(req, res) {
  res.type('text/plain; charset=utf-8');
  // pipeline väntar tills allt är skickat, och stänger allt om något går fel
  await pipeline(createReadStream(orderLogFile), res);
}

// GET /orders/export – alla beställningar som en gzippad JSON-fil att ladda ner
export async function exportOrders(req, res) {
  const allOrders = await db.readOrders();
  res.attachment('orders.json.gz'); // webbläsaren sparar svaret som en fil

  // Readable (datan) → Transform (gzip komprimerar) → Writable (res, klienten)
  await pipeline(
    Readable.from([JSON.stringify(allOrders, null, 2)]),
    createGzip(),
    res,
  );
}
