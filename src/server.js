// Först: stoppa direkt om en miljövariabel saknas.
// Importer körs i ordning, så den här kontrollen sker innan databasen ens ansluts.
import './config.js';
import http from 'node:http';
import { app } from './app.js';
import { io } from './realtime.js';
import { logger } from './logger.js';

// Fel som ingen fångade (föreläsning 8). Appen är då i ett okänt läge:
// logga och avsluta, så startar Render (eller PM2) om den.
process.on('uncaughtException', (err) => {
  logger.error(`Ohanterat undantag: ${err.message}`, { stack: err.stack });
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  logger.error(`Ohanterat Promise-fel: ${reason}`);
  process.exit(1);
});

// process.env-värden är alltid text (eller undefined), så vi gör om till ett tal.
// Lokalt kommer PORT från .env. På Render sätter Render den själv.
const port = Number(process.env.PORT ?? 3000);

// socket.io behöver http-servern, inte bara app (föreläsning 9)
const server = http.createServer(app);
io.attach(server);

// server.listen, inte app.listen! Utan värdnamn lyssnar den på alla adresser,
// vilket Render kräver.
server.listen(port, () => {
  logger.info(`Restaurangen är öppen på port ${port}`);
});

// Startfel, t.ex. EADDRINUSE om porten redan används
server.on('error', (err) => {
  logger.error(`Kunde inte starta servern: ${err.message}`);
  process.exit(1);
});
