/**
 * INTERNHUB AI - Homepage Search, Stats, Featured Opportunities & Popular Skills
 */

document.addEventListener('DOMContentLoaded', async () => {
  await window.InternHub.initPage('home');

  const searchForm = document.getElementById('hero-search-form');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('hero-q').value.trim();
      const location = document.getElementById('hero-location').value.trim();
      const type = document.getElementById('hero-type').value;

      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (location) params.set('location', location);

      const target = type === 'freelance' ? '/freelance.html' : '/internships.html';
      window.location.href = `${target}${params.toString() ? `?${params.toString()}` : ''}`;
    });
  }

  // Popular skills click -> navigate to internships search with skill keyword
  document.querySelectorAll('.popular-skill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const skill = btn.dataset.skill;
      window.location.href = `/internships.html?q=${encodeURIComponent(skill)}`;
    });
  });

  // Load live platform stats
  try {
    const stats = await window.InternHub.api('/api/stats');
    const setStat = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setStat('stat-internships', `${stats.internshipsCount}+`);
    setStat('stat-freelance', `${stats.freelanceCount}+`);
    setStat('stat-students', `${stats.studentsCount}+`);
    setStat('stat-applications', `${stats.applicationsCount}+`);
  } catch {
    // Keep defaults if offline
  }

  // Load featured opportunities (3 internships + 3 freelance projects)
  const featuredContainer = document.getElementById('featured-opportunities-grid');
  if (featuredContainer) {
    try {
      const [internData, freeData] = await Promise.all([
        window.InternHub.api('/api/internships?sort=highest_stipend'),
        window.InternHub.api('/api/freelance?sort=highest_budget')
      ]);

      const { escapeHtml } = window.InternHub;
      const featuredInterns = (internData.internships || []).slice(0, 3);
      const featuredFree = (freeData.projects || []).slice(0, 3);

      const cards = [
        ...featuredInterns.map(
          (item) => `
          <div class="glass-card glass-card-hover opp-card">
            <div class="opp-card-header">
              <div class="opp-company-wrap">
                <div class="company-avatar" style="background:${escapeHtml(item.logo_color)}">${escapeHtml(item.logo_initials)}</div>
                <div>
                  <h3 class="opp-title">${escapeHtml(item.title)}</h3>
                  <p class="opp-org">${escapeHtml(item.company)}</p>
                </div>
              </div>
              <span class="badge">Internship</span>
            </div>
            <div class="opp-meta">
              <span>${escapeHtml(item.location)} (${escapeHtml(item.work_mode)})</span>
              <span>${escapeHtml(item.stipend)}</span>
              <span>${escapeHtml(item.duration)}</span>
            </div>
            <p class="opp-desc">${escapeHtml(item.description)}</p>
            <div class="opp-skills">
              ${item.skills.slice(0, 4).map((s) => `<span class="skill-chip">${escapeHtml(s)}</span>`).join('')}
            </div>
            <div class="opp-footer">
              <span class="badge badge-demo">Demo Listing</span>
              <a href="/internships.html?highlight=${item.id}" class="btn btn-primary btn-sm">Apply Now</a>
            </div>
          </div>
        `
        ),
        ...featuredFree.map(
          (item) => `
          <div class="glass-card glass-card-hover opp-card">
            <div class="opp-card-header">
              <div>
                <span class="badge badge-blue" style="margin-bottom:8px;">Freelance • ${escapeHtml(item.category)}</span>
                <h3 class="opp-title">${escapeHtml(item.title)}</h3>
                <p class="opp-org">Client: ${escapeHtml(item.client)}</p>
              </div>
            </div>
            <div class="opp-meta">
              <span>Budget: ${escapeHtml(item.budget)}</span>
              <span>${escapeHtml(item.duration)}</span>
              <span>${escapeHtml(item.experience_level)}</span>
            </div>
            <p class="opp-desc">${escapeHtml(item.description)}</p>
            <div class="opp-skills">
              ${item.skills.slice(0, 4).map((s) => `<span class="skill-chip">${escapeHtml(s)}</span>`).join('')}
            </div>
            <div class="opp-footer">
              <span class="badge badge-demo">Demo Listing</span>
              <a href="/freelance.html?highlight=${item.id}" class="btn btn-secondary btn-sm">Submit Proposal</a>
            </div>
          </div>
        `
        )
      ];

      featuredContainer.innerHTML = cards.join('');
    } catch (err) {
      featuredContainer.innerHTML = `<p class="opp-org">Unable to load featured opportunities: ${window.InternHub.escapeHtml(err.message)}</p>`;
    }
  }
});
