// Lektion 9, uppgift 3: när någon laddar upp en bild får alla anslutna en notis.
// Uppgift 2 + socket.io. Kör: npm run demo:notiser och öppna http://localhost:4000 i två flikar.
import http from 'node:http';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import multer from 'multer';
import { Server } from 'socket.io';

// --- Samma uppladdning som i 09-uppladdning.js ---
const uploadsDir = path.join(import.meta.dirname, 'output', 'uploads');
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => cb(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      const error = new Error('Bara bilder (jpeg, png, gif, webp) är tillåtna');
      error.status = 400;
      cb(error);
    }
  },
});

// --- Nytt: http-server + socket.io ---
const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get('/', (req, res) => {
  res.sendFile(path.join(import.meta.dirname, '09-notiser.html'));
});
app.use('/uploads', express.static(uploadsDir));

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Ingen fil skickades (fältet ska heta file)' });
  }
  const url = `/uploads/${req.file.filename}`;

  // Det enda nya: berätta för alla anslutna att en bild har kommit
  io.emit('newImage', { url, name: req.file.originalname });

  res.status(201).json({ url });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    return res.status(status).json({ error: err.message });
  }
  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Något gick fel' });
});

server.listen(4000, () => console.log('Notiserna körs på http://localhost:4000'));
