import mongoose from 'mongoose';

import { Dish } from './models/dish.js';
import { User } from './models/user.js';
import { Order } from './models/order.js';
//Koppla upp mot adressen i .env, och om den saknas,använd Själva adressen står kvar
await mongoose.connect(process.env.MONGODB_URL ?? 'mongodb://127.0.0.1:27017/restaurang');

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
  return Dish.findByIdAndUpdate(id, dish, { new: true, runValidators: true });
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
  return User.findByIdAndUpdate(id, user, { new: true, runValidators: true }).select('-password')
}
export async function createOrder(order) {
  return Order.create(order)
}
export async function readOrders(){
  return Order.find();
}
export async function readOrder(id){
  return Order.findById(id);
}