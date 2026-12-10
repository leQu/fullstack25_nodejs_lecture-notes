import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { requestLogger } from './middleware/requestLogger.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { uploadsDir } from './middleware/upload.js';
import dishesRouter from './routes/dishes.js';
import ordersRouter from './routes/orders.js';
import authRouter from './routes/auth.js';
import uploadRouter from './routes/upload.js';

// Sökvägarna utgår från den här filen, inte från mappen där du startade node
const publicDir = path.join(import.meta.dirname, '..', 'public');
const filesDir = path.join(import.meta.dirname, '..', 'files');

export const app = express();

// 1. Middleware för alla förfrågningar. Ordningen spelar roll:
//    helmet först, så att alla svar får säkerhets-headers (föreläsning 6),
//    sedan loggern, så att även förfrågningar med trasig JSON antecknas,
//    och express.json() före rutterna, annars är req.body undefined.
app.use(helmet());
app.use(requestLogger);
app.use(express.json());

// 2. Statiska filer: startsidan (public/index.html, app.js, style.css)
//    och de uppladdade bilderna
app.use(express.static(publicDir));
app.use('/uploads', express.static(uploadsDir));

// 3. Rutterna

// Render frågar den här adressen: svarar den 200 är appen frisk
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// En hel fil till klienten: sendFile streamar den och sätter Content-Type åt oss
app.get('/menu.txt', (req, res) => {
  res.sendFile(path.join(filesDir, 'meny.txt'));
});

app.use(authRouter); // /register, /login, /user, /users, /update/:id
app.use('/dishes', dishesRouter);
app.use('/orders', ordersRouter);
app.use('/upload', uploadRouter);

// 4. Ingen rutt matchade: 404
app.use(notFound);

// 5. Felhanteraren allra sist
app.use(errorHandler);
