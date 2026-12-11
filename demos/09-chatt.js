// Lektion 9, uppgift 1: en enkel chatt i realtid. Kör: npm run demo:chatt
// Öppna http://localhost:4000 i två flikar och skriv i den ena.
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { Server } from 'socket.io';

const app = express();
const server = http.createServer(app); // socket.io behöver http-servern, inte bara Express
const io = new Server(server);

app.get('/', (req, res) => {
  res.sendFile(path.join(import.meta.dirname, '09-chatt.html'));
});

io.on('connection', (socket) => {
  console.log('En gäst kom in:', socket.id);

  socket.on('chatMessage', (text) => {
    // Lita aldrig på klienten: det måste vara en sträng med innehåll
    if (typeof text !== 'string' || text.trim() === '') return;

    // io.emit skickar till ALLA anslutna, även avsändaren
    io.emit('chatMessage', text.trim().slice(0, 500));
  });

  socket.on('disconnect', () => console.log('En gäst gick:', socket.id));
});

// server.listen, inte app.listen: annars får socket.io ingen server att haka på
server.listen(4000, () => console.log('Chatten körs på http://localhost:4000'));
