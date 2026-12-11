import mongoose from 'mongoose';

import { Dish } from './models/dish.js';
import { User } from './models/user.js';
import { Order } from './models/order.js';
// Ingen reservadress på localhost: på en server finns ingen databas där,
// och då är ett tydligt fel direkt bättre än en timeout efter 30 sekunder.
if (!process.env.MONGODB_URL) {
  throw new Error('MONGODB_URL saknas: lägg till den i .env eller hos Render');
}
await mongoose.connect(process.env.MONGODB_URL);

export async function createDish(body) {
  return Dish.create(body);
}

export async function readDishes(filter = {}) {
  const query = {};
  if (filter.category) query.category = filter.category;
  if (filter.maxPrice !== undefined) query.price = { $lte: filter.maxPrice };
  return Dish.find(query);
}

export async function readDish(id) {
  return Dish.findById(id);
}

export async function updateDish(id, dish) {
  return Dish.findByIdAndUpdate(id, dish, { returnDocument: 'after', runValidators: true });
}

export async function deleteDish(id) {
  return Dish.findByIdAndDelete(id);
}

export async function specificUser(id) {
  return User.findById(id).select('-password');
}

export async function findUser(username) {
  return User.findOne({ username });
}

export async function allUsers(){
    return User.find().select('-password');
}

export async function register(username, password) {
  return User.create({ username, password})
}

export async function updateUserById(id, user){
  return User.findByIdAndUpdate(id, user, { returnDocument: 'after', runValidators: true }).select('-password')
}
export async function createOrder(order) {
  return Order.create(order)
}
// Alla beställningar, till exporten
export async function readOrders() {
  return Order.find();
}

// En sida beställningar, nyast först (föreläsning 8).
// _id som andra sortering ger samma ordning varje gång, även om två har samma tid.
export async function readOrderPage(page, limit) {
  return Order.find()
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
}
export async function readOrder(id){
  return Order.findById(id);
}