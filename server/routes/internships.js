const express = require('express');
const { db } = require('../database');
const { optionalAuth, parseJsonArray } = require('../middleware/auth');
const { calculateMatch } = require('../aiMatcher');

const router = express.Router();

function formatInternship(row, user = null, bookmarkedIds = new Set(), appliedIds = new Set()) {
  const item = {
    ...row,
    skills: parseJsonArray(row.skills),
    is_paid: Boolean(row.is_paid),
    is_demo: Boolean(row.is_demo),
    is_bookmarked: bookmarkedIds.has(row.id),
    is_applied: appliedIds.has(row.id)
  };
  if (user) {
    item.aiMatch = calculateMatch(user, item, 'internship');
  }
  return item;
}

router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      q = '',
      domain = '',
      location = '',
      work_mode = '',
      paid = '',
      min_stipend = '',
      max_stipend = '',
      duration = '',
      experience_level = '',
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
      conditions.push('(LOWER(title) LIKE LOWER(?) OR LOWER(company) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(skills) LIKE LOWER(?) OR LOWER(domain) LIKE LOWER(?))');
      params.push(like, like, like, like, like);
    }

    if (domain && domain !== 'all') {
      conditions.push('LOWER(domain) = LOWER(?)');
      params.push(domain);
    }

    if (location.trim()) {
      conditions.push('LOWER(location) LIKE LOWER(?)');
      params.push(`%${location.trim()}%`);
    }

    if (work_mode && work_mode !== 'all') {
      conditions.push('LOWER(work_mode) = LOWER(?)');
      params.push(work_mode);
    }

    if (paid === 'paid' || paid === '1') {
      conditions.push('is_paid = 1');
    } else if (paid === 'unpaid' || paid === '0') {
      conditions.push('is_paid = 0');
    }

    if (min_stipend !== '' && !Number.isNaN(Number(min_stipend))) {
      conditions.push('stipend_amount >= ?');
      params.push(Number(min_stipend));
    }

    if (max_stipend !== '' && !Number.isNaN(Number(max_stipend))) {
      conditions.push('stipend_amount <= ?');
      params.push(Number(max_stipend));
    }

    if (duration && duration !== 'all') {
      if (duration === '1-2') {
        conditions.push('duration_months <= 2');
      } else if (duration === '3-4') {
        conditions.push('duration_months BETWEEN 3 AND 4');
      } else if (duration === '6+') {
        conditions.push('duration_months >= 5');
      }
    }

    if (experience_level && experience_level !== 'all') {
      conditions.push('LOWER(experience_level) = LOWER(?)');
      params.push(experience_level);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let orderClause = 'ORDER BY id DESC';
    if (sort === 'highest_stipend') {
      orderClause = 'ORDER BY stipend_amount DESC, id DESC';
    }

    const rows = await db.prepare(`SELECT * FROM internships ${whereClause} ${orderClause}`).all(...params);

    const bookmarkedIds = new Set();
    const appliedIds = new Set();
    if (req.user) {
      (await db.prepare("SELECT opportunity_id FROM bookmarks WHERE user_id = ? AND opportunity_type = 'internship'").all(req.user.id))
        .forEach((b) => bookmarkedIds.add(b.opportunity_id));
      (await db.prepare("SELECT opportunity_id FROM applications WHERE user_id = ? AND application_type = 'internship' AND status != 'Withdrawn'").all(req.user.id))
        .forEach((a) => appliedIds.add(a.opportunity_id));
    }

    let items = rows.map((r) => formatInternship(r, req.user, bookmarkedIds, appliedIds));

    if (sort === 'relevant') {
      if (req.user) {
        items.sort((a, b) => (b.aiMatch?.score || 0) - (a.aiMatch?.score || 0));
      } else if (q.trim()) {
        const kw = q.trim().toLowerCase();
        items.sort((a, b) => {
          const aScore = (a.title.toLowerCase().includes(kw) ? 2 : 0) + (a.skills.join(' ').toLowerCase().includes(kw) ? 1 : 0);
          const bScore = (b.title.toLowerCase().includes(kw) ? 2 : 0) + (b.skills.join(' ').toLowerCase().includes(kw) ? 1 : 0);
          return bScore - aScore;
        });
      }
    }

    res.json({ internships: items, total: items.length });
  } catch (err) {
    console.error('Internships list error:', err);
    res.status(500).json({ error: 'Failed to load internships.' });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const row = await db.prepare('SELECT * FROM internships WHERE id = ?').get(req.params.id);
    if (!row) {
      return res.status(404).json({ error: 'Internship not found.' });
    }

    const bookmarkedIds = new Set();
    const appliedIds = new Set();
    if (req.user) {
      await db.prepare(`
        INSERT INTO recently_viewed (user_id, opportunity_id, opportunity_type, viewed_at)
        VALUES (?, ?, 'internship', CURRENT_TIMESTAMP)
        ON CONFLICT(user_id, opportunity_id, opportunity_type) DO UPDATE SET viewed_at = CURRENT_TIMESTAMP
      `).run(req.user.id, row.id);

      const bm = await db.prepare("SELECT 1 FROM bookmarks WHERE user_id = ? AND opportunity_id = ? AND opportunity_type = 'internship'").get(req.user.id, row.id);
      if (bm) bookmarkedIds.add(row.id);

      const app = await db.prepare("SELECT 1 FROM applications WHERE user_id = ? AND opportunity_id = ? AND application_type = 'internship' AND status != 'Withdrawn'").get(req.user.id, row.id);
      if (app) appliedIds.add(row.id);
    }

    res.json({ internship: formatInternship(row, req.user, bookmarkedIds, appliedIds) });
  } catch (err) {
    console.error('Internship detail error:', err);
    res.status(500).json({ error: 'Failed to load internship details.' });
  }
});

module.exports = router;
