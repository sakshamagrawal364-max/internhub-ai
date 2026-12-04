const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../database');
const { requireAuth, sanitizeUser } = require('../middleware/auth');
const { calculateProfileCompletion } = require('../aiMatcher');

const router = express.Router();

function normalizeTagList(input) {
  if (Array.isArray(input)) {
    return input.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

router.post('/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      college,
      course,
      graduation_year,
      skills,
      interests,
      experience_level
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Full name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const parsedSkills = normalizeTagList(skills);
    const parsedInterests = normalizeTagList(interests);
    const validLevels = ['Beginner', 'Intermediate', 'Advanced'];
    const expLevel = validLevels.includes(experience_level) ? experience_level : 'Beginner';

    const result = await db
      .prepare(`
        INSERT INTO users (
          name, email, password_hash, college, course, graduation_year,
          skills, interests, experience_level, role
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'student')
      `)
      .run(
        String(name).trim(),
        normalizedEmail,
        passwordHash,
        String(college || '').trim(),
        String(course || '').trim(),
        Number(graduation_year) || 2027,
        JSON.stringify(parsedSkills),
        JSON.stringify(parsedInterests),
        expLevel
      );

    const userId = result.lastInsertRowid;

    await db.prepare(`
      INSERT INTO notifications (user_id, title, message, type, link)
      VALUES (?, ?, ?, 'match', '/dashboard.html')
    `).run(
      userId,
      'Welcome to INTERNHUB AI',
      `Your profile is active! Our AI Skill Matcher has ranked opportunities based on your ${parsedSkills.length} skill(s).`
    );

    req.session.userId = userId;
    const userRow = await db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    const user = sanitizeUser(userRow);

    res.status(201).json({
      user,
      profileCompletion: calculateProfileCompletion(user)
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to register account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const userRow = await db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
    if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    req.session.userId = userRow.id;
    const user = sanitizeUser(userRow);
    res.json({
      user,
      profileCompletion: calculateProfileCompletion(user)
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to log out.' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out successfully.' });
  });
});

router.get('/me', async (req, res) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.json({ user: null });
    }
    const userRow = await db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.userId);
    if (!userRow) {
      return res.json({ user: null });
    }
    const user = sanitizeUser(userRow);
    res.json({
      user,
      profileCompletion: calculateProfileCompletion(user)
    });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Failed to load session.' });
  }
});

router.put('/profile', requireAuth, async (req, res) => {
  try {
    const {
      name,
      college,
      course,
      graduation_year,
      skills,
      interests,
      experience_level,
      bio,
      portfolio_url
    } = req.body;

    const validLevels = ['Beginner', 'Intermediate', 'Advanced'];
    const expLevel = validLevels.includes(experience_level)
      ? experience_level
      : req.user.experience_level;

    const updatedSkills = skills !== undefined ? normalizeTagList(skills) : req.user.skills;
    const updatedInterests = interests !== undefined ? normalizeTagList(interests) : req.user.interests;

    await db.prepare(`
      UPDATE users SET
        name = ?,
        college = ?,
        course = ?,
        graduation_year = ?,
        skills = ?,
        interests = ?,
        experience_level = ?,
        bio = ?,
        portfolio_url = ?
      WHERE id = ?
    `).run(
      name ? String(name).trim() : req.user.name,
      college !== undefined ? String(college).trim() : req.user.college,
      course !== undefined ? String(course).trim() : req.user.course,
      graduation_year ? Number(graduation_year) : req.user.graduation_year,
      JSON.stringify(updatedSkills),
      JSON.stringify(updatedInterests),
      expLevel,
      bio !== undefined ? String(bio).trim() : req.user.bio,
      portfolio_url !== undefined ? String(portfolio_url).trim() : req.user.portfolio_url,
      req.user.id
    );

    const updatedRow = await db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    const user = sanitizeUser(updatedRow);
    res.json({
      user,
      profileCompletion: calculateProfileCompletion(user)
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

router.put('/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!bcrypt.compareSync(currentPassword, row.password_hash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }

    const newHash = bcrypt.hashSync(newPassword, 10);
    await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user.id);
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Password update error:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

module.exports = router;
