const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../auth');

const router = express.Router();

// Get all groups with search and filter
router.get('/', authenticateToken, (req, res) => {
  const { search, department, is_public } = req.query;
  let query = `
    SELECT g.*, u.name as creator_name, 
           COUNT(gm.user_id) as member_count
    FROM groups g 
    LEFT JOIN users u ON g.creator_id = u.id 
    LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.status = 'approved'
    WHERE 1=1
  `;
  let params = [];

  if (search) {
    query += ` AND (g.name LIKE ? OR g.course_name LIKE ? OR g.course_code LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (department) {
    query += ` AND g.department = ?`;
    params.push(department);
  }

  if (is_public !== undefined) {
    query += ` AND g.is_public = ?`;
    params.push(is_public === 'true' ? 1 : 0);
  }

  query += ` GROUP BY g.id ORDER BY g.created_at DESC`;

  db.all(query, params, (err, groups) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ groups });
  });
});

// Get user's groups
router.get('/my-groups', authenticateToken, (req, res) => {
  const query = `
    SELECT g.*, gm.status, u.name as creator_name
    FROM groups g
    JOIN group_members gm ON g.id = gm.group_id
    JOIN users u ON g.creator_id = u.id
    WHERE gm.user_id = ?
    ORDER BY g.created_at DESC
  `;

  db.all(query, [req.user.id], (err, groups) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ groups });
  });
});

// Create new group
router.post('/', authenticateToken, (req, res) => {
  const { name, course_name, course_code, description, max_capacity, is_public, meeting_schedule, meeting_location } = req.body;

  if (!name || !course_name) {
    return res.status(400).json({ error: 'Group name and course name are required' });
  }

  db.run(
    `INSERT INTO groups (name, course_name, course_code, description, max_capacity, is_public, meeting_schedule, meeting_location, creator_id) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, course_name, course_code, description, max_capacity, is_public ? 1 : 0, meeting_schedule, meeting_location, req.user.id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      // Auto-join creator to the group
      db.run(
        'INSERT INTO group_members (group_id, user_id, status) VALUES (?, ?, ?)',
        [this.lastID, req.user.id, 'approved'],
        (err) => {
          if (err) {
            console.error('Error adding creator to group:', err);
          }

          res.json({ 
            group: {
              id: this.lastID,
              name,
              course_name,
              course_code,
              description,
              max_capacity,
              is_public: is_public ? 1 : 0,
              meeting_schedule,
              meeting_location,
              creator_id: req.user.id
            } 
          });
        }
      );
    }
  );
});

// Join group
router.post('/:id/join', authenticateToken, (req, res) => {
  const groupId = req.params.id;

  // Check if group exists and get details
  db.get(
    'SELECT * FROM groups WHERE id = ?',
    [groupId],
    (err, group) => {
      if (err || !group) {
        return res.status(404).json({ error: 'Group not found' });
      }

      // Check if user is already a member
      db.get(
        'SELECT * FROM group_members WHERE group_id = ? AND user_id = ?',
        [groupId, req.user.id],
        (err, existingMember) => {
          if (existingMember) {
            return res.status(400).json({ error: 'Already a member of this group' });
          }

          // Check current member count
          db.get(
            'SELECT COUNT(*) as count FROM group_members WHERE group_id = ? AND status = "approved"',
            [groupId],
            (err, result) => {
              if (result.count >= group.max_capacity) {
                return res.status(400).json({ error: 'Group is full' });
              }

              // Add member with appropriate status
              const status = group.is_public ? 'approved' : 'pending';
              
              db.run(
                'INSERT INTO group_members (group_id, user_id, status) VALUES (?, ?, ?)',
                [groupId, req.user.id, status],
                function(err) {
                  if (err) {
                    return res.status(500).json({ error: 'Database error' });
                  }

                  res.json({ 
                    message: group.is_public ? 'Successfully joined group' : 'Join request sent',
                    status 
                  });
                }
              );
            }
          );
        }
      );
    }
  );
});

module.exports = router;