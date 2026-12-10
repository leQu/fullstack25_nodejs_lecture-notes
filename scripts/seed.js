// Återställer databasen till startläget: npm run seed
// Mot Atlas från din egen dator (variabeln vinner över .env):
//   MONGODB_URL="mongodb+srv://…/restaurang?…" npm run seed
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { Dish } from '../db/models/dish.js';
import { Order } from '../db/models/order.js';
import { User } from '../db/models/user.js';

const DISHES = [
  { name: 'Biff', price: 289, category: 'main' },
  { name: 'Tonfisk', price: 189, category: 'main' },
  { name: 'Pasta', price: 159, category: 'main' },
  { name: 'Toast Skagen', price: 145, category: 'starter' },
  { name: 'Chokladfondant', price: 95, category: 'dessert' },
];

if (!process.env.MONGODB_URL) {
  console.error('MONGODB_URL saknas: lägg till den i .env eller skriv den framför kommandot');
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URL);
const orderLogFile = path.join(import.meta.dirname, '..', 'logs', 'orders.log');

try {
  await Dish.deleteMany();
  await Dish.insertMany(DISHES);
  await Order.deleteMany();

  // Töm loggen. Mappen skapas av servern, men finns den inte än är det ok.
  await writeFile(orderLogFile, '').catch((err) => {
    if (err.code !== 'ENOENT') throw err;
  });
  console.log(`Klart: ${DISHES.length} rätter, inga beställningar.`);

  // En admin att testa de skyddade rutterna med. Alla som registrerar sig blir gäster,
  // så utan den här går det inte att lägga till rätter eller ladda upp bilder.
  // Användare tas aldrig bort av seed: bara admin skapas, eller får nytt lösenord.
  if (process.env.ADMIN_PASSWORD) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
    await User.findOneAndUpdate(
      { username: 'admin' },
      { password: hash, role: 'admin' },
      { upsert: true }, // skapa om den inte finns
    );
    console.log('Användaren admin har lösenordet från ADMIN_PASSWORD.');
  }
} catch (err) {
  console.error('Kunde inte återställa datan:', err.message);
  process.exitCode = 1;
}
await mongoose.disconnect();
