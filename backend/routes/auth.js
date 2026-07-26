const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const storage = require('../data/storage');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

// Register first admin if no users exist; else only admins can create users
router.post('/register', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'name, email, password, role are required' });
  }
  const users = storage.getUsers();
  const userExists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (userExists) return res.status(409).json({ message: 'Email already registered' });

  const isFirstUser = users.length === 0;
  if (!isFirstUser && !['admin'].includes(req.user?.role)) {
    return res.status(403).json({ message: 'Only admin can create users' });
  }
  const finalRole = isFirstUser ? 'admin' : role; // first user forced to admin
  const passwordHash = bcrypt.hashSync(password, 10);
  const user = {
    id: require('uuid').v4(),
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: finalRole,
    created_at: new Date().toISOString()
  };
  users.push(user);
  storage.saveUsers(users);
  res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const users = storage.getUsers();
  const user = users.find(u => u.email === (email || '').toLowerCase());
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });
  const ok = bcrypt.compareSync(password || '', user.passwordHash);
  if (!ok) return res.status(401).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

module.exports = { router, JWT_SECRET };

