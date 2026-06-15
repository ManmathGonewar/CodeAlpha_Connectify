/**
 * theme.js — Dark / Light mode toggle (Sleek Slider v3)
 * Reads from localStorage, applies data-theme to <html>.
 * Call initTheme() early; call setupThemeToggle() after DOM ready.
 */

(function () {
  // ── Apply saved theme on load (before paint) ────────────
  function initTheme() {
    const saved = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  }

  // ── Toggle between dark and light ───────────────────────
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    updateIcon(next);
  }

  // ── Update button attributes ─────────────────────────────
  function updateIcon(theme) {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    btn.setAttribute('title', theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  }

  // ── Wire up the button ───────────────────────────────────
  function setupThemeToggle() {
    initTheme();  // re-apply in case script runs late
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    updateIcon(current);
    btn.addEventListener('click', toggleTheme);
  }

  // Run initTheme immediately (blocks FOUC)
  initTheme();

  // Expose for inline call after DOM is ready
  window.setupThemeToggle = setupThemeToggle;
})();
