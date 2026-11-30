/**
 * INTERNHUB AI - Authentication (Login & Registration)
 */

document.addEventListener('DOMContentLoaded', async () => {
  const user = await window.InternHub.initPage('auth');

  // If already logged in, redirect to appropriate dashboard
  if (user && (document.getElementById('login-form') || document.getElementById('register-form'))) {
    window.location.href = user.role === 'admin' ? '/admin.html' : '/dashboard.html';
    return;
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const errorEl = document.getElementById('login-error');

    const fillDemo = (email, password) => {
      document.getElementById('login-email').value = email;
      document.getElementById('login-password').value = password;
    };

    const demoStudentBtn = document.getElementById('demo-student-btn');
    const demoAdminBtn = document.getElementById('demo-admin-btn');
    if (demoStudentBtn) demoStudentBtn.addEventListener('click', () => fillDemo('student@internhub.ai', 'Student123!'));
    if (demoAdminBtn) demoAdminBtn.addEventListener('click', () => fillDemo('admin@internhub.ai', 'Admin123!'));

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.classList.add('hidden');
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      try {
        const data = await window.InternHub.api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        window.InternHub.showToast('Welcome back!', 'success');
        window.location.href = data.user.role === 'admin' ? '/admin.html' : '/dashboard.html';
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.classList.remove('hidden');
      }
    });
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    const errorEl = document.getElementById('register-error');

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.classList.add('hidden');

      const payload = {
        name: document.getElementById('reg-name').value.trim(),
        email: document.getElementById('reg-email').value.trim(),
        password: document.getElementById('reg-password').value,
        college: document.getElementById('reg-college').value.trim(),
        course: document.getElementById('reg-course').value.trim(),
        graduation_year: document.getElementById('reg-grad-year').value,
        skills: document.getElementById('reg-skills').value,
        interests: document.getElementById('reg-interests').value,
        experience_level: document.getElementById('reg-experience').value
      };

      try {
        await window.InternHub.api('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        window.InternHub.showToast('Account created! Redirecting to dashboard...', 'success');
        window.location.href = '/dashboard.html';
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.classList.remove('hidden');
      }
    });
  }
});
