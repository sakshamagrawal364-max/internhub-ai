/**
 * INTERNHUB AI - Internship Discovery, Filtering, Sorting & Applications
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.InternHub.initPage('internships');

  const grid = document.getElementById('internships-grid');
  const countEl = document.getElementById('internships-count');
  const modal = document.getElementById('apply-modal');
  const modalClose = document.getElementById('close-apply-modal');
  const applyForm = document.getElementById('internship-apply-form');

  const filters = {
    q: document.getElementById('filter-q'),
    domain: document.getElementById('filter-domain'),
    location: document.getElementById('filter-location'),
    work_mode: document.getElementById('filter-work-mode'),
    paid: document.getElementById('filter-paid'),
    min_stipend: document.getElementById('filter-min-stipend'),
    duration: document.getElementById('filter-duration'),
    experience_level: document.getElementById('filter-experience'),
    sort: document.getElementById('filter-sort')
  };

  // Pre-fill from URL query params
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('q')) filters.q.value = urlParams.get('q');
  if (urlParams.get('location')) filters.location.value = urlParams.get('location');
  const highlightId = urlParams.get('highlight');

  let currentInternships = [];

  async function loadInternships() {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, el]) => {
      if (el && el.value && el.value !== 'all') {
        params.set(key, el.value.trim());
      }
    });

    try {
      const data = await window.InternHub.api(`/api/internships?${params.toString()}`);
      currentInternships = data.internships || [];
      renderInternships(currentInternships);

      if (highlightId) {
        const target = currentInternships.find((i) => String(i.id) === String(highlightId));
        if (target) openApplyModal(target);
      }
    } catch (err) {
      grid.innerHTML = `<div class="glass-card" style="padding:24px;">Error: ${window.InternHub.escapeHtml(err.message)}</div>`;
    }
  }

  function renderInternships(items) {
    const { escapeHtml } = window.InternHub;
    countEl.textContent = `${items.length} internship${items.length === 1 ? '' : 's'} found`;

    if (!items.length) {
      grid.innerHTML = `
        <div class="glass-card" style="padding:36px;text-align:center;grid-column:1/-1;">
          <h3>No matching internships found</h3>
          <p class="opp-org" style="margin-top:8px;">Try clearing some filters or searching for another skill.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = items
      .map((item) => {
        const matchedSet = new Set((item.aiMatch?.matchedSkills || []).map((s) => s.toLowerCase()));
        return `
        <article class="glass-card glass-card-hover opp-card">
          <div class="opp-card-header">
            <div class="opp-company-wrap">
              <div class="company-avatar" style="background:${escapeHtml(item.logo_color)}">${escapeHtml(item.logo_initials)}</div>
              <div>
                <h3 class="opp-title">${escapeHtml(item.title)}</h3>
                <p class="opp-org">${escapeHtml(item.company)}</p>
              </div>
            </div>
            <button class="btn-icon ${item.is_bookmarked ? 'active' : ''}" data-bookmark-id="${item.id}" title="${item.is_bookmarked ? 'Remove bookmark' : 'Save internship'}">
              ★
            </button>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="badge">${escapeHtml(item.domain)}</span>
            <span class="badge badge-blue">${escapeHtml(item.work_mode)}</span>
            <span class="badge ${item.is_paid ? 'badge-green' : 'badge-amber'}">${item.is_paid ? 'Paid' : 'Unpaid'}</span>
            ${item.aiMatch ? `<span class="ai-match-badge">AI Match: ${item.aiMatch.score}%</span>` : ''}
          </div>

          <div class="opp-meta">
            <span>📍 ${escapeHtml(item.location)}</span>
            <span>💰 ${escapeHtml(item.stipend)}</span>
            <span>⏱ ${escapeHtml(item.duration)}</span>
            <span>📅 Deadline: ${escapeHtml(item.deadline)}</span>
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
            <button class="btn ${item.is_applied ? 'btn-secondary' : 'btn-primary'} btn-sm" data-apply-id="${item.id}">
              ${item.is_applied ? 'Applied ✓' : 'View & Apply'}
            </button>
          </div>
        </article>
      `;
      })
      .join('');

    grid.querySelectorAll('[data-bookmark-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.InternHub.toggleBookmark(Number(btn.dataset.bookmarkId), 'internship', btn);
      });
    });

    grid.querySelectorAll('[data-apply-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.applyId);
        // Fetch detail endpoint so it records in recently_viewed
        try {
          const detail = await window.InternHub.api(`/api/internships/${id}`);
          openApplyModal(detail.internship);
        } catch {
          const found = currentInternships.find((i) => i.id === id);
          if (found) openApplyModal(found);
        }
      });
    });
  }

  function openApplyModal(item) {
    document.getElementById('modal-opp-id').value = item.id;
    document.getElementById('modal-opp-title').textContent = item.title;
    document.getElementById('modal-opp-org').textContent = `${item.company} • ${item.location} (${item.work_mode}) • ${item.stipend}`;
    document.getElementById('modal-opp-desc').textContent = item.description;
    document.getElementById('modal-opp-meta').textContent = `Duration: ${item.duration} | Level: ${item.experience_level} | Deadline: ${item.deadline}`;

    const submitBtn = document.getElementById('modal-apply-submit');
    if (item.is_applied) {
      submitBtn.textContent = 'Already Applied';
      submitBtn.disabled = true;
    } else {
      submitBtn.textContent = 'Submit Application';
      submitBtn.disabled = false;
    }
    modal.classList.add('open');
  }

  if (modalClose) {
    modalClose.addEventListener('click', () => modal.classList.remove('open'));
  }

  if (applyForm) {
    applyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!user) {
        window.InternHub.showToast('Please log in to apply.', 'error');
        setTimeout(() => (window.location.href = '/login.html'), 900);
        return;
      }

      const oppId = Number(document.getElementById('modal-opp-id').value);
      const proposal = document.getElementById('modal-cover-note').value.trim();

      try {
        await window.InternHub.api('/api/applications', {
          method: 'POST',
          body: JSON.stringify({
            opportunity_id: oppId,
            application_type: 'internship',
            proposal
          })
        });
        window.InternHub.showToast('Application submitted successfully!', 'success');
        modal.classList.remove('open');
        document.getElementById('modal-cover-note').value = '';
        await loadInternships();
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
      el._timer = setTimeout(loadInternships, el.tagName === 'INPUT' ? 250 : 0);
    });
  });

  const resetBtn = document.getElementById('reset-filters-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      filters.q.value = '';
      filters.domain.value = 'all';
      filters.location.value = '';
      filters.work_mode.value = 'all';
      filters.paid.value = 'all';
      filters.min_stipend.value = '';
      filters.duration.value = 'all';
      filters.experience_level.value = 'all';
      filters.sort.value = 'latest';
      loadInternships();
    });
  }

  loadInternships();
});
