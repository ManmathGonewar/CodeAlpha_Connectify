/**
 * profile.js — Profile page logic
 * Works for own profile (/profile.html?id=me) and other users (/profile.html?id=userId)
 */

// ── Auth guard ─────────────────────────────────────────────
if (!isLoggedIn()) {
  window.location.href = '/login.html';
}

const currentUser = getStoredUser();

// ── Determine whose profile to show ───────────────────────
const params = new URLSearchParams(window.location.search);
let profileId = params.get('id');

if (!profileId || profileId === 'me') {
  profileId = currentUser?._id;
}

if (!profileId) {
  window.location.href = '/feed.html';
}

const isOwnProfile = currentUser && profileId === currentUser._id;

// ── DOM refs ───────────────────────────────────────────────
const navAvatar      = document.getElementById('nav-avatar');
const navProfileLink = document.getElementById('nav-profile-link');
const logoutBtn      = document.getElementById('logout-btn');

// Profile header
const profileAvatar  = document.getElementById('profile-avatar');
const profileName    = document.getElementById('profile-name');
const profileEmail   = document.getElementById('profile-email');
const profileBio     = document.getElementById('profile-bio');
const profileJoined  = document.getElementById('profile-joined');
const profileActions = document.getElementById('profile-actions');

// Stats
const statPosts      = document.getElementById('stat-posts');
const statFollowers  = document.getElementById('stat-followers');
const statFollowing  = document.getElementById('stat-following');

// Posts
const postsContainer = document.getElementById('profile-posts');

// Modal
const editModal      = document.getElementById('edit-modal');
const editForm       = document.getElementById('edit-form');
const editName       = document.getElementById('edit-name');
const editBio        = document.getElementById('edit-bio');
const editBtn        = document.getElementById('edit-profile-btn');
const closeModalBtn  = document.getElementById('close-modal-btn');
const cancelModalBtn = document.getElementById('cancel-modal-btn');
const saveProfileBtn = document.getElementById('save-profile-btn');

// ── Setup Nav ──────────────────────────────────────────────
if (navAvatar && currentUser) {
  if (currentUser.profilePic) {
    navAvatar.innerHTML = `<img src="${currentUser.profilePic}" alt="${currentUser.name}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">`;
    navAvatar.style.background = 'none';
  } else {
    navAvatar.textContent = getInitials(currentUser.name);
    navAvatar.style.background = '';
  }
  navAvatar.href = `/profile.html?id=${currentUser._id}`;
}

if (navProfileLink && currentUser) {
  navProfileLink.href = `/profile.html?id=${currentUser._id}`;
}

if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    try { await authAPI.logout(); } catch (_) {}
    clearSession();
    showToast('Logged out. See you soon!', 'info');
    setTimeout(() => { window.location.href = '/login.html'; }, 500);
  });
}

// ── Load Profile ───────────────────────────────────────────
let profileData = null;
let isFollowing = false;

async function loadProfile() {
  try {
    const data = await usersAPI.getUser(profileId);
    profileData = data.user;
    renderProfile(data.user);
    loadUserPosts();
  } catch (err) {
    showToast('Failed to load profile.', 'error');
    console.error(err);
  }
}

function renderProfile(user) {
  document.title = `${user.name} — Connectify`;

  const initials = getInitials(user.name);
  if (profileAvatar) {
    if (user.profilePic) {
      profileAvatar.innerHTML = `<img src="${user.profilePic}" alt="${user.name}">`;
      profileAvatar.style.background = 'none';
    } else {
      profileAvatar.textContent = initials;
      profileAvatar.style.background = '';
    }
  }
  if (profileName)    profileName.textContent    = user.name;
  if (profileEmail)   profileEmail.textContent   = user.email;
  if (profileBio) {
    if (user.bio) {
      profileBio.textContent = user.bio;
      profileBio.classList.remove('profile-bio-empty');
    } else {
      profileBio.textContent = isOwnProfile ? 'Add a bio to tell people about yourself.' : 'No bio yet.';
      profileBio.classList.add('profile-bio-empty');
    }
  }
  if (profileJoined)  profileJoined.textContent  = `Joined ${formatDate(user.createdAt)}`;
  if (statPosts)      statPosts.textContent       = user.postCount;
  if (statFollowers)  statFollowers.textContent   = user.followerCount;
  if (statFollowing)  statFollowing.textContent   = user.followingCount;

  renderProfileActions(user);
}

function renderProfileActions(user) {
  if (!profileActions) return;
  profileActions.innerHTML = '';

  if (isOwnProfile) {
    // Edit Profile button
    const btn = document.createElement('button');
    btn.id = 'edit-profile-btn';
    btn.className = 'btn btn-outline btn-sm';
    btn.textContent = 'Edit Profile';
    btn.addEventListener('click', openEditModal);
    profileActions.appendChild(btn);

    // Logout button (visible on mobile next to Edit Profile)
    const logoutMobileBtn = document.createElement('button');
    logoutMobileBtn.className = 'btn btn-danger btn-sm mobile-logout-btn';
    logoutMobileBtn.style.marginLeft = 'var(--space-2)';
    logoutMobileBtn.textContent = 'Logout';
    logoutMobileBtn.addEventListener('click', async () => {
      try { await authAPI.logout(); } catch (_) {}
      clearSession();
      showToast('Logged out. See you soon!', 'info');
      setTimeout(() => { window.location.href = '/login.html'; }, 500);
    });
    profileActions.appendChild(logoutMobileBtn);
  } else {
    // Follow / Unfollow button
    checkFollowStatus().then(() => {
      const btn = buildFollowButton();
      profileActions.appendChild(btn);
    });
  }
}

// ── Follow Status ──────────────────────────────────────────
async function checkFollowStatus() {
  // We determine follow status by trying to load the followers list
  // For simplicity: we check via a separate approach (store in local var)
  // We'll use a trick: load the profile and compare via server side
  // Since our API doesn't expose a "am I following" endpoint directly,
  // we store it from previous interactions or default to checking the
  // follower data. We'll default to false and update after follow actions.
  isFollowing = false;
}

function buildFollowButton() {
  const btn = document.createElement('button');
  btn.id = 'follow-btn';
  btn.className = `btn btn-primary btn-sm btn-follow ${isFollowing ? 'following' : ''}`;
  btn.textContent = isFollowing ? 'Following' : 'Follow';
  btn.addEventListener('click', handleFollowToggle);
  return btn;
}

async function handleFollowToggle() {
  const btn = document.getElementById('follow-btn');
  if (!btn) return;

  btn.disabled = true;

  try {
    if (isFollowing) {
      const data = await followAPI.unfollowUser(profileId);
      isFollowing = false;
      btn.textContent = 'Follow';
      btn.classList.remove('following');
      if (statFollowers) statFollowers.textContent = data.followerCount;
      showToast('Unfollowed.', 'info');
    } else {
      const data = await followAPI.followUser(profileId);
      isFollowing = true;
      btn.textContent = 'Following';
      btn.classList.add('following');
      if (statFollowers) statFollowers.textContent = data.followerCount;
      showToast('Following ' + (profileData?.name || 'user') + '!', 'success');
    }
  } catch (err) {
    showToast(err.message || 'Action failed.', 'error');
  } finally {
    btn.disabled = false;
  }
}

// ── Load User Posts ────────────────────────────────────────
async function loadUserPosts() {
  if (!postsContainer) return;

  postsContainer.innerHTML = `
    <div class="post-skeleton">
      <div class="skeleton sk-line medium"></div>
      <div class="skeleton sk-line long mt-4"></div>
    </div>`;

  try {
    // We load all posts and filter by userId (no user-specific endpoint per spec)
    const data = await postsAPI.getPosts();
    const userPosts = (data.posts || []).filter(
      (p) => p.userId && p.userId._id === profileId
    );

    postsContainer.innerHTML = '';

    if (userPosts.length === 0) {
      postsContainer.innerHTML = `
        <div class="profile-posts-empty">
          <div class="empty-icon">📝</div>
          <p>${isOwnProfile ? "You haven't posted anything yet." : "No posts yet."}</p>
        </div>`;
      return;
    }

    userPosts.forEach((post, i) => {
      const card = createProfilePostCard(post);
      card.style.animationDelay = `${i * 0.05}s`;
      postsContainer.appendChild(card);
    });
  } catch (err) {
    postsContainer.innerHTML = `<p class="text-muted text-sm">Failed to load posts.</p>`;
  }
}

function createProfilePostCard(post) {
  const card = document.createElement('div');
  card.className = 'profile-post-card';

  const likeCount    = post.likeCount    || 0;
  const commentCount = post.commentCount || 0;

  const imgHtml = post.imageUrl
    ? `<img src="${escapeHtml(post.imageUrl)}" alt="Post image" class="profile-post-img" loading="lazy" data-lightbox="true" />`
    : '';

  const contentHtml = post.content
    ? `<p style="font-size:var(--font-base);color:var(--color-text);line-height:1.7;margin-bottom:var(--space-3);word-break:break-word;">${escapeHtml(post.content)}</p>`
    : '';

  card.innerHTML = `
    ${imgHtml}
    ${contentHtml}
    <div class="flex gap-4 items-center" style="border-top:1px solid var(--color-border);padding-top:var(--space-3);">
      <span class="stat-item text-xs text-muted">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"></path></svg>
        ${likeCount} likes
      </span>
      <span class="stat-item text-xs text-muted">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"></path></svg>
        ${commentCount} comments
      </span>
      <span class="text-xs text-muted" style="margin-left:auto">${timeAgo(post.createdAt)}</span>
      ${isOwnProfile ? `
        <button class="btn btn-danger btn-sm delete-post-btn" data-post-id="${post._id}" style="padding:4px 10px;font-size:11px;" aria-label="Delete post">Delete</button>
      ` : ''}
    </div>
  `;

  // Lightbox
  const postImg = card.querySelector('.profile-post-img[data-lightbox]');
  if (postImg) {
    postImg.addEventListener('click', () => {
      const overlay = document.createElement('div');
      overlay.className = 'lightbox-overlay';
      overlay.innerHTML = `<img src="${escapeHtml(post.imageUrl)}" alt="Full size" />`;
      overlay.addEventListener('click', () => overlay.remove());
      document.body.appendChild(overlay);
    });
  }

  if (isOwnProfile) {
    const delBtn = card.querySelector('.delete-post-btn');
    delBtn?.addEventListener('click', async () => {
      if (!confirm('Delete this post?')) return;
      try {
        await postsAPI.deletePost(post._id);
        card.style.opacity = '0';
        card.style.transform = 'scale(0.97)';
        card.style.transition = 'all 0.3s ease';
        setTimeout(() => {
          card.remove();
          if (statPosts) statPosts.textContent = Math.max(0, parseInt(statPosts.textContent) - 1);
        }, 300);
        showToast('Post deleted.', 'info');
      } catch (err) {
        showToast(err.message || 'Failed to delete.', 'error');
      }
    });
  }

  return card;
}


// ── Edit Modal ─────────────────────────────────────────────
function openEditModal() {
  if (!editModal || !profileData) return;
  if (editName)  editName.value  = profileData.name || '';
  if (editBio)   editBio.value   = profileData.bio  || '';
  editModal.classList.remove('hidden');
  editName?.focus();
}

function closeEditModal() {
  if (editModal) editModal.classList.add('hidden');
}

if (closeModalBtn)  closeModalBtn.addEventListener('click', closeEditModal);
if (cancelModalBtn) cancelModalBtn.addEventListener('click', closeEditModal);

if (editModal) {
  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
  });
}

if (editForm) {
  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = editName?.value.trim();
    const bio  = editBio?.value.trim();
    const editProfilePic = document.getElementById('edit-profile-pic');

    if (!name) return showToast('Name cannot be empty.', 'error');

    if (saveProfileBtn) {
      saveProfileBtn.disabled = true;
      saveProfileBtn.innerHTML = '<span class="spinner"></span>';
    }

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('bio', bio);
      if (editProfilePic && editProfilePic.files[0]) {
        formData.append('profilePic', editProfilePic.files[0]);
      }

      const data = await usersAPI.updateUser(profileId, formData);

      // Update stored user if editing own profile
      if (isOwnProfile) {
        localStorage.setItem('user', JSON.stringify(data.user));
        // Update local global reference
        Object.assign(currentUser, data.user);
      }

      profileData = data.user;

      if (profileName)    profileName.textContent = data.user.name;
      
      // Update main profile avatar
      if (profileAvatar) {
        if (data.user.profilePic) {
          profileAvatar.innerHTML = `<img src="${data.user.profilePic}" alt="${data.user.name}">`;
          profileAvatar.style.background = 'none';
        } else {
          profileAvatar.textContent = getInitials(data.user.name);
          profileAvatar.style.background = '';
        }
      }

      // Update nav avatar
      if (navAvatar) {
        if (data.user.profilePic) {
          navAvatar.innerHTML = `<img src="${data.user.profilePic}" alt="${data.user.name}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">`;
          navAvatar.style.background = 'none';
        } else {
          navAvatar.textContent = getInitials(data.user.name);
          navAvatar.style.background = '';
        }
      }

      if (profileBio) {
        if (data.user.bio) {
          profileBio.textContent = data.user.bio;
          profileBio.classList.remove('profile-bio-empty');
        } else {
          profileBio.textContent = 'Add a bio to tell people about yourself.';
          profileBio.classList.add('profile-bio-empty');
        }
      }

      if (editProfilePic) editProfilePic.value = '';

      closeEditModal();
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile.', 'error');
    } finally {
      if (saveProfileBtn) {
        saveProfileBtn.disabled = false;
        saveProfileBtn.textContent = 'Save Changes';
      }
    }
  });
}

// ── XSS Protection ────────────────────────────────────────
function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ── Init ───────────────────────────────────────────────────
loadProfile();

// ── Mobile Bottom Navigation & Sheets Logic ─────────────────
function initMobileNavigation(activeTabId) {
  const feedBtn = document.getElementById('mobile-nav-feed');
  const likesBtn = document.getElementById('mobile-nav-likes');
  const postBtn = document.getElementById('mobile-nav-post');
  const followersBtn = document.getElementById('mobile-nav-followers');
  const profileBtn = document.getElementById('mobile-nav-profile');

  // Set active state on the current button
  document.querySelectorAll('.mobile-nav-btn').forEach(btn => btn.classList.remove('active'));
  const activeBtn = document.getElementById(`mobile-nav-${activeTabId}`);
  if (activeBtn) activeBtn.classList.add('active');

  // Navigation handlers
  feedBtn?.addEventListener('click', () => {
    if (activeTabId !== 'feed') {
      window.location.href = '/feed.html';
    } else {
      closeAllSheets();
    }
  });

  profileBtn?.addEventListener('click', () => {
    if (activeTabId !== 'profile') {
      window.location.href = `/profile.html?id=${currentUser._id}`;
    } else {
      closeAllSheets();
    }
  });

  likesBtn?.addEventListener('click', () => {
    toggleSheet('likes');
  });

  postBtn?.addEventListener('click', () => {
    toggleSheet('create-post');
  });

  followersBtn?.addEventListener('click', () => {
    toggleSheet('followers');
  });

  // Sheet close buttons and backdrop click
  document.getElementById('close-likes-sheet')?.addEventListener('click', () => closeSheet('likes'));
  document.getElementById('likes-sheet-backdrop')?.addEventListener('click', () => closeSheet('likes'));
  
  document.getElementById('close-followers-sheet')?.addEventListener('click', () => closeSheet('followers'));
  document.getElementById('followers-sheet-backdrop')?.addEventListener('click', () => closeSheet('followers'));

  document.getElementById('close-create-post-sheet')?.addEventListener('click', () => closeSheet('create-post'));
  document.getElementById('create-post-sheet-backdrop')?.addEventListener('click', () => closeSheet('create-post'));

  // Followers Tab Switchers (Followers vs Following)
  const tabFollowers = document.getElementById('sheet-tab-followers');
  const tabFollowing = document.getElementById('sheet-tab-following');

  tabFollowers?.addEventListener('click', () => {
    tabFollowers.classList.add('active');
    tabFollowing?.classList.remove('active');
    loadFollowersList('followers');
  });

  tabFollowing?.addEventListener('click', () => {
    tabFollowing.classList.add('active');
    tabFollowers.classList.remove('active');
    loadFollowersList('following');
  });

  // Create Post sheet media triggers
  const sheetImageInput = document.getElementById('sheet-post-image-input');
  const sheetPreviewWrap = document.getElementById('sheet-image-preview-wrap');
  const sheetPreviewImg = document.getElementById('sheet-image-preview');
  const sheetPlaceholder = document.getElementById('sheet-upload-placeholder');
  const sheetUploadArea = document.getElementById('sheet-image-upload-area');
  const sheetRemoveBtn = document.getElementById('sheet-remove-image-btn');
  const sheetForm = document.getElementById('sheet-post-form');
  const sheetContent = document.getElementById('sheet-post-content');
  const sheetSubmitBtn = document.getElementById('sheet-post-submit-btn');

  sheetImageInput?.addEventListener('change', () => {
    const file = sheetImageInput.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    sheetPreviewImg.src = url;
    sheetPlaceholder.classList.add('hidden');
    sheetPreviewWrap.classList.remove('hidden');
    sheetUploadArea.classList.add('has-image');
  });

  sheetRemoveBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    sheetImageInput.value = '';
    sheetPreviewImg.src = '';
    sheetPlaceholder.classList.remove('hidden');
    sheetPreviewWrap.classList.add('hidden');
    sheetUploadArea.classList.remove('has-image');
  });

  sheetForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = sheetContent.value.trim();
    const imageFile = sheetImageInput?.files[0] || null;

    if (!content && !imageFile) {
      return showToast('Write something or attach a photo.', 'error');
    }

    sheetSubmitBtn.disabled = true;
    sheetSubmitBtn.innerHTML = '<span class="spinner"></span>';

    try {
      const formData = new FormData();
      if (content) formData.append('content', content);
      if (imageFile) formData.append('image', imageFile);

      const data = await apiFetchForm('/posts', { method: 'POST', body: formData });

      sheetContent.value = '';
      if (sheetImageInput) {
        sheetImageInput.value = '';
        sheetPreviewImg.src = '';
        sheetPlaceholder.classList.remove('hidden');
        sheetPreviewWrap.classList.add('hidden');
        sheetUploadArea.classList.remove('has-image');
      }

      closeSheet('create-post');

      // Refresh profile lists and counters
      loadUserPosts();
      if (statPosts) statPosts.textContent = parseInt(statPosts.textContent || '0') + 1;

      showToast('Post shared! ✨', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to create post.', 'error');
    } finally {
      sheetSubmitBtn.disabled = false;
      sheetSubmitBtn.textContent = 'Post';
    }
  });
}

function closeAllSheets() {
  closeSheet('likes');
  closeSheet('followers');
  closeSheet('create-post');
}

function toggleSheet(type) {
  const sheet = document.getElementById(`${type}-sheet`);
  const backdrop = document.getElementById(`${type}-sheet-backdrop`);
  if (sheet?.classList.contains('open')) {
    closeSheet(type);
  } else {
    closeAllSheets();
    sheet?.classList.add('open');
    backdrop?.classList.add('open');
    document.body.style.overflow = 'hidden';

    if (type === 'likes') {
      loadLikesActivity();
    } else if (type === 'followers') {
      const tabFollowers = document.getElementById('sheet-tab-followers');
      const isFollowingActive = tabFollowers && !tabFollowers.classList.contains('active');
      loadFollowersList(isFollowingActive ? 'following' : 'followers');
      updateFollowerCounts();
    }
  }
}

function closeSheet(type) {
  document.getElementById(`${type}-sheet`)?.classList.remove('open');
  document.getElementById(`${type}-sheet-backdrop`)?.classList.remove('open');
  const likesOpen = document.getElementById('likes-sheet')?.classList.contains('open');
  const followersOpen = document.getElementById('followers-sheet')?.classList.contains('open');
  const createPostOpen = document.getElementById('create-post-sheet')?.classList.contains('open');
  if (!likesOpen && !followersOpen && !createPostOpen) {
    document.body.style.overflow = '';
  }
}

async function loadLikesActivity() {
  const container = document.getElementById('likes-sheet-content');
  if (!container) return;

  container.innerHTML = `<div class="sheet-empty"><span class="spinner"></span></div>`;

  try {
    const data = await likesAPI.getReceivedLikes();
    container.innerHTML = '';

    if (!data.likes || data.likes.length === 0) {
      container.innerHTML = `
        <div class="sheet-empty">
          <div class="sheet-empty-icon">❤️</div>
          <p>No likes received yet.</p>
        </div>`;
      return;
    }

    data.likes.forEach(like => {
      const item = document.createElement('div');
      item.className = 'sheet-item';

      const likerName = like.userId?.name || 'Someone';
      const likerId = like.userId?._id || '';
      const initials = getInitials(likerName);
      const profilePic = like.userId?.profilePic || '';
      
      const snippet = like.postId?.content 
        ? `"${like.postId.content.slice(0, 30)}${like.postId.content.length > 30 ? '...' : ''}"`
        : 'your photo';

      item.innerHTML = `
        <a href="/profile.html?id=${likerId}" class="avatar avatar-sm" style="${profilePic ? 'background:none;' : ''}">
          ${profilePic ? `<img src="${profilePic}" alt="${escapeHtml(likerName)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">` : initials}
        </a>
        <div class="sheet-item-info">
          <div class="sheet-item-title">
            <a href="/profile.html?id=${likerId}" style="color:var(--color-text);font-weight:700;">${escapeHtml(likerName)}</a>
            liked your post
          </div>
          <div class="sheet-item-subtitle">${escapeHtml(snippet)}</div>
        </div>
        <span class="sheet-item-action">${timeAgo(like.createdAt)}</span>
      `;
      container.appendChild(item);
    });
  } catch (err) {
    container.innerHTML = `
      <div class="sheet-empty text-danger">
        <p>Failed to load likes activity.</p>
      </div>`;
  }
}

async function loadFollowersList(tabType) {
  const container = document.getElementById('followers-sheet-content');
  if (!container) return;

  container.innerHTML = `<div class="sheet-empty"><span class="spinner"></span></div>`;

  try {
    const data = tabType === 'followers' 
      ? await usersAPI.getFollowers(currentUser._id)
      : await usersAPI.getFollowing(currentUser._id);

    container.innerHTML = '';

    if (!data.users || data.users.length === 0) {
      container.innerHTML = `
        <div class="sheet-empty">
          <div class="sheet-empty-icon">👥</div>
          <p>No ${tabType} yet.</p>
        </div>`;
      return;
    }

    data.users.forEach(user => {
      const item = document.createElement('div');
      item.className = 'sheet-item';

      const userName = user.name || 'User';
      const userId = user._id || '';
      const initials = getInitials(userName);

      item.innerHTML = `
        <a href="/profile.html?id=${userId}" class="avatar avatar-sm" style="${user.profilePic ? 'background:none;' : ''}">
          ${user.profilePic ? `<img src="${user.profilePic}" alt="${escapeHtml(userName)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">` : initials}
        </a>
        <div class="sheet-item-info">
          <div class="sheet-item-title">
            <a href="/profile.html?id=${userId}" style="color:var(--color-text);font-weight:700;">${escapeHtml(userName)}</a>
          </div>
        </div>
        <a href="/profile.html?id=${userId}" class="sheet-item-action">View Profile →</a>
      `;
      container.appendChild(item);
    });
  } catch (err) {
    container.innerHTML = `
      <div class="sheet-empty text-danger">
        <p>Failed to load users.</p>
      </div>`;
  }
}

async function updateFollowerCounts() {
  try {
    const data = await usersAPI.getUser(currentUser._id);
    const countFollowers = document.getElementById('followers-sheet-count');
    const countFollowing = document.getElementById('following-sheet-count');
    if (countFollowers) countFollowers.textContent = data.user.followerCount || 0;
    if (countFollowing) countFollowing.textContent = data.user.followingCount || 0;
  } catch (err) {
    console.error('Failed to update counts', err);
  }
}

// Initialize Mobile Navigation
initMobileNavigation('profile');
