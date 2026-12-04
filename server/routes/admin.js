const express = require('express');
const { db } = require('../database');
const { requireAuth, requireAdmin, parseJsonArray } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth, requireAdmin);

function normalizeSkills(skills) {
  if (Array.isArray(skills)) return JSON.stringify(skills.map((s) => String(s).trim()).filter(Boolean));
  if (typeof skills === 'string') {
    return JSON.stringify(skills.split(',').map((s) => s.trim()).filter(Boolean));
  }
  return '[]';
}

router.get('/overview', async (req, res) => {
  try {
    const internships = (await db.prepare('SELECT * FROM internships ORDER BY id DESC').all()).map((r) => ({
      ...r,
      skills: parseJsonArray(r.skills),
      is_paid: Boolean(r.is_paid),
      is_demo: Boolean(r.is_demo)
    }));

    const freelance = (await db.prepare('SELECT * FROM freelance_projects ORDER BY id DESC').all()).map((r) => ({
      ...r,
      skills: parseJsonArray(r.skills),
      is_demo: Boolean(r.is_demo)
    }));

    const users = (
      await db
        .prepare('SELECT id, name, email, college, course, graduation_year, skills, experience_level, role, created_at FROM users ORDER BY id DESC')
        .all()
    ).map((u) => ({ ...u, skills: parseJsonArray(u.skills) }));

    const rawApps = await db
      .prepare(`
        SELECT a.*, u.name AS user_name, u.email AS user_email
        FROM applications a
        JOIN users u ON u.id = a.user_id
        ORDER BY a.created_at DESC, a.id DESC
      `)
      .all();

    const applications = [];
    for (const app of rawApps) {
      const opp =
        app.application_type === 'internship'
          ? await db.prepare('SELECT title, company AS org FROM internships WHERE id = ?').get(app.opportunity_id)
          : await db.prepare('SELECT title, client AS org FROM freelance_projects WHERE id = ?').get(app.opportunity_id);
      applications.push({
        ...app,
        opportunity_title: opp ? opp.title : 'Deleted listing',
        opportunity_org: opp ? opp.org : ''
      });
    }

    res.json({
      counts: {
        internships: internships.length,
        activeInternships: internships.filter((i) => i.status === 'active').length,
        freelance: freelance.length,
        users: users.length,
        applications: applications.length
      },
      internships,
      freelance,
      users,
      applications
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

router.post('/internships', async (req, res) => {
  try {
    const {
      company,
      title,
      description,
      domain,
      skills,
      location,
      work_mode = 'Remote',
      is_paid = true,
      stipend = '$500/mo',
      stipend_amount = 500,
      duration = '3 Months',
      duration_months = 3,
      experience_level = 'Beginner',
      deadline
    } = req.body;

    if (!company || !title || !description || !domain || !location || !deadline) {
      return res.status(400).json({ error: 'Company, title, description, domain, location, and deadline are required.' });
    }

    const initials =
      company
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('') || 'IH';

    const result = await db
      .prepare(`
        INSERT INTO internships (
          company, title, description, domain, skills, location, work_mode,
          is_paid, stipend, stipend_amount, duration, duration_months,
          experience_level, deadline, logo_initials, logo_color, is_demo, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '#6366f1', 0, 'active')
      `)
      .run(
        company.trim(),
        title.trim(),
        description.trim(),
        domain.trim(),
        normalizeSkills(skills),
        location.trim(),
        work_mode,
        is_paid ? 1 : 0,
        stipend.trim(),
        Number(stipend_amount) || 0,
        duration.trim(),
        Number(duration_months) || 3,
        experience_level,
        deadline,
        initials
      );

    const created = await db.prepare('SELECT * FROM internships WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ internship: { ...created, skills: parseJsonArray(created.skills) } });
  } catch (err) {
    console.error('Admin create internship error:', err);
    res.status(500).json({ error: 'Failed to create internship.' });
  }
});

router.put('/internships/:id', async (req, res) => {
  try {
    const existing = await db.prepare('SELECT * FROM internships WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Internship not found.' });

    const {
      company = existing.company,
      title = existing.title,
      description = existing.description,
      domain = existing.domain,
      skills,
      location = existing.location,
      work_mode = existing.work_mode,
      is_paid = Boolean(existing.is_paid),
      stipend = existing.stipend,
      stipend_amount = existing.stipend_amount,
      duration = existing.duration,
      duration_months = existing.duration_months,
      experience_level = existing.experience_level,
      deadline = existing.deadline,
      status = existing.status
    } = req.body;

    await db.prepare(`
      UPDATE internships SET
        company = ?, title = ?, description = ?, domain = ?, skills = ?,
        location = ?, work_mode = ?, is_paid = ?, stipend = ?, stipend_amount = ?,
        duration = ?, duration_months = ?, experience_level = ?, deadline = ?, status = ?
      WHERE id = ?
    `).run(
      company,
      title,
      description,
      domain,
      skills !== undefined ? normalizeSkills(skills) : existing.skills,
      location,
      work_mode,
      is_paid ? 1 : 0,
      stipend,
      Number(stipend_amount) || 0,
      duration,
      Number(duration_months) || 3,
      experience_level,
      deadline,
      status,
      req.params.id
    );

    const updated = await db.prepare('SELECT * FROM internships WHERE id = ?').get(req.params.id);
    res.json({ internship: { ...updated, skills: parseJsonArray(updated.skills) } });
  } catch (err) {
    console.error('Admin update internship error:', err);
    res.status(500).json({ error: 'Failed to update internship.' });
  }
});

router.delete('/internships/:id', async (req, res) => {
  try {
    const info = await db.prepare('DELETE FROM internships WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Internship not found.' });
    res.json({ message: 'Internship deleted.' });
  } catch (err) {
    console.error('Admin delete internship error:', err);
    res.status(500).json({ error: 'Failed to delete internship.' });
  }
});

router.post('/freelance', async (req, res) => {
  try {
    const {
      title,
      client,
      description,
      category,
      skills,
      budget = '$400',
      budget_amount = 400,
      duration = '2 Weeks',
      experience_level = 'Beginner'
    } = req.body;

    if (!title || !client || !description || !category) {
      return res.status(400).json({ error: 'Title, client, description, and category are required.' });
    }

    const postedDate = new Date().toISOString().slice(0, 10);
    const result = await db
      .prepare(`
        INSERT INTO freelance_projects (
          title, client, description, category, skills, budget, budget_amount,
          duration, experience_level, posted_date, is_demo, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'active')
      `)
      .run(
        title.trim(),
        client.trim(),
        description.trim(),
        category.trim(),
        normalizeSkills(skills),
        budget.trim(),
        Number(budget_amount) || 0,
        duration.trim(),
        experience_level,
        postedDate
      );

    const created = await db.prepare('SELECT * FROM freelance_projects WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ project: { ...created, skills: parseJsonArray(created.skills) } });
  } catch (err) {
    console.error('Admin create freelance error:', err);
    res.status(500).json({ error: 'Failed to create freelance project.' });
  }
});

router.put('/freelance/:id', async (req, res) => {
  try {
    const existing = await db.prepare('SELECT * FROM freelance_projects WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Freelance project not found.' });

    const {
      title = existing.title,
      client = existing.client,
      description = existing.description,
      category = existing.category,
      skills,
      budget = existing.budget,
      budget_amount = existing.budget_amount,
      duration = existing.duration,
      experience_level = existing.experience_level,
      status = existing.status
    } = req.body;

    await db.prepare(`
      UPDATE freelance_projects SET
        title = ?, client = ?, description = ?, category = ?, skills = ?,
        budget = ?, budget_amount = ?, duration = ?, experience_level = ?, status = ?
      WHERE id = ?
    `).run(
      title,
      client,
      description,
      category,
      skills !== undefined ? normalizeSkills(skills) : existing.skills,
      budget,
      Number(budget_amount) || 0,
      duration,
      experience_level,
      status,
      req.params.id
    );

    const updated = await db.prepare('SELECT * FROM freelance_projects WHERE id = ?').get(req.params.id);
    res.json({ project: { ...updated, skills: parseJsonArray(updated.skills) } });
  } catch (err) {
    console.error('Admin update freelance error:', err);
    res.status(500).json({ error: 'Failed to update freelance project.' });
  }
});

router.delete('/freelance/:id', async (req, res) => {
  try {
    const info = await db.prepare('DELETE FROM freelance_projects WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Freelance project not found.' });
    res.json({ message: 'Freelance project deleted.' });
  } catch (err) {
    console.error('Admin delete freelance error:', err);
    res.status(500).json({ error: 'Failed to delete freelance project.' });
  }
});

router.patch('/applications/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const app = await db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id);
    if (!app) return res.status(404).json({ error: 'Application not found.' });

    await db.prepare('UPDATE applications SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, app.id);

    const opp =
      app.application_type === 'internship'
        ? await db.prepare('SELECT title FROM internships WHERE id = ?').get(app.opportunity_id)
        : await db.prepare('SELECT title FROM freelance_projects WHERE id = ?').get(app.opportunity_id);

    await db.prepare(`
      INSERT INTO notifications (user_id, title, message, type, link)
      VALUES (?, ?, ?, 'status', '/applications.html')
    `).run(
      app.user_id,
      `Application Status: ${status}`,
      `Your ${app.application_type} application for "${opp ? opp.title : 'Opportunity'}" was updated to ${status}.`
    );

    res.json({ id: app.id, status });
  } catch (err) {
    console.error('Admin status update error:', err);
    res.status(500).json({ error: 'Failed to update application status.' });
  }
});

router.post('/expire-past-due', async (req, res) => {
  try {
    const info = await db
      .prepare("UPDATE internships SET status = 'expired' WHERE deadline < CURRENT_DATE AND status = 'active'")
      .run();
    res.json({ expiredCount: info.changes });
  } catch (err) {
    console.error('Expire past due error:', err);
    res.status(500).json({ error: 'Failed to expire past-due listings.' });
  }
});

module.exports = router;
