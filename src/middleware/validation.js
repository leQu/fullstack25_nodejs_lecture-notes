import { isText } from '../validation.js';

export const validateCredentials = (req, res, next) => {
  const { username, password } = req.body ?? {};
  // isText stoppar också objekt som { "$ne": "" } (NoSQL-injektion, föreläsning 6)
  if (!isText(username) || !isText(password)) {
    return res.status(400).json({ error: 'Fyll i namn och lösenord' });
  }
  next();
};

// Använd alltid validateCredentials före validateNewUser!
// Bara kontroller här: själva hashningen görs i registerUser.
export function validateNewUser(req, res, next) {
  const { password } = req.body;

  if (password.length < 8) {
    return res.status(400).json({ error: 'Lösenordet måste vara minst 8 tecken långt' });
  }
  if (!/[A-ZÅÄÖ]/.test(password)) {
    return res.status(400).json({ error: 'Lösenordet måste innehålla minst en stor bokstav' });
  }
  if (!/[a-zåäö]/.test(password)) {
    return res.status(400).json({ error: 'Lösenordet måste innehålla minst en liten bokstav' });
  }
  if (!/\d/.test(password)) {
    return res.status(400).json({ error: 'Lösenordet måste innehålla minst en siffra' });
  }
  if (!/[^A-Za-zÅÄÖåäö\d]/.test(password)) {
    return res.status(400).json({ error: 'Lösenordet måste innehålla minst ett specialtecken' });
  }
  next();
}
