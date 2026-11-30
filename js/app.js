/**
 * INTERNHUB AI - Shared App Utilities, Navbar, Notifications & Modals
 */

window.InternHub = (() => {
  let currentUser = null;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function api(url, options = {}) {
    const config = {
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    };
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    if (type === 'error') toast.style.borderColor = 'rgba(239, 68, 68, 0.6)';
    if (type === 'success') toast.style.borderColor = 'rgba(16, 185, 129, 0.6)';
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  async function loadCurrentUser() {
    try {
      const data = await api('/api/auth/me');
      currentUser = data.user || null;
      return currentUser;
    } catch {
      currentUser = null;
      return null;
    }
  }

  function getCurrentUser() {
    return currentUser;
  }

  function renderNavbar(activePage = '') {
    const header = document.getElementById('main-navbar');
    if (!header) return;

    const user = currentUser;
    const isAdmin = user && user.role === 'admin';

    header.innerHTML = `
      <nav class="navbar">
        <div class="container navbar-inner">
          <a href="/index.html" class="brand-logo">
            <span class="brand-icon">IH</span>
            <span>INTERNHUB <span class="gradient-text">AI</span></span>
          </a>

          <div class="nav-links" id="nav-links">
            <a href="/index.html" class="nav-link ${activePage === 'home' ? 'active' : ''}">Home</a>
            <a href="/internships.html" class="nav-link ${activePage === 'internships' ? 'active' : ''}">Internships</a>
            <a href="/freelance.html" class="nav-link ${activePage === 'freelance' ? 'active' : ''}">Freelance</a>
            ${user ? `<a href="/dashboard.html" class="nav-link ${activePage === 'dashboard' ? 'active' : ''}">Dashboard</a>` : ''}
            ${user ? `<a href="/applications.html" class="nav-link ${activePage === 'applications' ? 'active' : ''}">Applications</a>` : ''}
            ${isAdmin ? `<a href="/admin.html" class="nav-link ${activePage === 'admin' ? 'active' : ''}">Admin</a>` : ''}
          </div>

          <div class="nav-actions">
            ${
              user
                ? `
              <div class="notif-wrapper">
                <button class="btn-icon" id="notif-bell-btn" title="Notifications" aria-label="Notifications">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                    <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                  </svg>
                </button>
                <span class="notif-badge hidden" id="notif-unread-badge">0</span>
                <div class="glass-card notif-dropdown" id="notif-dropdown">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <strong>Notifications</strong>
                    <button class="btn btn-ghost btn-sm" id="mark-all-read-btn">Mark all read</button>
                  </div>
                  <div id="notif-list"><p class="opp-org">Loading...</p></div>
                </div>
              </div>
              <a href="/profile.html" class="btn btn-secondary btn-sm">${escapeHtml(user.name.split(' ')[0])}</a>
              <button class="btn btn-ghost btn-sm" id="logout-btn">Logout</button>
            `
                : `
              <a href="/login.html" class="btn btn-ghost btn-sm">Log In</a>
              <a href="/register.html" class="btn btn-primary btn-sm">Get Started</a>
            `
            }
            <button class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Toggle Menu">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>
      </nav>
    `;

    const menuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
    }

    if (user) {
      const logoutBtn = document.getElementById('logout-btn');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
          try {
            await api('/api/auth/logout', { method: 'POST' });
            window.location.href = '/index.html';
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      }
      initNotifications();
    }
  }

  async function initNotifications() {
    const bellBtn = document.getElementById('notif-bell-btn');
    const dropdown = document.getElementById('notif-dropdown');
    const badge = document.getElementById('notif-unread-badge');
    const list = document.getElementById('notif-list');
    const markAllBtn = document.getElementById('mark-all-read-btn');

    async function refreshNotifications() {
      try {
        const data = await api('/api/notifications');
        if (data.unreadCount > 0) {
          badge.textContent = data.unreadCount > 9 ? '9+' : data.unreadCount;
          badge.classList.remove('hidden');
        } else {
          badge.classList.add('hidden');
        }

        if (!data.notifications.length) {
          list.innerHTML = '<p class="opp-org" style="padding:8px;">No notifications yet.</p>';
          return;
        }

        list.innerHTML = data.notifications
          .map(
            (n) => `
          <div class="notif-item ${n.is_read ? '' : 'unread'}" data-id="${n.id}" data-link="${escapeHtml(n.link || '/dashboard.html')}">
            <div style="font-size:0.84rem;font-weight:600;">${escapeHtml(n.title)}</div>
            <div style="font-size:0.8rem;color:var(--text-secondary);margin-top:2px;">${escapeHtml(n.message)}</div>
          </div>
        `
          )
          .join('');

        list.querySelectorAll('.notif-item').forEach((el) => {
          el.addEventListener('click', async () => {
            const id = el.dataset.id;
            const link = el.dataset.link;
            await api(`/api/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
            window.location.href = link;
          });
        });
      } catch {
        // Ignore if unauthenticated
      }
    }

    if (bellBtn && dropdown) {
      bellBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('open');
      });
      document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && e.target !== bellBtn) {
          dropdown.classList.remove('open');
        }
      });
    }

    if (markAllBtn) {
      markAllBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await api('/api/notifications/read-all', { method: 'PATCH' });
        await refreshNotifications();
        showToast('All notifications marked as read.', 'success');
      });
    }

    refreshNotifications();
  }

  function renderFooter() {
    const footer = document.getElementById('main-footer');
    if (!footer) return;
    footer.innerHTML = `
      <footer class="footer">
        <div class="container footer-inner">
          <div>
            <strong>INTERNHUB <span class="gradient-text">AI</span></strong>
            <span style="margin-left:10px;color:var(--text-muted);">Your Skills. Your Opportunities. Your Future.</span>
          </div>
          <div style="display:flex;gap:18px;flex-wrap:wrap;">
            <a href="/internships.html">Internships</a>
            <a href="/freelance.html">Freelance Projects</a>
            <a href="/dashboard.html">Dashboard</a>
            <span style="color:var(--text-muted);">Demo listings marked clearly</span>
          </div>
        </div>
      </footer>
    `;
  }

  async function toggleBookmark(opportunityId, opportunityType, buttonEl) {
    if (!currentUser) {
      showToast('Please log in to save opportunities.', 'error');
      setTimeout(() => (window.location.href = '/login.html'), 900);
      return false;
    }
    try {
      const data = await api('/api/bookmarks', {
        method: 'POST',
        body: JSON.stringify({ opportunity_id: opportunityId, opportunity_type: opportunityType })
      });
      if (buttonEl) {
        buttonEl.classList.toggle('active', data.bookmarked);
        buttonEl.title = data.bookmarked ? 'Remove bookmark' : 'Save opportunity';
      }
      showToast(data.message, 'success');
      return data.bookmarked;
    } catch (err) {
      showToast(err.message, 'error');
      return null;
    }
  }

  async function initPage(activePage) {
    await loadCurrentUser();
    renderNavbar(activePage);
    renderFooter();
    return currentUser;
  }

  return {
    api,
    escapeHtml,
    showToast,
    loadCurrentUser,
    getCurrentUser,
    renderNavbar,
    renderFooter,
    toggleBookmark,
    initPage
  };
})();
