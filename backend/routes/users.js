const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../auth');

const router = express.Router();

// Get user profile
router.get('/profile', authenticateToken, (req, res) => {
  db.get(
    'SELECT id, name, email, department, semester, profile_picture FROM users WHERE id = ?',
    [req.user.id],
    (err, user) => {
      if (err || !user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user });
    }
  );
});

// Update user profile
router.put('/profile', authenticateToken, (req, res) => {
  const { name, department, semester } = req.body;

  db.run(
    'UPDATE users SET name = ?, department = ?, semester = ? WHERE id = ?',
    [name, department, semester, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      db.get(
        'SELECT id, name, email, department, semester, profile_picture FROM users WHERE id = ?',
        [req.user.id],
        (err, user) => {
          if (err || !user) {
            return res.status(404).json({ error: 'User not found' });
          }
          res.json({ user });
        }
      );
    }
  );
});

module.exports = router;