const express = require('express');
const { db } = require('../database');
const { requireAuth, parseJsonArray } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const rows = await db
      .prepare('SELECT * FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC, id DESC')
      .all(req.user.id);

    const internships = [];
    const freelance = [];

    for (const bm of rows) {
      if (bm.opportunity_type === 'internship') {
        const opp = await db.prepare('SELECT * FROM internships WHERE id = ?').get(bm.opportunity_id);
        if (opp) {
          internships.push({
            ...opp,
            skills: parseJsonArray(opp.skills),
            is_paid: Boolean(opp.is_paid),
            is_demo: Boolean(opp.is_demo),
            is_bookmarked: true,
            bookmark_id: bm.id
          });
        }
      } else {
        const opp = await db.prepare('SELECT * FROM freelance_projects WHERE id = ?').get(bm.opportunity_id);
        if (opp) {
          freelance.push({
            ...opp,
            skills: parseJsonArray(opp.skills),
            is_demo: Boolean(opp.is_demo),
            is_bookmarked: true,
            bookmark_id: bm.id
          });
        }
      }
    }

    res.json({ internships, freelance, total: internships.length + freelance.length });
  } catch (err) {
    console.error('Bookmarks list error:', err);
    res.status(500).json({ error: 'Failed to load saved opportunities.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { opportunity_id, opportunity_type } = req.body;
    if (!opportunity_id || !['internship', 'freelance'].includes(opportunity_type)) {
      return res.status(400).json({ error: 'Valid opportunity_id and opportunity_type are required.' });
    }

    const existing = await db
      .prepare('SELECT id FROM bookmarks WHERE user_id = ? AND opportunity_id = ? AND opportunity_type = ?')
      .get(req.user.id, opportunity_id, opportunity_type);

    if (existing) {
      await db.prepare('DELETE FROM bookmarks WHERE id = ?').run(existing.id);
      return res.json({ bookmarked: false, message: 'Removed from saved opportunities.' });
    }

    const table = opportunity_type === 'internship' ? 'internships' : 'freelance_projects';
    const opp = await db.prepare(`SELECT id FROM ${table} WHERE id = ?`).get(opportunity_id);
    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    await db.prepare('INSERT INTO bookmarks (user_id, opportunity_id, opportunity_type) VALUES (?, ?, ?)')
      .run(req.user.id, opportunity_id, opportunity_type);

    res.status(201).json({ bookmarked: true, message: 'Saved to your bookmarks.' });
  } catch (err) {
    console.error('Bookmark toggle error:', err);
    res.status(500).json({ error: 'Failed to update bookmark.' });
  }
});

router.delete('/:type/:opportunityId', requireAuth, async (req, res) => {
  try {
    const { type, opportunityId } = req.params;
    if (!['internship', 'freelance'].includes(type)) {
      return res.status(400).json({ error: 'Invalid opportunity type.' });
    }

    await db.prepare('DELETE FROM bookmarks WHERE user_id = ? AND opportunity_id = ? AND opportunity_type = ?')
      .run(req.user.id, opportunityId, type);

    res.json({ bookmarked: false, message: 'Bookmark removed.' });
  } catch (err) {
    console.error('Delete bookmark error:', err);
    res.status(500).json({ error: 'Failed to remove bookmark.' });
  }
});

module.exports = router;
