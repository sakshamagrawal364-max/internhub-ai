const express = require('express');
const { db } = require('../database');
const { optionalAuth, parseJsonArray } = require('../middleware/auth');
const { calculateMatch } = require('../aiMatcher');

const router = express.Router();

function formatFreelance(row, user = null, bookmarkedIds = new Set(), appliedIds = new Set()) {
  const item = {
    ...row,
    skills: parseJsonArray(row.skills),
    is_demo: Boolean(row.is_demo),
    is_bookmarked: bookmarkedIds.has(row.id),
    is_applied: appliedIds.has(row.id)
  };
  if (user) {
    item.aiMatch = calculateMatch(user, item, 'freelance');
  }
  return item;
}

router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      q = '',
      category = '',
      experience_level = '',
      min_budget = '',
      max_budget = '',
      sort = 'latest',
      include_expired = 'false'
    } = req.query;

    const conditions = [];
    const params = [];

    if (include_expired !== 'true') {
      conditions.push("status = 'active'");
    }

    if (q.trim()) {
      const like = `%${q.trim()}%`;
      conditions.push('(LOWER(title) LIKE LOWER(?) OR LOWER(client) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(skills) LIKE LOWER(?) OR LOWER(category) LIKE LOWER(?))');
      params.push(like, like, like, like, like);
    }

    if (category && category !== 'all') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(category);
    }

    if (experience_level && experience_level !== 'all') {
      conditions.push('LOWER(experience_level) = LOWER(?)');
      params.push(experience_level);
    }

    if (min_budget !== '' && !Number.isNaN(Number(min_budget))) {
      conditions.push('budget_amount >= ?');
      params.push(Number(min_budget));
    }

    if (max_budget !== '' && !Number.isNaN(Number(max_budget))) {
      conditions.push('budget_amount <= ?');
      params.push(Number(max_budget));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let orderClause = 'ORDER BY posted_date DESC, id DESC';
    if (sort === 'highest_budget') {
      orderClause = 'ORDER BY budget_amount DESC, id DESC';
    }

    const rows = await db.prepare(`SELECT * FROM freelance_projects ${whereClause} ${orderClause}`).all(...params);

    const bookmarkedIds = new Set();
    const appliedIds = new Set();
    if (req.user) {
      (await db.prepare("SELECT opportunity_id FROM bookmarks WHERE user_id = ? AND opportunity_type = 'freelance'").all(req.user.id))
        .forEach((b) => bookmarkedIds.add(b.opportunity_id));
      (await db.prepare("SELECT opportunity_id FROM applications WHERE user_id = ? AND application_type = 'freelance' AND status != 'Withdrawn'").all(req.user.id))
        .forEach((a) => appliedIds.add(a.opportunity_id));
    }

    let items = rows.map((r) => formatFreelance(r, req.user, bookmarkedIds, appliedIds));

    if (sort === 'relevant' && req.user) {
      items.sort((a, b) => (b.aiMatch?.score || 0) - (a.aiMatch?.score || 0));
    }

    res.json({ projects: items, total: items.length });
  } catch (err) {
    console.error('Freelance list error:', err);
    res.status(500).json({ error: 'Failed to load freelance projects.' });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const row = await db.prepare('SELECT * FROM freelance_projects WHERE id = ?').get(req.params.id);
    if (!row) {
      return res.status(404).json({ error: 'Freelance project not found.' });
    }

    const bookmarkedIds = new Set();
    const appliedIds = new Set();
    if (req.user) {
      await db.prepare(`
        INSERT INTO recently_viewed (user_id, opportunity_id, opportunity_type, viewed_at)
        VALUES (?, ?, 'freelance', CURRENT_TIMESTAMP)
        ON CONFLICT(user_id, opportunity_id, opportunity_type) DO UPDATE SET viewed_at = CURRENT_TIMESTAMP
      `).run(req.user.id, row.id);

      const bm = await db.prepare("SELECT 1 FROM bookmarks WHERE user_id = ? AND opportunity_id = ? AND opportunity_type = 'freelance'").get(req.user.id, row.id);
      if (bm) bookmarkedIds.add(row.id);

      const app = await db.prepare("SELECT 1 FROM applications WHERE user_id = ? AND opportunity_id = ? AND application_type = 'freelance' AND status != 'Withdrawn'").get(req.user.id, row.id);
      if (app) appliedIds.add(row.id);
    }

    res.json({ project: formatFreelance(row, req.user, bookmarkedIds, appliedIds) });
  } catch (err) {
    console.error('Freelance detail error:', err);
    res.status(500).json({ error: 'Failed to load project details.' });
  }
});

module.exports = router;
