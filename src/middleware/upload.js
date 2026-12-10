// multer från föreläsning 9: tar emot filer som skickas med multipart/form-data
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { httpError } from '../utils/httpError.js';

export const uploadsDir = path.join(import.meta.dirname, '..', '..', 'uploads');

// Tillåtna typer, och vilken filändelse de får
const IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const storage = multer.diskStorage({
  destination: uploadsDir, // en sträng: multer skapar mappen själv
  filename: (req, file, cb) => {
    // Vårt eget namn. originalname används aldrig: det kan innehålla ../, .html eller å, ä, ö.
    cb(null, `${randomUUID()}${IMAGE_TYPES[file.mimetype]}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // max 5 MB
  fileFilter: (req, file, cb) => {
    if (!(file.mimetype in IMAGE_TYPES)) {
      return cb(httpError(400, 'Bara JPG och PNG är tillåtna')); // stoppa uppladdningen
    }
    cb(null, true); // släpp igenom
  },
});
