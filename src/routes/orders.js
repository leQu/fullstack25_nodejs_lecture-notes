import express from 'express';
import * as controller from '../controllers/ordersController.js';
import * as authorization from '../middleware/authentication.js';
import { authorize } from '../middleware/authorization.js';

const router = express.Router();

router.get('/', authorization.byPassword, authorize('orders'), controller.listOrders);      // GET  /orders
router.post('/', authorization.byPassword, authorize('orders'), controller.createOrder);     // POST /orders

// De fasta sökvägarna måste stå FÖRE '/:id'.
// Annars matchar '/:id' först och tror att 'stats' är ett id.
router.get('/stats', authorization.byPassword, authorize('orders'), controller.orderStats);                      // GET /orders/stats
router.get('/export', authorization.byPassword, authorize('orders'), controller.exportOrders);                 // GET /orders/export
router.get('/log', authorization.byApiKey, controller.streamOrderLog);   // GET /orders/log

router.get('/:id', authorization.byPassword, authorize('orders'), controller.getOrder);     // GET  /orders/3

export default router;
