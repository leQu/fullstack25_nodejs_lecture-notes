import express from 'express';
import * as authentication from '../middleware/authentication.js';
import { authorize } from '../middleware/authorization.js';
import { validateCredentials, validateNewUser } from '../middleware/validation.js';
import { registerUser, loginUser, getUser, getAllUsers, updateUser } from '../controllers/authController.js';

const router = express.Router();

router.post('/register', validateCredentials, validateNewUser, registerUser); // POST /register
router.post('/login', validateCredentials, loginUser);                          // POST /login
router.get('/user', authentication.byPassword, getUser);                        // GET  /user (den inloggade)

router.get('/users', authentication.byPassword, authorize('readAll'), getAllUsers);        // GET  /users
router.post('/update/:id', authentication.byPassword, authorize('update'), updateUser);    // POST /update/:id

export default router;
