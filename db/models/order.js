import mongoose from "mongoose";
const orderSchema = new mongoose.Schema({
     dishId: { type: mongoose.ObjectId, ref: 'Dish', required: true },
     quantity: { type: Number, required: true, min: 1, max: 20 },
     table: { type: Number, required: true, min: 1 },
},
{timestamps: true});
export const Order = mongoose.model('Order',orderSchema);