// Lektion 9, uppgift 2: POST /upload tar emot en bild på högst 5 MB. Kör: npm run demo:upload
// Testa: curl -F "file=@bild.jpg" http://localhost:4000/upload
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import express from 'express';
import multer from 'multer';

const uploadsDir = path.join(import.meta.dirname, 'output', 'uploads');

// Bara vanliga bildformat. image/svg+xml släpps inte in: en SVG kan innehålla JavaScript.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir, // multer skapar mappen själv när den anges som sträng
    // Eget filnamn: användarens filnamn kan krocka eller innehålla ../
    filename: (req, file, cb) => cb(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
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

const app = express();
app.use('/uploads', express.static(uploadsDir));

// 'file' måste matcha fältnamnet i formuläret
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Ingen fil skickades (fältet ska heta file)' });
  }
  res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

// Felhanteraren fångar både multers fel (för stor fil) och vårt eget från fileFilter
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

app.listen(4000, () => console.log('Uppladdningen körs på http://localhost:4000'));
