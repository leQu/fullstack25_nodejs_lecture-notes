// Klienten: menyn, inloggning, chatten och bilderna.
// Allt som kommer från servern sätts med textContent, aldrig innerHTML (XSS, föreläsning 6).

const menuList = document.getElementById('menu');
const who = document.getElementById('who');
const loginForm = document.getElementById('login-form');
const loginStatus = document.getElementById('login-status');
const logoutButton = document.getElementById('logout-button');
const chatForm = document.getElementById('chat-form');
const messageInput = document.getElementById('message-input');
const messages = document.getElementById('messages');
const uploadForm = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const uploadStatus = document.getElementById('upload-status');
const gallery = document.getElementById('gallery');

// ---------- Menyn ----------
async function loadMenu() {
  try {
    const response = await fetch('/dishes');
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const dishes = await response.json();

    menuList.replaceChildren(
      ...dishes.map((dish) => {
        const item = document.createElement('li');
        item.textContent = `${dish.name}: ${dish.price} kr (${dish.category})`;
        return item;
      }),
    );
    if (dishes.length === 0) menuList.textContent = 'Menyn är tom. Kör npm run seed.';
  } catch (err) {
    menuList.textContent = `Kunde inte hämta menyn: ${err.message}`;
  }
}

// ---------- Inloggning ----------
// Token sparas i localStorage så att den finns kvar om sidan laddas om
function getToken() {
  return localStorage.getItem('token');
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault(); // ladda inte om sidan
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;

  const response = await fetch('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const body = await response.json();

  if (!response.ok) {
    loginStatus.textContent = body.error ?? 'Kunde inte logga in';
    return;
  }
  localStorage.setItem('token', body.token);
  loginStatus.textContent = 'Inloggad.';
  connectChat(); // anslut igen, nu med token
});

logoutButton.addEventListener('click', () => {
  localStorage.removeItem('token');
  loginStatus.textContent = 'Utloggad.';
  connectChat();
});

// ---------- Chatten ----------
let socket = null;

// Ansluter till samma server som sidan kom från. Token skickas i handskakningen.
function connectChat() {
  if (socket) socket.disconnect();
  const token = getToken();
  // forceNew: en helt ny anslutning, så att den nya token används
  socket = io({ auth: token ? { token } : {}, forceNew: true });

  socket.on('connect', () => {
    who.textContent = token ? 'Du är inloggad och chattar med ditt namn.' : 'Du är inte inloggad: du chattar som Gäst.';
  });

  // Ogiltig eller gammal token (de gäller en timme): släng den och chatta som Gäst
  socket.on('connect_error', (err) => {
    if (err.message === 'Ogiltig token') {
      localStorage.removeItem('token');
      loginStatus.textContent = 'Inloggningen har gått ut. Logga in igen.';
      connectChat();
    }
  });

  socket.on('chatMessage', (message) => {
    const item = document.createElement('li');
    const time = new Date(message.time).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
    item.textContent = `${time} ${message.from}: ${message.text}`; // text, inte HTML
    messages.append(item);
  });

  socket.on('newImage', ({ url }) => {
    const image = document.createElement('img');
    image.src = url;
    image.alt = 'Ny bild från köket';
    gallery.prepend(image);
  });
}

chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (messageInput.value.trim() === '') return;
  socket.emit('chatMessage', messageInput.value);
  messageInput.value = '';
});

// ---------- Uppladdning ----------
uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  // FormData blir multipart/form-data. Sätt INTE Content-Type själv:
  // webbläsaren lägger till boundary åt oss.
  const formData = new FormData();
  formData.append('file', fileInput.files[0]);

  const token = getToken();
  const response = await fetch('/upload', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });
  const body = await response.json();

  // Själva bilden kommer till alla, även oss, via 'newImage'
  uploadStatus.textContent = response.ok ? 'Uppladdad!' : `${response.status}: ${body.error}`;
  if (response.ok) uploadForm.reset();
});

loadMenu();
connectChat();
