const express = require('express');
const { db } = require('../database');
const { requireAuth, parseJsonArray } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const rows = await db
      .prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC, id DESC')
      .all(req.user.id);

    const enriched = [];
    for (const app of rows) {
      let opportunity = null;
      if (app.application_type === 'internship') {
        const row = await db.prepare('SELECT * FROM internships WHERE id = ?').get(app.opportunity_id);
        if (row) opportunity = { ...row, skills: parseJsonArray(row.skills) };
      } else {
        const row = await db.prepare('SELECT * FROM freelance_projects WHERE id = ?').get(app.opportunity_id);
        if (row) opportunity = { ...row, skills: parseJsonArray(row.skills) };
      }
      enriched.push({ ...app, opportunity });
    }

    res.json({ applications: enriched });
  } catch (err) {
    console.error('Applications list error:', err);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { opportunity_id, application_type, proposal = '', bid_amount = '', estimated_timeline = '' } = req.body;

    if (!opportunity_id || !['internship', 'freelance'].includes(application_type)) {
      return res.status(400).json({ error: 'Valid opportunity_id and application_type are required.' });
    }

    let oppTitle = '';
    if (application_type === 'internship') {
      const opp = await db.prepare('SELECT id, title, company, status FROM internships WHERE id = ?').get(opportunity_id);
      if (!opp) return res.status(404).json({ error: 'Internship not found.' });
      if (opp.status === 'expired') return res.status(400).json({ error: 'This internship has expired.' });
      oppTitle = `${opp.title} at ${opp.company}`;
    } else {
      const opp = await db.prepare('SELECT id, title, client, status FROM freelance_projects WHERE id = ?').get(opportunity_id);
      if (!opp) return res.status(404).json({ error: 'Freelance project not found.' });
      if (opp.status === 'expired') return res.status(400).json({ error: 'This freelance project has expired.' });
      if (!proposal.trim()) {
        return res.status(400).json({ error: 'Please include a proposal explaining your approach.' });
      }
      oppTitle = `${opp.title} (${opp.client})`;
    }

    const existing = await db
      .prepare('SELECT id, status FROM applications WHERE user_id = ? AND opportunity_id = ? AND application_type = ?')
      .get(req.user.id, opportunity_id, application_type);

    if (existing && existing.status !== 'Withdrawn') {
      return res.status(409).json({ error: 'You have already applied to this opportunity.' });
    }

    let appId;
    if (existing && existing.status === 'Withdrawn') {
      await db.prepare(`
        UPDATE applications
        SET proposal = ?, bid_amount = ?, estimated_timeline = ?, status = 'Applied', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(proposal.trim(), String(bid_amount).trim(), String(estimated_timeline).trim(), existing.id);
      appId = existing.id;
    } else {
      const result = await db
        .prepare(`
          INSERT INTO applications (user_id, opportunity_id, application_type, proposal, bid_amount, estimated_timeline, status)
          VALUES (?, ?, ?, ?, ?, ?, 'Applied')
        `)
        .run(req.user.id, opportunity_id, application_type, proposal.trim(), String(bid_amount).trim(), String(estimated_timeline).trim());
      appId = result.lastInsertRowid;
    }

    await db.prepare(`
      INSERT INTO notifications (user_id, title, message, type, link)
      VALUES (?, ?, ?, 'status', '/applications.html')
    `).run(
      req.user.id,
      application_type === 'internship' ? 'Application Submitted' : 'Proposal Submitted',
      `Your ${application_type === 'internship' ? 'application' : 'freelance proposal'} for "${oppTitle}" has been submitted.`
    );

    const created = await db.prepare('SELECT * FROM applications WHERE id = ?').get(appId);
    res.status(201).json({ application: created });
  } catch (err) {
    console.error('Create application error:', err);
    res.status(500).json({ error: 'Failed to submit application.' });
  }
});

router.patch('/:id/withdraw', requireAuth, async (req, res) => {
  try {
    const app = await db.prepare('SELECT * FROM applications WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!app) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    if (['Selected', 'Rejected', 'Withdrawn'].includes(app.status)) {
      return res.status(400).json({ error: `Cannot withdraw an application with status "${app.status}".` });
    }

    await db.prepare("UPDATE applications SET status = 'Withdrawn', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(app.id);
    res.json({ message: 'Application withdrawn.', id: app.id, status: 'Withdrawn' });
  } catch (err) {
    console.error('Withdraw error:', err);
    res.status(500).json({ error: 'Failed to withdraw application.' });
  }
});

module.exports = router;
