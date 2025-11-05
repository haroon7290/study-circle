const express = require('express');
const db = require('../database');
const { generateToken, hashPassword, comparePassword } = require('../auth');

const router = express.Router();

// Register
router.post('/register', (req, res) => {
  const { name, email, password, department, semester } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' });
  }

  const hashedPassword = hashPassword(password);

  db.run(
    `INSERT INTO users (name, email, password, department, semester) 
     VALUES (?, ?, ?, ?, ?)`,
    [name, email, hashedPassword, department, semester],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Email already exists' });
        }
        return res.status(500).json({ error: 'Database error' });
      }

      const user = {
        id: this.lastID,
        name,
        email,
        department,
        semester
      };

      const token = generateToken(user);
      res.json({ user, token });
    }
  );
});

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  db.get(
    'SELECT * FROM users WHERE email = ?',
    [email],
    (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user || !comparePassword(password, user.password)) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const userData = {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department,
        semester: user.semester
      };

      const token = generateToken(userData);
      res.json({ user: userData, token });
    }
  );
});

// Verify token
router.get('/verify', (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token required' });
  }

  const jwt = require('jsonwebtoken');
  try {
    const decoded = jwt.verify(token, 'your-secret-key-here');
    
    db.get(
      'SELECT id, name, email, department, semester FROM users WHERE id = ?',
      [decoded.id],
      (err, user) => {
        if (err || !user) {
          return res.status(404).json({ error: 'User not found' });
        }
        res.json({ user });
      }
    );
  } catch (error) {
    res.status(403).json({ error: 'Invalid token' });
  }
});

module.exports = router;