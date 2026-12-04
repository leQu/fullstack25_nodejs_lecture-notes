import express from 'express';
import * as controller from '../controllers/dishesController.js';
import * as authorization from '../middleware/authentication.js';
import { authorize } from '../middleware/authorization.js';

const router = express.Router();

// Läsa menyn: öppet för alla
router.get('/', controller.listDishes);     // GET /dishes?category=main&maxPrice=200
router.get('/:id', controller.getDish);     // GET /dishes/2

// Ändra menyn: kräver inloggning och rätt roll
router.post('/', authorization.byPassword, authorize('create'), controller.createDish);         // POST   /dishes
router.patch('/:id', authorization.byPassword, authorize('update'), controller.updateDish);     // PATCH  /dishes/2
router.delete('/:id', authorization.byPassword, authorize('delete'), controller.deleteDish);    // DELETE /dishes/2

export default router;
