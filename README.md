# INTERNHUB AI

**Tagline:** *Your Skills. Your Opportunities. Your Future.*

INTERNHUB AI is a full-stack, AI-powered internship and freelance opportunity platform built for students and beginners using HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and SQLite.

> **Demo Data Notice:** All seeded internships and freelance projects are clearly labeled as `(Demo)` / `Demo Listing` for demonstration purposes.

---

## Tech Stack
- **Frontend:** HTML5, CSS3 (Glassmorphism + Dark Navy SaaS Theme), Vanilla JavaScript (ES6+)
- **Backend:** Node.js, Express.js, `express-session`, `bcryptjs`
- **Database:** SQLite (`better-sqlite3`) with persistent session storage
- **AI Matching:** Transparent local deterministic skill-matching engine (60% skill overlap, 20% domain/interest alignment, 20% experience level fit)

---

## Setup & Running Locally

### 1. Extract the ZIP
```bash
unzip INTERNHUB_AI_COMPLETE_PROJECT.zip
cd internhub-ai
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (optional; defaults work out of the box):
```bash
cp .env.example .env
```

### 4. Initialize / Seed Database (Automatic on Start)
You can also run the seed script manually:
```bash
npm run seed
```

### 5. Start the Backend Server
```bash
npm start
```
The application will run at **http://localhost:3000**.

---

## Demo Accounts
- **Student:** `student@internhub.ai` / `Student123!`
- **Admin:** `admin@internhub.ai` / `Admin123!`

---

## Features
1. **Modern SaaS Landing Page:** Hero search bar (keyword, location, internship/freelance), live platform stats, popular skills, featured opportunities.
2. **Authentication & Profiles:** Registration, login, logout, bcrypt password hashing, SQLite-backed sessions, editable student profile with completion meter.
3. **Internship Discovery:** 16+ demo listings with search, domain, location, work mode (Remote/Hybrid/On-site), paid/unpaid, minimum stipend, duration, experience level filters, and sorting (Latest, Highest Stipend, Most Relevant).
4. **Freelance Project Finder:** 16+ demo projects across 8 categories with proposal submission modal (proposal text, bid amount, timeline).
5. **AI Opportunity Matching:** Transparent match score (`AI Match: XX%`) with matched skill highlighting and explanation.
6. **Student Dashboard:** Sidebar navigation, KPI cards, AI recommendations, saved opportunities, application tracker, recently viewed opportunities, and security settings.
7. **Bookmark & Notification Systems:** Persistent bookmarks (no duplicates) and in-app notification bell with unread count.
8. **Admin Control Center:** Protected admin routes to add/expire/delete internships & freelance projects, view users, and update application statuses (auto-notifies students).
