import { permissions } from '../roles.js';

export function authorize(permission) {
  return (req, res, next) => {
    // req.user finns eftersom byPassword körs före
    const allowed = permissions[req.user.role] ?? [];
    if (!allowed.includes(permission)) {
      return res.status(403).json({ error: 'Ingen behörighet' });
    }
    next(); // rollen har rättigheten: vidare till rutten
  };
}