/**
 * INTERNHUB AI - Reusable AI Recommendation Card Renderer
 */

window.InternHubRecommendations = (() => {
  function renderAiMatchCard(item) {
    const { escapeHtml } = window.InternHub;
    const isInternship = item.opportunity_type === 'internship';
    const org = isInternship ? item.company : item.client;
    const comp = isInternship ? item.stipend : item.budget;
    const badgeLabel = isInternship ? item.work_mode : item.category;
    const targetUrl = isInternship
      ? `/internships.html?highlight=${item.id}`
      : `/freelance.html?highlight=${item.id}`;

    const matchedSet = new Set((item.aiMatch?.matchedSkills || []).map((s) => s.toLowerCase()));

    return `
      <div class="glass-card glass-card-hover opp-card">
        <div class="opp-card-header">
          <div>
            <span class="badge ${isInternship ? '' : 'badge-blue'}" style="margin-bottom:8px;">
              ${isInternship ? 'Internship' : 'Freelance'}
            </span>
            <h3 class="opp-title">${escapeHtml(item.title)}</h3>
            <p class="opp-org">${escapeHtml(org)}</p>
          </div>
          <span class="ai-match-badge">AI Match: ${item.aiMatch ? item.aiMatch.score : 80}%</span>
        </div>

        <div class="opp-meta">
          <span>${escapeHtml(badgeLabel)}</span>
          <span>${escapeHtml(comp)}</span>
          <span>${escapeHtml(item.duration)}</span>
          <span>${escapeHtml(item.experience_level)}</span>
        </div>

        <div class="opp-skills">
          ${(item.skills || [])
            .slice(0, 5)
            .map((s) => `<span class="skill-chip ${matchedSet.has(s.toLowerCase()) ? 'matched' : ''}">${escapeHtml(s)}</span>`)
            .join('')}
        </div>

        ${
          item.aiMatch
            ? `<div class="opp-ai-reason"><strong>Why it matches:</strong> ${escapeHtml(item.aiMatch.explanation)}</div>`
            : ''
        }

        <div class="opp-footer">
          <span class="badge badge-demo">Demo Listing</span>
          <a href="${targetUrl}" class="btn btn-primary btn-sm">View & Apply</a>
        </div>
      </div>
    `;
  }

  return { renderAiMatchCard };
})();
