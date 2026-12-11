// socket.io från föreläsning 9: köket ringer i klockan.
// io skapas här och kopplas till http-servern i server.js med io.attach(server).
// Då kan andra filer, som uploadController, importera io och skicka till alla.
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { logger } from './logger.js';

export const io = new Server();

// Körs en gång per anslutning, före 'connection'.
// Token är valfri: utan token chattar man som Gäst. En ogiltig token stoppas.
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    socket.data.username = 'Gäst';
    return next();
  }

  try {
    const user = jwt.verify(token, process.env.JWT_SECRET);
    socket.data.username = user.username;
    next();
  } catch {
    next(new Error('Ogiltig token')); // klienten får 'connect_error'
  }
});

io.on('connection', (socket) => {
  logger.info(`Ansluten: ${socket.id} (${socket.data.username})`);

  socket.on('chatMessage', (text) => {
    // Lita aldrig på klienten, inte heller här
    if (typeof text !== 'string') return;
    const clean = text.trim().slice(0, 500);
    if (clean === '') return;

    // Till alla anslutna, även avsändaren
    io.emit('chatMessage', { from: socket.data.username, text: clean, time: Date.now() });
  });

  socket.on('disconnect', () => logger.info(`Borta: ${socket.id}`));
});
