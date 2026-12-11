import express from 'express';
import * as authentication from '../middleware/authentication.js';
import { authorize } from '../middleware/authorization.js';
import { upload } from '../middleware/upload.js';
import { uploadImage } from '../controllers/uploadController.js';

const router = express.Router();

// Bara inloggad personal får ladda upp. Inloggningen kontrolleras FÖRE multer,
// så att en fil från någon utan behörighet aldrig hamnar på disken.
router.post('/', authentication.byPassword, authorize('update'), upload.single('file'), uploadImage); // POST /upload

export default router;
