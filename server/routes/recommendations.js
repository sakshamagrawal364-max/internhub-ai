const express = require('express');
const { db } = require('../database');
const { requireAuth, parseJsonArray } = require('../middleware/auth');
const { calculateMatch } = require('../aiMatcher');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const internships = await db.prepare("SELECT * FROM internships WHERE status = 'active'").all();
    const projects = await db.prepare("SELECT * FROM freelance_projects WHERE status = 'active'").all();

    const bookmarkedInternships = new Set(
      (await db.prepare("SELECT opportunity_id FROM bookmarks WHERE user_id = ? AND opportunity_type = 'internship'").all(req.user.id))
        .map((r) => r.opportunity_id)
    );
    const bookmarkedFreelance = new Set(
      (await db.prepare("SELECT opportunity_id FROM bookmarks WHERE user_id = ? AND opportunity_type = 'freelance'").all(req.user.id))
        .map((r) => r.opportunity_id)
    );

    const matchedInternships = internships
      .map((row) => {
        const parsed = { ...row, skills: parseJsonArray(row.skills), is_demo: Boolean(row.is_demo), is_paid: Boolean(row.is_paid) };
        return {
          ...parsed,
          opportunity_type: 'internship',
          is_bookmarked: bookmarkedInternships.has(row.id),
          aiMatch: calculateMatch(req.user, parsed, 'internship')
        };
      })
      .sort((a, b) => b.aiMatch.score - a.aiMatch.score);

    const matchedFreelance = projects
      .map((row) => {
        const parsed = { ...row, skills: parseJsonArray(row.skills), is_demo: Boolean(row.is_demo) };
        return {
          ...parsed,
          opportunity_type: 'freelance',
          is_bookmarked: bookmarkedFreelance.has(row.id),
          aiMatch: calculateMatch(req.user, parsed, 'freelance')
        };
      })
      .sort((a, b) => b.aiMatch.score - a.aiMatch.score);

    const combined = [...matchedInternships, ...matchedFreelance].sort(
      (a, b) => b.aiMatch.score - a.aiMatch.score
    );

    res.json({
      internships: matchedInternships,
      freelance: matchedFreelance,
      topRecommendations: combined.slice(0, 8),
      engineInfo: {
        mode: 'local-deterministic',
        weights: { skills: '60%', interests: '20%', experienceLevel: '20%' }
      }
    });
  } catch (err) {
    console.error('Recommendations error:', err);
    res.status(500).json({ error: 'Failed to generate AI recommendations.' });
  }
});

module.exports = router;
