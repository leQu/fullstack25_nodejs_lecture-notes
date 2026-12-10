import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    dishId: { type: mongoose.ObjectId, ref: 'Dish', required: true },
    quantity: { type: Number, required: true, min: 1, max: 20 },
    table: { type: Number, required: true, min: 1 },
  },
  { timestamps: true }, // createdAt och updatedAt sätts automatiskt
);

// Index (föreläsning 8): /orders sorterar på tid och id, nyast först
orderSchema.index({ createdAt: -1, _id: -1 });

export const Order = mongoose.model('Order', orderSchema);
