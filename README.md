# Fullstack 25 · Node.js lecture notes

Restaurang-API:t vi byggt under kursen Fullstack 25, med allt från föreläsning 1–9:
Express, MongoDB, inloggning med JWT, roller, cache i Redis, loggar, realtidschatt med socket.io
och bilduppladdning med multer. Projektet är redo att lanseras på [Render](https://render.com)
med databasen i [MongoDB Atlas](https://www.mongodb.com/atlas).

## Kom igång lokalt

Kräver Node 22.9 eller senare (`node -v`) och Docker för databasen.

```bash
npm install
cp .env.example .env            # fyll i egna värden, se tabellen nedan

# MongoDB, och Redis om du vill ha cache
docker run -d --name restaurang-mongo -p 27017:27017 mongo:8
docker run -d --name restaurang-redis -p 6379:6379 redis:7

npm run seed                    # menyn, och användaren admin om ADMIN_PASSWORD är satt
npm run dev                     # startar servern och startar om vid ändringar
```

Öppna sedan http://localhost:3000. Där finns menyn, inloggning, chatten och bilduppladdningen.
API:et testar du med `requests.http` och VS Code-tillägget REST Client, eller med Postman.

## Miljövariabler

| Namn | Krävs | Vad |
|---|---|---|
| `MONGODB_URL` | ja | Adressen till databasen, med databasnamnet: `…/restaurang` |
| `JWT_SECRET` | ja | Lång slumpad sträng som signerar inloggningarna |
| `API_KEY` | ja | Nyckeln i headern `x-api-key` för `GET /orders/log` |
| `PORT` | nej | Lokalt 3000. Sätt den **inte** på Render, där bestämmer Render porten. |
| `REDIS_URL` | nej | Utan den körs appen utan cache |
| `ADMIN_PASSWORD` | nej | Då skapar `npm run seed` användaren `admin` med det lösenordet |
| `NODE_ENV` | nej | `production` på Render: då skrivs inga loggfiler till disken |

Saknas en variabel som krävs stoppar servern direkt med ett felmeddelande som säger vilken.
En lång slumpad sträng får du med:

```bash
node -e "console.log(crypto.randomBytes(32).toString('hex'))"
```

## Scripts

| Kommando | Vad |
|---|---|
| `npm run dev` | Startar med `--watch` och läser `.env` (filen måste finnas) |
| `npm start` | Startar utan `--watch`. Läser `.env` om den finns, annars bara miljövariablerna. Det är det Render kör. |
| `npm run seed` | Tömmer menyn och beställningarna och lägger in startmenyn. Användare rörs inte, förutom `admin`. |
| `npm run demo:…` | De fristående exemplen från föreläsning 1–3, se `demos/` |
| `npm run demo:chatt`, `demo:upload`, `demo:notiser` | Minimala lösningar på lektion 9, på http://localhost:4000 |

## Lansera på Render

Steg för steg finns i extraföreläsningen om driftsättning. Kortversionen:

1. **Atlas**: skapa ett gratis kluster, en databasanvändare och tillåt alla IP-adresser
   (Network Access → `0.0.0.0/0`, Render har ingen fast IP på gratisnivån).
   Kopiera adressen under Connect → Drivers och lägg till `/restaurang` före `?`.
2. **Fyll databasen** från din egen dator. Variabeln framför kommandot vinner över `.env`:
   ```bash
   MONGODB_URL="mongodb+srv://…/restaurang?…" ADMIN_PASSWORD="…" npm run seed
   ```
3. **Render**: logga in med GitHub och välj ett av sätten:
   - **New → Blueprint** och välj repot. `render.yaml` fyller i allt, och Render frågar efter `MONGODB_URL`.
     `JWT_SECRET` och `API_KEY` skapas automatiskt.
   - **New → Web Service** och fyll i själv: Build `npm install`, Start `npm start`, Instance Type Free,
     Health Check Path `/health`, och miljövariablerna från tabellen ovan.
4. Testa `https://<ditt-namn>.onrender.com/health`. Byt `@baseUrl` i `requests.http` för att testa resten.

Bra att veta om gratisnivån:

- Tjänsten **somnar efter 15 minuter** utan trafik. Första anropet efter det tar upp till en minut.
- **Disken töms** vid varje deploy och omstart. Uppladdade bilder och `logs/orders.log`
  (och därmed `/orders/stats`) försvinner. Det som ska finnas kvar ligger i MongoDB.
  I riktiga projekt laddar man upp bilder till molnlagring (Amazon S3, Cloudinary …).
- Loggarna syns under **Logs** i Render: allt som winston skriver till terminalen.
- Varje push till `main` blir en ny deploy.

## Projektets delar

```
fullstack25_nodejs_lecture-notes/
├── src/
│   ├── server.js              startar allt: http-server, socket.io, felhantering på processnivå
│   ├── config.js              stoppar direkt om en miljövariabel saknas
│   ├── app.js                 middleware och rutter, i rätt ordning
│   ├── realtime.js            socket.io: chatten och io som andra filer kan skicka med
│   ├── cache.js               Redis: readCache, writeCache, clearCache (valfritt)
│   ├── logger.js              winston
│   ├── roles.js               rollerna och deras rättigheter
│   ├── validation.js          kontroll av id, rätter och beställningar
│   ├── routes/                VAR: vilka URL:er som finns
│   ├── controllers/           VAD: vad som händer vid varje URL
│   ├── middleware/            inloggning, roller, validering, uppladdning, loggning, fel
│   ├── logs/orderLog.js       orderloggen med streams
│   └── utils/httpError.js     fel med en statuskod
├── db/
│   ├── db.js                  ansluter till MongoDB och har alla databasfunktioner
│   └── models/                Mongoose-scheman: Dish, Order, User
├── public/                    startsidan: index.html, app.js, style.css
├── files/meny.txt             skickas med res.sendFile
├── scripts/seed.js            återställer datan
├── demos/                     fristående exempel från föreläsning 1–3 och lösningar på lektion 9
├── render.yaml                Render Blueprint
└── requests.http              färdiga förfrågningar att testa med
```

## Endpoints

Roller: `guest` (alla som registrerar sig), `staff` och `admin`. Se `src/roles.js`.

| Metod | URL | Vem | Beskrivning | Svar |
|---|---|---|---|---|
| GET | `/health` | alla | Lever servern? | 200 |
| GET | `/dishes` | alla | Menyn. Valfria filter: `?category=main&maxPrice=200`. Cachas i 60 s. | 200, 400 |
| GET | `/dishes/:id` | alla | En rätt | 200, 400, 404 |
| POST | `/dishes` | admin | Ny rätt | 201, 400, 401, 403 |
| PATCH | `/dishes/:id` | staff, admin | Ändra en rätt | 200, 400, 401, 403, 404 |
| DELETE | `/dishes/:id` | admin | Ta bort en rätt | 204, 401, 403, 404 |
| POST | `/register` | alla | Nytt konto, blir `guest` | 201, 400, 409 |
| POST | `/login` | alla | Ger en token som gäller i en timme | 200, 400, 401 |
| GET | `/user` | inloggad | Den inloggade användaren | 200, 401 |
| GET | `/users` | admin | Alla användare | 200, 401, 403 |
| POST | `/update/:id` | staff, admin | Ändra namn eller roll på en användare | 200, 400, 401, 403, 404 |
| GET | `/orders` | staff, admin | En sida beställningar: `?page=1&limit=10` (max 50) | 200, 401, 403 |
| GET | `/orders/:id` | staff, admin | En beställning | 200, 400, 404 |
| POST | `/orders` | staff, admin | Ny beställning: `{ dishId, quantity, table }` | 201, 400 |
| GET | `/orders/stats` | staff, admin | Antal sålda per rätt, från orderloggen | 200 |
| GET | `/orders/export` | staff, admin | Alla beställningar som gzippad JSON-fil | 200 |
| GET | `/orders/log` | `x-api-key` | Orderloggen som text | 200, 401 |
| POST | `/upload` | staff, admin | En bild (JPG/PNG, max 5 MB) i fältet `file`. Skickar `newImage` till alla. | 201, 400, 401, 403, 413 |
| GET | `/uploads/:fil` | alla | De uppladdade bilderna | 200, 404 |
| GET | `/menu.txt` | alla | Menyn som textfil | 200 |

Skyddade rutter vill ha headern `Authorization: Bearer <token>` från `/login`.

**socket.io** (samma adress som API:et):

| Händelse | Riktning | Data |
|---|---|---|
| `chatMessage` | klient → server | text, max 500 tecken |
| `chatMessage` | server → alla | `{ from, text, time }` |
| `newImage` | server → alla | `{ url }` |

Token skickas i handskakningen: `io({ auth: { token } })`. Utan token chattar man som Gäst.
En ogiltig token ger `connect_error`.

## Var finns vad från föreläsningarna?

| Föreläsning | Begrepp | Var i projektet |
|---|---|---|
| 1 | npm, package.json och scripts, ES modules | `package.json`, överallt |
| 1 | Event loopen: servitören, biffen och tonfisken | `demos/01-event-loop.js` |
| 2 | Server med bara http-modulen | `demos/02-http-server.js` |
| 2 | Express, rutter, `req.params`, `req.query`, `req.body` | `src/app.js`, `src/routes/`, `src/controllers/` |
| 2 | Middleware och `next()`, ordningen, 404 och felhanterare | `src/app.js`, `src/middleware/` |
| 2 | `.env`, `--env-file`, `--watch`, `.gitignore` | `package.json`, `.env.example`, `.gitignore` |
| 3 | `async`/`await`, tre stilar, gissa ordningen | `demos/03-*.js` |
| 3 | Writable stream, readline och `for await` | `src/logs/orderLog.js` |
| 3 | `pipeline` till `res`, gzip, `res.sendFile` | `src/controllers/ordersController.js`, `GET /menu.txt` |
| 4 | MongoDB med Mongoose: schema, modell, CRUD | `db/models/`, `db/db.js` |
| 5 | REST, statuskoder, testa i Postman eller REST Client | `src/routes/`, `requests.http` |
| 6 | bcrypt, JWT, 401 och 403 | `src/controllers/authController.js`, `src/middleware/authentication.js` |
| 6 | NoSQL-injektion, XSS, Helmet | `validateCredentials`, `public/app.js` (`textContent`), `src/app.js` |
| 7 | Roller och rättigheter (RBAC), roll med `enum` | `src/roles.js`, `src/middleware/authorization.js`, `db/models/user.js` |
| 8 | Cache i Redis, och att tömma den när datan ändras | `src/cache.js`, `src/controllers/dishesController.js` |
| 8 | winston, fel på processnivå | `src/logger.js`, `src/server.js` |
| 8 | Index och pagination med gränser | `db/models/`, `listOrders` i `src/controllers/ordersController.js` |
| 9 | socket.io: `server.listen`, `io.emit`, token i handskakningen | `src/server.js`, `src/realtime.js`, `public/app.js` |
| 9 | multer: gränser, filtyper, egna filnamn, `MulterError` | `src/middleware/upload.js`, `src/middleware/errors.js` |
| 9 | Lektionens uppgifter (chatt, `/upload`, notiser) utan databas och inloggning | `demos/09-*.js` |
| Extra | Driftsättning: miljövariabler, `/health`, Render och Atlas | `src/config.js`, `render.yaml`, avsnittet ovan |

Det som inte finns här: cluster och PM2 från föreläsning 8. Render startar om processen själv,
och med flera processer skulle `io.emit` bara nå gästerna i den egna processen
(det kräver en Redis adapter, se föreläsning 9).
