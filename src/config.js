// Miljövariabler som appen inte kan köra utan.
// server.js importerar den här filen först, så ett glömt värde syns direkt vid start
// i stället för som ett konstigt fel senare, till exempel 500 vid första inloggningen.
const REQUIRED = ['MONGODB_URL', 'JWT_SECRET', 'API_KEY'];

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  throw new Error(
    `Saknar miljövariabler: ${missing.join(', ')}. Lägg till dem i .env eller under Environment hos Render.`,
  );
}
