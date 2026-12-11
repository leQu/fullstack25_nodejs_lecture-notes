import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { register, specificUser, findUser, allUsers, updateUserById } from '../../db/db.js';
import mongoose from 'mongoose';
import { isText } from '../validation.js';
import { permissions, ROLES } from '../roles.js';
import { logger } from '../logger.js';

export const registerUser = async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!isText(username) || !isText(password)) {
    return res.status(400).json({ error: 'Fyll i namn och lösenord' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const user = await register(username, hash);
    res.status(201).json({ id: user.id, username: user.username, role: user.role });
  } catch (err) {
    if (err.code === 11000){
      return res.status(409).json({error:'Användarnamnet är upptaget'})
    }
    logger.error(err.message, { stack: err.stack });
    res.status(500).json({ error: 'Kunde inte skapa ny användare' });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { username, password } = req.body ?? {};
    if (!isText(username) || !isText(password)) {
      return res.status(400).json({ error: 'Fyll i namn och lösenord' });
    }

    const user = await findUser(username);
    const loginOk = user && (await bcrypt.compare(password, user.password));

    if (!loginOk) {
      return res.status(401).json({ error: 'Kunde inte authentisera användaren' });
    }

    const payload = { id: user.id, username: user.username, role: user.role };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '1h',
    });

    res.status(200).json({ token });
  } catch (err) {
    logger.error(err.message, { stack: err.stack });
    res.status(500).json({ error: 'Kunde inte logga in användare' });
  }
};

export const getUser = async (req, res) => {
  try {
    const userData = await specificUser(req.user.id);
    res.status(200).json(userData);
  } catch (err) {
    logger.error(err.message, { stack: err.stack });
    res.status(500).json({ error: 'Kunde inte hämta användare' });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const allUserData = await allUsers();
    res.status(200).json(allUserData);
  } catch(err){
    logger.error(err.message, { stack: err.stack });
    res.status(500).json({error: 'Kunde inte hämta alla användare'})
  }
}

export const updateUser = async (req, res) => {
  try {
    const newData = { username: req.body.username, role: req.body.role };
    const userId = req.params.id;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: `Ogiltigt id: ${userId}` });
    }
    if(!isText(newData.username)){
      return res.status(400).json({error: 'Fyll i ett användarnamn'})
    }
    if (newData.role && !ROLES.includes(newData.role)) {
      return res.status(400).json({error: 'Du har sökt en saknad roll'})
    }
    const targetUser = await specificUser(userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'Användaren finns inte' });
    }
    const myLevel = ROLES.indexOf(req.user.role);
    const newLevel = ROLES.indexOf(newData.role);
    if (newData.role && newLevel >= myLevel){
      return res.status(403).json({error: 'Du har inte behörighet att ge en roll lika hög som dig eller högre'});
    } 
    const isSelf = userId === req.user.id;
    if(isSelf && newData.role){
      return res.status(403).json({error: 'Du får inte ändra din egen roll'});
    }
    const myPermissions = permissions[req.user.role];
    const targetPermissions = permissions[targetUser.role];

    const canUpdate = targetPermissions.every((permission) => {
        return myPermissions.includes(permission)
    })
    if(!canUpdate || req.user.role === targetUser.role && !isSelf){
      return res.status(403).json({error: 'You can not update this user'})
    }

    const updatedUser = await updateUserById(userId, newData)

    res.status(200).json({updatedUser})
  } catch(err){
    logger.error(err.message, { stack: err.stack });
    res.status(500).json({ error: 'Kunde inte uppdatera användaren' });
  }
}
