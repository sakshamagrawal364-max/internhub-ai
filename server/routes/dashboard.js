const express = require('express');
const { db } = require('../database');
const { requireAuth, parseJsonArray } = require('../middleware/auth');
const { calculateMatch, calculateProfileCompletion } = require('../aiMatcher');

const router = express.Router();

router.get('/stats', async (req, res) => {
  try {
    const internshipsCount = Number((await db.prepare("SELECT COUNT(*) AS c FROM internships WHERE status = 'active'").get()).c);
    const freelanceCount = Number((await db.prepare("SELECT COUNT(*) AS c FROM freelance_projects WHERE status = 'active'").get()).c);
    const studentsCount = Number((await db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get()).c);
    const applicationsCount = Number((await db.prepare('SELECT COUNT(*) AS c FROM applications').get()).c);

    res.json({
      internshipsCount,
      freelanceCount,
      studentsCount,
      applicationsCount
    });
  } catch (err) {
    console.error('Public stats error:', err);
    res.status(500).json({ error: 'Failed to load stats.' });
  }
});

router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const internships = await db.prepare("SELECT * FROM internships WHERE status = 'active'").all();
    const freelance = await db.prepare("SELECT * FROM freelance_projects WHERE status = 'active'").all();

    const matchedInternships = internships.map((r) => ({
      ...r,
      skills: parseJsonArray(r.skills),
      opportunity_type: 'internship',
      aiMatch: calculateMatch(req.user, r, 'internship')
    }));

    const matchedFreelance = freelance.map((r) => ({
      ...r,
      skills: parseJsonArray(r.skills),
      opportunity_type: 'freelance',
      aiMatch: calculateMatch(req.user, r, 'freelance')
    }));

    const topRecommendations = [...matchedInternships, ...matchedFreelance]
      .sort((a, b) => b.aiMatch.score - a.aiMatch.score)
      .slice(0, 6);

    const savedInternshipsCount = Number(
      (await db.prepare("SELECT COUNT(*) AS c FROM bookmarks WHERE user_id = ? AND opportunity_type = 'internship'").get(req.user.id)).c
    );
    const savedFreelanceCount = Number(
      (await db.prepare("SELECT COUNT(*) AS c FROM bookmarks WHERE user_id = ? AND opportunity_type = 'freelance'").get(req.user.id)).c
    );

    const rawRecentApps = await db
      .prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT 10')
      .all(req.user.id);

    const recentApps = [];
    for (const app of rawRecentApps) {
      const opp =
        app.application_type === 'internship'
          ? await db.prepare('SELECT id, title, company, location, stipend FROM internships WHERE id = ?').get(app.opportunity_id)
          : await db.prepare('SELECT id, title, client, budget, duration FROM freelance_projects WHERE id = ?').get(app.opportunity_id);
      recentApps.push({ ...app, opportunity: opp || null });
    }

    const recentlyViewedRows = await db
      .prepare('SELECT * FROM recently_viewed WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 6')
      .all(req.user.id);

    const recentlyViewed = [];
    for (const rv of recentlyViewedRows) {
      if (rv.opportunity_type === 'internship') {
        const opp = await db.prepare('SELECT id, title, company, location, stipend, work_mode FROM internships WHERE id = ?').get(rv.opportunity_id);
        if (opp) recentlyViewed.push({ ...opp, opportunity_type: 'internship', viewed_at: rv.viewed_at });
      } else {
        const opp = await db.prepare('SELECT id, title, client, budget, category FROM freelance_projects WHERE id = ?').get(rv.opportunity_id);
        if (opp) recentlyViewed.push({ ...opp, opportunity_type: 'freelance', viewed_at: rv.viewed_at });
      }
    }

    const unreadNotifications = Number(
      (await db.prepare('SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id)).c
    );

    res.json({
      profileCompletion: calculateProfileCompletion(req.user),
      stats: {
        savedInternships: savedInternshipsCount,
        savedFreelance: savedFreelanceCount,
        applicationsSubmitted: recentApps.filter((a) => a.status !== 'Withdrawn').length,
        unreadNotifications
      },
      topRecommendations,
      recentApplications: recentApps,
      recentlyViewed
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard data.' });
  }
});

module.exports = router;
