/**
 * INTERNHUB AI - Freelance Project Finder & Proposal Submission
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.InternHub.initPage('freelance');

  const grid = document.getElementById('freelance-grid');
  const countEl = document.getElementById('freelance-count');
  const modal = document.getElementById('proposal-modal');
  const closeModal = document.getElementById('close-proposal-modal');
  const proposalForm = document.getElementById('freelance-proposal-form');

  const filters = {
    q: document.getElementById('free-q'),
    category: document.getElementById('free-category'),
    experience_level: document.getElementById('free-experience'),
    min_budget: document.getElementById('free-min-budget'),
    sort: document.getElementById('free-sort')
  };

  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('q')) filters.q.value = urlParams.get('q');
  const highlightId = urlParams.get('highlight');

  let currentProjects = [];

  async function loadProjects() {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, el]) => {
      if (el && el.value && el.value !== 'all') params.set(k, el.value.trim());
    });

    try {
      const data = await window.InternHub.api(`/api/freelance?${params.toString()}`);
      currentProjects = data.projects || [];
      renderProjects(currentProjects);

      if (highlightId) {
        const target = currentProjects.find((p) => String(p.id) === String(highlightId));
        if (target) openProposalModal(target);
      }
    } catch (err) {
      grid.innerHTML = `<div class="glass-card" style="padding:24px;">Error: ${window.InternHub.escapeHtml(err.message)}</div>`;
    }
  }

  function renderProjects(projects) {
    const { escapeHtml } = window.InternHub;
    countEl.textContent = `${projects.length} freelance project${projects.length === 1 ? '' : 's'} found`;

    if (!projects.length) {
      grid.innerHTML = `
        <div class="glass-card" style="padding:36px;text-align:center;grid-column:1/-1;">
          <h3>No matching freelance projects</h3>
          <p class="opp-org" style="margin-top:8px;">Try selecting another category or clearing your filters.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = projects
      .map((item) => {
        const matchedSet = new Set((item.aiMatch?.matchedSkills || []).map((s) => s.toLowerCase()));
        return `
        <article class="glass-card glass-card-hover opp-card">
          <div class="opp-card-header">
            <div>
              <span class="badge badge-blue" style="margin-bottom:8px;">${escapeHtml(item.category)}</span>
              <h3 class="opp-title">${escapeHtml(item.title)}</h3>
              <p class="opp-org">Client: ${escapeHtml(item.client)}</p>
            </div>
            <button class="btn-icon ${item.is_bookmarked ? 'active' : ''}" data-bookmark-id="${item.id}" title="${item.is_bookmarked ? 'Remove bookmark' : 'Save project'}">
              ★
            </button>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="badge badge-green">Budget: ${escapeHtml(item.budget)}</span>
            <span class="badge">${escapeHtml(item.experience_level)}</span>
            ${item.aiMatch ? `<span class="ai-match-badge">AI Match: ${item.aiMatch.score}%</span>` : ''}
          </div>

          <div class="opp-meta">
            <span>⏱ Duration: ${escapeHtml(item.duration)}</span>
            <span>📅 Posted: ${escapeHtml(item.posted_date)}</span>
          </div>

          <p class="opp-desc">${escapeHtml(item.description)}</p>

          <div class="opp-skills">
            ${item.skills.map((s) => `<span class="skill-chip ${matchedSet.has(s.toLowerCase()) ? 'matched' : ''}">${escapeHtml(s)}</span>`).join('')}
          </div>

          ${
            item.aiMatch
              ? `<div class="opp-ai-reason">${escapeHtml(item.aiMatch.explanation)}</div>`
              : ''
          }

          <div class="opp-footer">
            <span class="badge badge-demo">Demo Listing</span>
            <button class="btn ${item.is_applied ? 'btn-secondary' : 'btn-primary'} btn-sm" data-propose-id="${item.id}">
              ${item.is_applied ? 'Proposal Sent ✓' : 'Submit Proposal'}
            </button>
          </div>
        </article>
      `;
      })
      .join('');

    grid.querySelectorAll('[data-bookmark-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.InternHub.toggleBookmark(Number(btn.dataset.bookmarkId), 'freelance', btn);
      });
    });

    grid.querySelectorAll('[data-propose-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.proposeId);
        try {
          const detail = await window.InternHub.api(`/api/freelance/${id}`);
          openProposalModal(detail.project);
        } catch {
          const found = currentProjects.find((p) => p.id === id);
          if (found) openProposalModal(found);
        }
      });
    });
  }

  function openProposalModal(project) {
    document.getElementById('prop-opp-id').value = project.id;
    document.getElementById('prop-title').textContent = project.title;
    document.getElementById('prop-client').textContent = `Client: ${project.client} • ${project.category} • Budget: ${project.budget}`;
    document.getElementById('prop-desc').textContent = project.description;
    document.getElementById('prop-bid').value = project.budget;
    document.getElementById('prop-timeline').value = project.duration;

    const submitBtn = document.getElementById('prop-submit-btn');
    if (project.is_applied) {
      submitBtn.textContent = 'Proposal Already Submitted';
      submitBtn.disabled = true;
    } else {
      submitBtn.textContent = 'Submit Proposal';
      submitBtn.disabled = false;
    }

    modal.classList.add('open');
  }

  if (closeModal) {
    closeModal.addEventListener('click', () => modal.classList.remove('open'));
  }

  if (proposalForm) {
    proposalForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!user) {
        window.InternHub.showToast('Please log in to submit a proposal.', 'error');
        setTimeout(() => (window.location.href = '/login.html'), 900);
        return;
      }

      const payload = {
        opportunity_id: Number(document.getElementById('prop-opp-id').value),
        application_type: 'freelance',
        proposal: document.getElementById('prop-text').value.trim(),
        bid_amount: document.getElementById('prop-bid').value.trim(),
        estimated_timeline: document.getElementById('prop-timeline').value.trim()
      };

      try {
        await window.InternHub.api('/api/applications', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        window.InternHub.showToast('Freelance proposal submitted!', 'success');
        modal.classList.remove('open');
        document.getElementById('prop-text').value = '';
        await loadProjects();
      } catch (err) {
        window.InternHub.showToast(err.message, 'error');
      }
    });
  }

  Object.values(filters).forEach((el) => {
    if (!el) return;
    const evt = el.tagName === 'INPUT' ? 'input' : 'change';
    el.addEventListener(evt, () => {
      clearTimeout(el._timer);
      el._timer = setTimeout(loadProjects, el.tagName === 'INPUT' ? 250 : 0);
    });
  });

  const resetBtn = document.getElementById('free-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      filters.q.value = '';
      filters.category.value = 'all';
      filters.experience_level.value = 'all';
      filters.min_budget.value = '';
      filters.sort.value = 'latest';
      loadProjects();
    });
  }

  loadProjects();
});
