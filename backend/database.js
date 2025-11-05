const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'studycircle.db');
const db = new sqlite3.Database(dbPath);

// Initialize database tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    department TEXT,
    semester INTEGER,
    profile_picture TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Study groups table
  db.run(`CREATE TABLE IF NOT EXISTS groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    course_name TEXT NOT NULL,
    course_code TEXT,
    description TEXT,
    max_capacity INTEGER DEFAULT 5,
    is_public BOOLEAN DEFAULT 1,
    meeting_schedule TEXT,
    meeting_location TEXT,
    creator_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users (id)
  )`);

  // Group members table
  db.run(`CREATE TABLE IF NOT EXISTS group_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER,
    user_id INTEGER,
    status TEXT DEFAULT 'approved',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES groups (id),
    FOREIGN KEY (user_id) REFERENCES users (id),
    UNIQUE(group_id, user_id)
  )`);

  // Study sessions table
  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER,
    title TEXT NOT NULL,
    description TEXT,
    session_date DATETIME NOT NULL,
    duration INTEGER,
    location TEXT,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES groups (id),
    FOREIGN KEY (created_by) REFERENCES users (id)
  )`);

  // Session RSVPs table
  db.run(`CREATE TABLE IF NOT EXISTS session_rsvps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER,
    user_id INTEGER,
    status TEXT DEFAULT 'pending',
    FOREIGN KEY (session_id) REFERENCES sessions (id),
    FOREIGN KEY (user_id) REFERENCES users (id),
    UNIQUE(session_id, user_id)
  )`);

  // Group messages table (bonus feature)
  db.run(`CREATE TABLE IF NOT EXISTS group_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER,
    user_id INTEGER,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES groups (id),
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Insert sample users
  const insertUser = db.prepare(`INSERT OR IGNORE INTO users (name, email, password, department, semester) VALUES (?, ?, ?, ?, ?)`);
  const hashedPassword = bcrypt.hashSync('password123', 10);
  
  insertUser.run('John Smith', 'student1@university.edu', hashedPassword, 'Computer Science', 3);
  insertUser.run('Sarah Johnson', 'student2@university.edu', hashedPassword, 'Mathematics', 2);
  insertUser.run('Mike Chen', 'student3@university.edu', hashedPassword, 'Physics', 4);
  insertUser.finalize();

  // Insert sample groups after users are created
  db.get("SELECT id FROM users WHERE email = 'student1@university.edu'", (err, user) => {
    if (user) {
      const insertGroup = db.prepare(`INSERT OR IGNORE INTO groups (name, course_name, course_code, description, max_capacity, is_public, meeting_schedule, meeting_location, creator_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      
      insertGroup.run(
        'CS101 Study Group', 
        'Introduction to Programming', 
        'CS101', 
        'Weekly study sessions for CS101 students', 
        6, 
        1, 
        'Monday 2-4 PM', 
        'Library Room 201', 
        user.id
      );
      
      insertGroup.run(
        'Advanced Calculus Group', 
        'Calculus III', 
        'MATH301', 
        'Private group for advanced calculus topics', 
        4, 
        0, 
        'Wednesday 3-5 PM', 
        'Science Building Room 105', 
        user.id
      );
      
      insertGroup.finalize();
    }
  });

  console.log('Database initialized with sample data!');
});

module.exports = db;