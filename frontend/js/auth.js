/**
 * auth.js — Login & Registration logic
 */

// Redirect to feed if already logged in
if (isLoggedIn()) {
  window.location.href = '/feed.html';
}

// ── Helper: show/hide alert ────────────────────────────────
function showAlert(elId, message, type = 'error') {
  const el = document.getElementById(elId);
  if (!el) return;
  el.textContent = message;
  el.className = `alert alert-${type} show`;
}

function hideAlert(elId) {
  const el = document.getElementById(elId);
  if (el) { el.className = 'alert'; el.textContent = ''; }
}

// ── Helper: set button loading state ──────────────────────
function setButtonLoading(btn, loading, originalText) {
  if (loading) {
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> Please wait…`;
  } else {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

// ══════════════════════════════════════════════════════════
//  LOGIN
// ══════════════════════════════════════════════════════════
const loginForm = document.getElementById('login-form');

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('login-alert');

    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const btn      = document.getElementById('login-btn');

    // Client-side validation
    if (!email || !password) {
      return showAlert('login-alert', 'Please fill in all fields.');
    }

    setButtonLoading(btn, true, 'Sign In');

    try {
      const data = await authAPI.login({ email, password });
      setSession(data.token, data.user);
      showToast('Welcome back, ' + data.user.name + '! 👋', 'success');
      setTimeout(() => { window.location.href = '/feed.html'; }, 600);
    } catch (err) {
      showAlert('login-alert', err.message || 'Login failed. Please try again.');
      setButtonLoading(btn, false, 'Sign In');
    }
  });
}

// ══════════════════════════════════════════════════════════
//  REGISTER
// ══════════════════════════════════════════════════════════
const registerForm = document.getElementById('register-form');

if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAlert('register-alert');

    const name     = document.getElementById('register-name').value.trim();
    const email    = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const btn      = document.getElementById('register-btn');

    // Client-side validation
    if (!name || !email || !password) {
      return showAlert('register-alert', 'Please fill in all fields.');
    }

    if (password.length < 6) {
      return showAlert('register-alert', 'Password must be at least 6 characters.');
    }

    setButtonLoading(btn, true, 'Create Account');

    try {
      const data = await authAPI.register({ name, email, password });
      setSession(data.token, data.user);
      showToast('Account created! Welcome to Connectify 🎉', 'success');
      setTimeout(() => { window.location.href = '/feed.html'; }, 700);
    } catch (err) {
      showAlert('register-alert', err.message || 'Registration failed. Please try again.');
      setButtonLoading(btn, false, 'Create Account');
    }
  });
}
