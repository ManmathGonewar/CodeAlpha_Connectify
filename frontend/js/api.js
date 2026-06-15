/**
 * api.js — Centralized API module for Connectify
 * All fetch calls go through apiFetch() which handles auth headers and errors.
 */

const BASE_URL = '/api';

/**
 * Core fetch wrapper — attaches JWT, handles 401, and returns parsed JSON.
 * @param {string} endpoint  - API path (e.g. '/posts')
 * @param {object} options   - fetch options (method, body, etc.)
 * @returns {Promise<object>}
 */
async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(options.headers || {}),
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Unauthorized → clear session and redirect to login
  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (!window.location.pathname.endsWith('login.html')) {
      window.location.href = '/login.html';
    }
    return;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

/**
 * apiFetchForm — same as apiFetch but for multipart FormData (image uploads).
 * Does NOT set Content-Type so browser sets it with boundary.
 */
async function apiFetchForm(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const headers = {
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(options.headers || {}),
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (!window.location.pathname.endsWith('login.html')) {
      window.location.href = '/login.html';
    }
    return;
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}


// ── Auth ──────────────────────────────────────────────────────────────────────
const authAPI = {
  register: (payload) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  login: (payload) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  logout: () =>
    apiFetch('/auth/logout', { method: 'POST' }),
};

// ── Users ─────────────────────────────────────────────────────────────────────
const usersAPI = {
  getUser: (id) => apiFetch(`/users/${id}`),

  updateUser: (id, payload) => {
    if (payload instanceof FormData) {
      return apiFetchForm(`/users/${id}`, { method: 'PUT', body: payload });
    }
    return apiFetch(`/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
  },

  getFollowers: (id) => apiFetch(`/users/${id}/followers`),

  getFollowing: (id) => apiFetch(`/users/${id}/following`),
};

// ── Posts ─────────────────────────────────────────────────────────────────────
const postsAPI = {
  getPosts: () => apiFetch('/posts'),

  createPost: (payload) =>
    apiFetch('/posts', { method: 'POST', body: JSON.stringify(payload) }),

  deletePost: (id) =>
    apiFetch(`/posts/${id}`, { method: 'DELETE' }),
};

// ── Comments ──────────────────────────────────────────────────────────────────
const commentsAPI = {
  getComments: (postId) => apiFetch(`/comments/${postId}`),

  addComment: (payload) =>
    apiFetch('/comments', { method: 'POST', body: JSON.stringify(payload) }),
};

// ── Likes ─────────────────────────────────────────────────────────────────────
const likesAPI = {
  getReceivedLikes: () => apiFetch('/likes/received'),

  getLikers: (postId) => apiFetch(`/likes/${postId}`),

  likePost: (postId) =>
    apiFetch(`/likes/${postId}`, { method: 'POST' }),

  unlikePost: (postId) =>
    apiFetch(`/likes/${postId}`, { method: 'DELETE' }),
};

// ── Follow ────────────────────────────────────────────────────────────────────
const followAPI = {
  followUser: (userId) =>
    apiFetch(`/follow/${userId}`, { method: 'POST' }),

  unfollowUser: (userId) =>
    apiFetch(`/unfollow/${userId}`, { method: 'DELETE' }),
};

// ── Session Helpers ───────────────────────────────────────────────────────────
function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

function setSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function isLoggedIn() {
  return !!localStorage.getItem('token');
}

// ── Toast Utility ─────────────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => toast.remove(), 3100);
}

// ── Relative Time ─────────────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Avatar Initials ───────────────────────────────────────────────────────────
function getInitials(name = '') {
  return name.trim().split(' ').slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('');
}

// ── Format Full Date ──────────────────────────────────────────────────────────
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
}
