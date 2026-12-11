import { io } from '../realtime.js';

// POST /upload – en bild i fältet "file"
export function uploadImage(req, res) {
  // Fel fältnamn eller ingen fil: req.file är undefined
  if (!req.file) {
    return res.status(400).json({ error: 'Ingen fil skickades i fältet file' });
  }

  const url = `/uploads/${req.file.filename}`;
  io.emit('newImage', { url }); // alla anslutna får veta
  res.status(201).json({ url }); // den som laddade upp får svar
}
