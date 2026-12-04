const { db } = require('../database');

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  try {
    const parsed = JSON.parse(val || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    college: row.college || '',
    course: row.course || '',
    graduation_year: row.graduation_year,
    skills: parseJsonArray(row.skills),
    interests: parseJsonArray(row.interests),
    experience_level: row.experience_level || 'Beginner',
    bio: row.bio || '',
    portfolio_url: row.portfolio_url || '',
    role: row.role || 'student',
    created_at: row.created_at
  };
}

async function getUserById(id) {
  const row = await db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  return sanitizeUser(row);
}

async function optionalAuth(req, res, next) {
  try {
    if (req.session && req.session.userId) {
      const user = await getUserById(req.session.userId);
      if (user) req.user = user;
    }
    next();
  } catch (err) {
    next(err);
  }
}

async function requireAuth(req, res, next) {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const user = await getUserById(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: 'Session invalid. Please log in again.' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

module.exports = {
  parseJsonArray,
  sanitizeUser,
  getUserById,
  optionalAuth,
  requireAuth,
  requireAdmin
};
