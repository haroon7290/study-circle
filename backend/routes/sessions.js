const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../auth');

const router = express.Router();

// Get upcoming sessions for user's groups
router.get('/upcoming', authenticateToken, (req, res) => {
  const query = `
    SELECT s.*, g.name as group_name, u.name as creator_name
    FROM sessions s
    JOIN groups g ON s.group_id = g.id
    JOIN users u ON s.created_by = u.id
    JOIN group_members gm ON g.id = gm.group_id
    WHERE gm.user_id = ? AND gm.status = 'approved'
    AND s.session_date > datetime('now')
    ORDER BY s.session_date ASC
  `;

  db.all(query, [req.user.id], (err, sessions) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ sessions });
  });
});

// Create new session
router.post('/', authenticateToken, (req, res) => {
  const { group_id, title, description, session_date, duration, location } = req.body;

  if (!group_id || !title || !session_date) {
    return res.status(400).json({ error: 'Group ID, title, and session date are required' });
  }

  // Verify user is member of the group
  db.get(
    'SELECT * FROM group_members WHERE group_id = ? AND user_id = ? AND status = "approved"',
    [group_id, req.user.id],
    (err, membership) => {
      if (err || !membership) {
        return res.status(403).json({ error: 'Not a member of this group' });
      }

      db.run(
        `INSERT INTO sessions (group_id, title, description, session_date, duration, location, created_by) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [group_id, title, description, session_date, duration, location, req.user.id],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Database error' });
          }

          res.json({ 
            session: {
              id: this.lastID,
              group_id,
              title,
              description,
              session_date,
              duration,
              location,
              created_by: req.user.id
            } 
          });
        }
      );
    }
  );
});

module.exports = router;