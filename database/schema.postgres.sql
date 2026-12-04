-- INTERNHUB AI PostgreSQL / Supabase Schema

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  college TEXT DEFAULT '',
  course TEXT DEFAULT '',
  graduation_year INTEGER DEFAULT 2027,
  skills TEXT DEFAULT '[]',
  interests TEXT DEFAULT '[]',
  experience_level TEXT DEFAULT 'Beginner' CHECK(experience_level IN ('Beginner', 'Intermediate', 'Advanced')),
  bio TEXT DEFAULT '',
  portfolio_url TEXT DEFAULT '',
  role TEXT DEFAULT 'student' CHECK(role IN ('student', 'admin')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS internships (
  id SERIAL PRIMARY KEY,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  domain TEXT NOT NULL,
  skills TEXT NOT NULL DEFAULT '[]',
  location TEXT NOT NULL,
  work_mode TEXT NOT NULL CHECK(work_mode IN ('Remote', 'Hybrid', 'On-site')),
  is_paid INTEGER NOT NULL DEFAULT 1,
  stipend TEXT NOT NULL,
  stipend_amount INTEGER NOT NULL DEFAULT 0,
  duration TEXT NOT NULL,
  duration_months INTEGER NOT NULL DEFAULT 3,
  experience_level TEXT NOT NULL DEFAULT 'Beginner' CHECK(experience_level IN ('Beginner', 'Intermediate', 'Advanced')),
  deadline DATE NOT NULL,
  logo_initials TEXT DEFAULT 'IH',
  logo_color TEXT DEFAULT '#6366f1',
  is_demo INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'expired')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS freelance_projects (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  client TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  skills TEXT NOT NULL DEFAULT '[]',
  budget TEXT NOT NULL,
  budget_amount INTEGER NOT NULL DEFAULT 0,
  duration TEXT NOT NULL,
  experience_level TEXT NOT NULL DEFAULT 'Beginner' CHECK(experience_level IN ('Beginner', 'Intermediate', 'Advanced')),
  posted_date DATE NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'expired')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opportunity_id INTEGER NOT NULL,
  application_type TEXT NOT NULL CHECK(application_type IN ('internship', 'freelance')),
  proposal TEXT NOT NULL DEFAULT '',
  bid_amount TEXT DEFAULT '',
  estimated_timeline TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Applied' CHECK(status IN ('Applied', 'Under Review', 'Shortlisted', 'Interview', 'Selected', 'Rejected', 'Withdrawn')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, opportunity_id, application_type)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opportunity_id INTEGER NOT NULL,
  opportunity_type TEXT NOT NULL CHECK(opportunity_type IN ('internship', 'freelance')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, opportunity_id, opportunity_type)
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Notification',
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK(type IN ('match', 'status', 'deadline', 'freelance', 'info')),
  link TEXT DEFAULT '/dashboard.html',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS recently_viewed (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  opportunity_id INTEGER NOT NULL,
  opportunity_type TEXT NOT NULL CHECK(opportunity_type IN ('internship', 'freelance')),
  viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, opportunity_id, opportunity_type)
);

CREATE TABLE IF NOT EXISTS sessions (
  sid TEXT PRIMARY KEY,
  sess TEXT NOT NULL,
  expired INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_internships_domain ON internships(domain);
CREATE INDEX IF NOT EXISTS idx_internships_status ON internships(status);
CREATE INDEX IF NOT EXISTS idx_freelance_category ON freelance_projects(category);
CREATE INDEX IF NOT EXISTS idx_applications_user ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
