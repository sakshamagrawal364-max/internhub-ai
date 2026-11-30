require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const { db } = require('./database');
const { seedDatabase } = require('./seed');
const SQLiteSessionStore = require('./sessionStore');

const authRoutes = require('./routes/auth');
const internshipRoutes = require('./routes/internships');
const freelanceRoutes = require('./routes/freelance');
const recommendationRoutes = require('./routes/recommendations');
const applicationRoutes = require('./routes/applications');
const bookmarkRoutes = require('./routes/bookmarks');
const notificationRoutes = require('./routes/notifications');
const dashboardRoutes = require('./routes/dashboard');
const adminRoutes = require('./routes/admin');

let seededPromise = null;
function ensureSeeded() {
  if (!seededPromise) {
    seededPromise = seedDatabase();
  }
  return seededPromise;
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(async (req, res, next) => {
  try {
    await ensureSeeded();
    next();
  } catch (err) {
    next(err);
  }
});

app.use(
  session({
    store: new SQLiteSessionStore(db),
    secret: process.env.SESSION_SECRET || 'internhub_ai_dev_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    }
  })
);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/internships', internshipRoutes);
app.use('/api/freelance', freelanceRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/bookmarks', bookmarkRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api', dashboardRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'INTERNHUB AI', timestamp: new Date().toISOString() });
});

// Serve static frontend files
const rootDir = path.resolve(__dirname, '..');
app.use(express.static(rootDir, { extensions: ['html'] }));

// Fallback for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`INTERNHUB AI server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
