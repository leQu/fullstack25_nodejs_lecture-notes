// Återställer fil-databasen till startläget: npm run seed
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { Dish } from '../db/models/dish.js';
import { Order } from '../db/models/order.js';

const DISHES = [
  { name: 'Biff', price: 289, category: 'main' },
  { name: 'Tonfisk', price: 189, category: 'main' },
  { name: 'Pasta', price: 159, category: 'main' },
  { name: 'Toast Skagen', price: 145, category: 'starter' },
  { name: 'Chokladfondant', price: 95, category: 'dessert' },
];
await mongoose.connect(process.env.MONGODB_URL ?? 'mongodb://127.0.0.1:27017/restaurang');
const orderLogFile = path.join(import.meta.dirname, '..', 'logs', 'orders.log');

try {
  await Dish.deleteMany();
  await Dish.insertMany(DISHES)
  await Order.deleteMany()
  // Töm loggen. Mappen skapas av servern, men finns den inte än är det ok.
  await writeFile(orderLogFile, '').catch((err) => {
    if (err.code !== 'ENOENT') throw err;
  });
  console.log(`Klart: ${DISHES.length} rätter, inga beställningar.`);
} catch (err) {
  console.error('Kunde inte återställa datan:', err.message);
  process.exitCode = 1;
}
await mongoose.disconnect();