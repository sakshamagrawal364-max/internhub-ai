/**
 * INTERNHUB AI - Student Dashboard (Overview, AI Recommendations, Saved, Applications, Settings)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.InternHub.initPage('dashboard');
  if (!user) {
    window.location.href = '/login.html';
    return;
  }

  const { escapeHtml, api, showToast } = window.InternHub;

  document.getElementById('dash-welcome-name').textContent = `Welcome back, ${user.name}!`;
  document.getElementById('dash-user-meta').textContent = `${user.course || 'Student'} • ${user.college || 'University'} • ${user.experience_level} Level`;

  const sections = {
    overview: document.getElementById('section-overview'),
    recommendations: document.getElementById('section-recommendations'),
    saved: document.getElementById('section-saved'),
    applications: document.getElementById('section-applications'),
    settings: document.getElementById('section-settings')
  };

  function switchSection(name) {
    Object.entries(sections).forEach(([key, el]) => {
      if (el) el.classList.toggle('hidden', key !== name);
    });
    document.querySelectorAll('.sidebar-link[data-section]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.section === name);
    });
  }

  document.querySelectorAll('.sidebar-link[data-section]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.section;
      switchSection(target);
      if (target === 'recommendations') loadAllRecommendations();
      if (target === 'saved') loadSavedOpportunities();
      if (target === 'applications') loadApplications();
    });
  });

  async function loadDashboardOverview() {
    try {
      const data = await api('/api/dashboard');
      document.getElementById('kpi-completion').textContent = `${data.profileCompletion}%`;
      document.getElementById('completion-bar').style.width = `${data.profileCompletion}%`;
      document.getElementById('kpi-saved-internships').textContent = data.stats.savedInternships;
      document.getElementById('kpi-saved-freelance').textContent = data.stats.savedFreelance;
      document.getElementById('kpi-applications').textContent = data.stats.applicationsSubmitted;

      const recGrid = document.getElementById('overview-recommendations-grid');
      recGrid.innerHTML = data.topRecommendations
        .map((item) => window.InternHubRecommendations.renderAiMatchCard(item))
        .join('');

      const recentAppsEl = document.getElementById('overview-recent-apps');
      if (!data.recentApplications.length) {
        recentAppsEl.innerHTML = '<p class="opp-org">No applications submitted yet. Explore internships or freelance projects to get started.</p>';
      } else {
        recentAppsEl.innerHTML = `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Opportunity</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                ${data.recentApplications
                  .slice(0, 5)
                  .map(
                    (app) => `
                  <tr>
                    <td><strong>${escapeHtml(app.opportunity?.title || 'Opportunity')}</strong></td>
                    <td>${app.application_type === 'internship' ? 'Internship' : 'Freelance'}</td>
                    <td><span class="status-pill status-${app.status.replace(/\s+/g, '-')}">${escapeHtml(app.status)}</span></td>
                    <td>${escapeHtml(String(app.created_at).slice(0, 10))}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `;
      }

      const viewedEl = document.getElementById('overview-recently-viewed');
      if (!data.recentlyViewed.length) {
        viewedEl.innerHTML = '<p class="opp-org">Opportunities you open will appear here.</p>';
      } else {
        viewedEl.innerHTML = data.recentlyViewed
          .map(
            (rv) => `
          <a href="/${rv.opportunity_type === 'internship' ? 'internships' : 'freelance'}.html?highlight=${rv.id}" class="glass-card glass-card-hover" style="padding:14px 18px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <div style="font-weight:600;">${escapeHtml(rv.title)}</div>
              <div class="opp-org">${escapeHtml(rv.company || rv.client)} • ${escapeHtml(rv.stipend || rv.budget)}</div>
            </div>
            <span class="badge">${rv.opportunity_type === 'internship' ? 'Internship' : 'Freelance'}</span>
          </a>
        `
          )
          .join('');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function loadAllRecommendations() {
    const container = document.getElementById('all-recommendations-grid');
    container.innerHTML = '<p class="opp-org">Calculating transparent AI match scores...</p>';
    try {
      const data = await api('/api/recommendations');
      const combined = [...data.internships.slice(0, 6), ...data.freelance.slice(0, 6)].sort(
        (a, b) => b.aiMatch.score - a.aiMatch.score
      );
      container.innerHTML = combined.map((item) => window.InternHubRecommendations.renderAiMatchCard(item)).join('');
    } catch (err) {
      container.innerHTML = `<p class="opp-org">${escapeHtml(err.message)}</p>`;
    }
  }

  async function loadSavedOpportunities() {
    const container = document.getElementById('saved-opportunities-grid');
    try {
      const data = await api('/api/bookmarks');
      const cards = [
        ...data.internships.map((item) => ({ ...item, opportunity_type: 'internship' })),
        ...data.freelance.map((item) => ({ ...item, opportunity_type: 'freelance' }))
      ];
      if (!cards.length) {
        container.innerHTML = '<div class="glass-card" style="padding:28px;">No saved opportunities yet. Click ★ on any internship or freelance project to save it.</div>';
        return;
      }
      container.innerHTML = cards
        .map(
          (item) => `
        <div class="glass-card opp-card">
          <div class="opp-card-header">
            <div>
              <span class="badge ${item.opportunity_type === 'internship' ? '' : 'badge-blue'}" style="margin-bottom:6px;">
                ${item.opportunity_type === 'internship' ? 'Internship' : 'Freelance'}
              </span>
              <h3 class="opp-title">${escapeHtml(item.title)}</h3>
              <p class="opp-org">${escapeHtml(item.company || item.client)}</p>
            </div>
            <button class="btn btn-danger btn-sm" data-remove-bm="${item.id}" data-bm-type="${item.opportunity_type}">Remove</button>
          </div>
          <div class="opp-meta">
            <span>${escapeHtml(item.stipend || item.budget)}</span>
            <span>${escapeHtml(item.duration)}</span>
          </div>
          <div class="opp-footer">
            <span class="badge badge-demo">Demo Listing</span>
            <a href="/${item.opportunity_type === 'internship' ? 'internships' : 'freelance'}.html?highlight=${item.id}" class="btn btn-primary btn-sm">Open</a>
          </div>
        </div>
      `
        )
        .join('');

      container.querySelectorAll('[data-remove-bm]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await api(`/api/bookmarks/${btn.dataset.bmType}/${btn.dataset.removeBm}`, { method: 'DELETE' });
          showToast('Bookmark removed.', 'success');
          loadSavedOpportunities();
          loadDashboardOverview();
        });
      });
    } catch (err) {
      container.innerHTML = `<p class="opp-org">${escapeHtml(err.message)}</p>`;
    }
  }

  async function loadApplications() {
    const container = document.getElementById('dash-applications-list');
    try {
      const data = await api('/api/applications');
      if (!data.applications.length) {
        container.innerHTML = '<div class="glass-card" style="padding:28px;">You have not submitted any applications yet.</div>';
        return;
      }
      container.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Opportunity</th>
                <th>Type</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${data.applications
                .map(
                  (app) => `
                <tr>
                  <td>
                    <strong>${escapeHtml(app.opportunity?.title || 'Opportunity')}</strong>
                    <div class="opp-org">${escapeHtml(app.opportunity?.company || app.opportunity?.client || '')}</div>
                  </td>
                  <td>${app.application_type === 'internship' ? 'Internship' : 'Freelance'}</td>
                  <td><span class="status-pill status-${app.status.replace(/\s+/g, '-')}">${escapeHtml(app.status)}</span></td>
                  <td>${escapeHtml(String(app.created_at).slice(0, 10))}</td>
                  <td>
                    ${
                      ['Selected', 'Rejected', 'Withdrawn'].includes(app.status)
                        ? '<span class="opp-org">—</span>'
                        : `<button class="btn btn-danger btn-sm" data-withdraw-id="${app.id}">Withdraw</button>`
                    }
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('[data-withdraw-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await api(`/api/applications/${btn.dataset.withdrawId}/withdraw`, { method: 'PATCH' });
          showToast('Application withdrawn.', 'success');
          loadApplications();
          loadDashboardOverview();
        });
      });
    } catch (err) {
      container.innerHTML = `<p class="opp-org">${escapeHtml(err.message)}</p>`;
    }
  }

  // Settings password form
  const pwForm = document.getElementById('settings-password-form');
  if (pwForm) {
    pwForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/api/auth/password', {
          method: 'PUT',
          body: JSON.stringify({
            currentPassword: document.getElementById('set-current-pw').value,
            newPassword: document.getElementById('set-new-pw').value
          })
        });
        showToast('Password updated successfully!', 'success');
        pwForm.reset();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  loadDashboardOverview();
});
