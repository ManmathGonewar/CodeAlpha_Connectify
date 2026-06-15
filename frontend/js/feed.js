/**
 * feed.js — Feed page logic (Premium v2)
 * Handles: post rendering, creation (with image), deletion (owner only),
 *          likes (all users), comments (all users), lightbox
 */

// ── Auth guard ─────────────────────────────────────────────
if (!isLoggedIn()) {
  window.location.href = '/login.html';
}

const currentUser = getStoredUser();

// ── DOM refs ───────────────────────────────────────────────
const postForm       = document.getElementById('post-form');
const postContent    = document.getElementById('post-content');
const postSubmitBtn  = document.getElementById('post-submit-btn');
const charCounter    = document.getElementById('char-counter');
const feedContainer  = document.getElementById('feed-container');
const navAvatar      = document.getElementById('nav-avatar');
const logoutBtn      = document.getElementById('logout-btn');
const navProfileLink = document.getElementById('nav-profile-link');
const postImageInput = document.getElementById('post-image-input');

const MAX_CHARS = 1000;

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

// ── Character counter ──────────────────────────────────────
if (postContent && charCounter) {
  postContent.addEventListener('input', () => {
    const len = postContent.value.length;
    charCounter.textContent = `${len}/${MAX_CHARS}`;
    charCounter.className = 'char-counter';
    if (len > 900) charCounter.classList.add('warning');
    if (len >= MAX_CHARS) charCounter.classList.add('danger');
  });
}

// ── Create Post (with optional image) ─────────────────────
if (postForm) {
  postForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = postContent.value.trim();
    const imageFile = postImageInput?.files[0] || null;

    if (!content && !imageFile) {
      return showToast('Write something or attach a photo.', 'error');
    }
    if (content.length > MAX_CHARS) {
      return showToast(`Post too long (max ${MAX_CHARS} chars).`, 'error');
    }

    postSubmitBtn.disabled = true;
    postSubmitBtn.innerHTML = '<span class="spinner"></span>';

    try {
      // Use FormData so we can send the image file
      const formData = new FormData();
      if (content) formData.append('content', content);
      if (imageFile) formData.append('image', imageFile);

      const data = await apiFetchForm('/posts', { method: 'POST', body: formData });

      // Reset form
      postContent.value = '';
      charCounter.textContent = `0/${MAX_CHARS}`;
      charCounter.className = 'char-counter';
      if (postImageInput) {
        postImageInput.value = '';
        document.getElementById('image-preview').src = '';
        document.getElementById('upload-placeholder')?.classList.remove('hidden');
        document.getElementById('image-preview-wrap')?.classList.add('hidden');
        document.getElementById('image-upload-area')?.classList.remove('has-image');
      }

      const card = createPostCard(data.post);
      const emptyState = document.getElementById('feed-empty');
      if (emptyState) emptyState.remove();
      feedContainer.insertBefore(card, feedContainer.firstChild);
      showToast('Post shared! ✨', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to create post.', 'error');
    } finally {
      postSubmitBtn.disabled = false;
      postSubmitBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
        Post`;
    }
  });
}

// ── Load Feed ──────────────────────────────────────────────
async function loadFeed() {
  showSkeletons();

  try {
    const data = await postsAPI.getPosts();
    feedContainer.innerHTML = '';

    if (!data.posts || data.posts.length === 0) {
      feedContainer.innerHTML = `
        <div class="feed-empty" id="feed-empty">
          <div class="feed-empty-icon">✨</div>
          <h3>No posts yet</h3>
          <p>Be the first to share something!</p>
        </div>`;
      return;
    }

    data.posts.forEach((post, i) => {
      const card = createPostCard(post);
      card.style.animationDelay = `${i * 0.05}s`;
      feedContainer.appendChild(card);
    });
  } catch (err) {
    feedContainer.innerHTML = `
      <div class="feed-empty">
        <div class="feed-empty-icon">⚠️</div>
        <h3>Failed to load posts</h3>
        <p>${err.message}</p>
      </div>`;
  }
}

// ── Skeleton Loaders ───────────────────────────────────────
function showSkeletons() {
  feedContainer.innerHTML = Array.from({ length: 3 }, () => `
    <div class="post-skeleton">
      <div class="flex gap-3 items-center mb-4">
        <div class="skeleton" style="width:46px;height:46px;border-radius:50%;flex-shrink:0"></div>
        <div style="flex:1">
          <div class="skeleton sk-line short"></div>
          <div class="skeleton sk-line" style="width:25%;height:10px"></div>
        </div>
      </div>
      <div class="skeleton sk-line long"></div>
      <div class="skeleton sk-line medium"></div>
      <div class="skeleton sk-line short mt-4"></div>
    </div>
  `).join('');
}

// ── Build Post Card ────────────────────────────────────────
function createPostCard(post) {
  const isOwner = currentUser && post.userId && post.userId._id === currentUser._id;
  const authorId   = post.userId?._id   || '';
  const authorName = post.userId?.name  || 'Unknown';
  const initials   = getInitials(authorName);
  const profilePic = post.userId?.profilePic || '';

  const card = document.createElement('div');
  card.className = 'post-card';
  card.dataset.postId = post._id;

  // Render image block if present
  const imgHtml = post.imageUrl ? `
    <img
      src="${escapeHtml(post.imageUrl)}"
      alt="Post image"
      class="post-image"
      loading="lazy"
      data-lightbox="true"
    />` : '';

  // Text content block (Instagram caption style: Bold Username followed by content)
  const captionHtml = post.content
    ? `<div class="post-content-container">
         <div class="post-caption">
           <a href="/profile.html?id=${authorId}" class="post-caption-username">${escapeHtml(authorName)}</a>
           <span>${escapeHtml(post.content)}</span>
         </div>
       </div>`
    : '';

  card.innerHTML = `
    <div class="post-header">
      <div class="post-author">
        <a href="/profile.html?id=${authorId}" class="avatar avatar-sm" style="${profilePic ? 'background:none;' : ''}" aria-label="View profile of ${escapeHtml(authorName)}">
          ${profilePic ? `<img src="${profilePic}" alt="${escapeHtml(authorName)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">` : initials}
        </a>
        <div class="post-author-info">
          <a href="/profile.html?id=${authorId}" class="post-author-name">${escapeHtml(authorName)}</a>
          <span class="post-date">${timeAgo(post.createdAt)}</span>
        </div>
      </div>
      ${isOwner ? `
        <button class="post-menu-btn delete-post-btn" title="Delete post" aria-label="Delete post">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14a2 2 0 01-2-2H8a2 2 0 01-2-2L5 6"></path>
            <path d="M10 11v6M14 11v6"></path>
            <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"></path>
          </svg>
        </button>` : ''}
    </div>

    ${imgHtml}

    <div class="post-actions">
      <button class="action-btn like-btn ${post.likedByMe ? 'liked' : ''}" data-post-id="${post._id}" data-liked="${post.likedByMe}" id="like-btn-${post._id}" aria-label="${post.likedByMe ? 'Unlike' : 'Like'} post">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="${post.likedByMe ? 'var(--color-accent)' : 'none'}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"></path></svg>
        <span class="like-label">${post.likedByMe ? 'Liked' : 'Like'}</span>
      </button>
      <button class="action-btn comment-btn" data-post-id="${post._id}" aria-label="Toggle comments">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"></path></svg>
        Comment
      </button>
    </div>

    <div class="post-stats">
      <span class="stat-item" id="like-count-${post._id}">
        <span class="like-count-num">${post.likeCount}</span> likes
      </span>
      <span class="stat-item">
        <span class="comment-count-num">${post.commentCount}</span> comments
      </span>
    </div>

    ${captionHtml}

    <div class="comments-section" id="comments-${post._id}">
      <div class="comment-form">
        <div class="avatar avatar-sm" style="${currentUser.profilePic ? 'background:none;' : ''}">
          ${currentUser.profilePic ? `<img src="${currentUser.profilePic}" alt="${escapeHtml(currentUser.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">` : getInitials(currentUser.name)}
        </div>
        <input type="text" class="comment-input" id="comment-input-${post._id}" placeholder="Write a comment…" maxlength="500" aria-label="Comment input" />
        <button class="comment-submit-btn" data-post-id="${post._id}" aria-label="Submit comment">Post</button>
      </div>
      <div class="comments-list" id="comments-list-${post._id}"></div>
    </div>
  `;

  // ── Like ────────────────────────────────────────────────
  const likeBtn = card.querySelector('.like-btn');
  if (likeBtn) {
    likeBtn.addEventListener('click', () => handleLike(post._id, likeBtn));
  }

  // ── Comment toggle ──────────────────────────────────────
  const commentBtn = card.querySelector('.comment-btn');
  const commentsSection = card.querySelector(`#comments-${post._id}`);
  if (commentBtn && commentsSection) {
    commentBtn.addEventListener('click', () => {
      const isOpen = commentsSection.classList.toggle('open');
      commentBtn.classList.toggle('active', isOpen);
      if (isOpen) loadComments(post._id);
    });
  }

  // ── Submit comment ──────────────────────────────────────
  const commentSubmit = card.querySelector('.comment-submit-btn');
  if (commentSubmit) {
    commentSubmit.addEventListener('click', () => handleAddComment(post._id));
  }

  const commentInput = card.querySelector(`#comment-input-${post._id}`);
  if (commentInput) {
    commentInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddComment(post._id);
    });
  }

  // ── Delete (owner only) ─────────────────────────────────
  const deleteBtn = card.querySelector('.delete-post-btn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', () => handleDelete(post._id, card));
  }

  // ── Image lightbox ──────────────────────────────────────
  const postImg = card.querySelector('.post-image[data-lightbox]');
  if (postImg) {
    postImg.addEventListener('click', () => openLightbox(post.imageUrl));
  }

  return card;
}

// ── Lightbox ───────────────────────────────────────────────
function openLightbox(src) {
  const overlay = document.createElement('div');
  overlay.className = 'lightbox-overlay';
  overlay.innerHTML = `<img src="${escapeHtml(src)}" alt="Full size image" />`;
  overlay.addEventListener('click', () => overlay.remove());
  document.body.appendChild(overlay);
}

// ── Handle Like ────────────────────────────────────────────
async function handleLike(postId, btn) {
  if (!currentUser) {
    showToast('Please log in to like posts.', 'error');
    return;
  }

  const liked = btn.dataset.liked === 'true';
  const countEl = document.querySelector(`#like-count-${postId} .like-count-num`);

  const newLiked = !liked;
  btn.dataset.liked = String(newLiked);
  btn.classList.toggle('liked', newLiked);
  btn.querySelector('.like-label').textContent = newLiked ? 'Liked' : 'Like';
  const svg = btn.querySelector('svg');
  svg.setAttribute('fill', newLiked ? 'var(--color-accent)' : 'none');
  if (countEl) {
    countEl.textContent = parseInt(countEl.textContent) + (newLiked ? 1 : -1);
  }

  try {
    const data = liked
      ? await likesAPI.unlikePost(postId)
      : await likesAPI.likePost(postId);
    if (countEl && data.likeCount !== undefined) {
      countEl.textContent = data.likeCount;
    }
  } catch (err) {
    // Revert
    btn.dataset.liked = String(liked);
    btn.classList.toggle('liked', liked);
    btn.querySelector('.like-label').textContent = liked ? 'Liked' : 'Like';
    svg.setAttribute('fill', liked ? 'var(--color-accent)' : 'none');
    if (countEl) countEl.textContent = parseInt(countEl.textContent) + (newLiked ? -1 : 1);
    showToast(err.message || 'Failed to update like.', 'error');
  }
}

// ── Load Comments ──────────────────────────────────────────
async function loadComments(postId) {
  const list = document.getElementById(`comments-list-${postId}`);
  if (!list) return;

  list.innerHTML = `<p class="comments-empty"><span class="spinner"></span></p>`;

  try {
    const data = await commentsAPI.getComments(postId);
    list.innerHTML = '';

    if (!data.comments || data.comments.length === 0) {
      list.innerHTML = `<p class="comments-empty">No comments yet. Be the first! 💬</p>`;
      return;
    }

    data.comments.forEach((comment) => {
      list.appendChild(createCommentEl(comment));
    });
  } catch (err) {
    list.innerHTML = `<p class="comments-empty text-danger">Failed to load comments.</p>`;
  }
}

// ── Add Comment ────────────────────────────────────────────
async function handleAddComment(postId) {
  if (!currentUser) {
    showToast('Please log in to comment.', 'error');
    return;
  }

  const input = document.getElementById(`comment-input-${postId}`);
  const comment = input?.value.trim();
  if (!comment) return;

  try {
    const data = await commentsAPI.addComment({ postId, comment });
    input.value = '';

    const list = document.getElementById(`comments-list-${postId}`);
    if (list) {
      const emptyMsg = list.querySelector('.comments-empty');
      if (emptyMsg) emptyMsg.remove();
      list.insertBefore(createCommentEl(data.comment), list.firstChild);
    }

    const countEl = document.querySelector(`#like-count-${postId}`)
      ?.closest('.post-stats')
      ?.querySelector('.comment-count-num');
    if (countEl) countEl.textContent = parseInt(countEl.textContent) + 1;

    showToast('Comment added!', 'success');
  } catch (err) {
    showToast(err.message || 'Failed to add comment.', 'error');
  }
}

// ── Build Comment Element ──────────────────────────────────
function createCommentEl(comment) {
  const el = document.createElement('div');
  el.className = 'comment-item';
  const name   = comment.userId?.name || 'User';
  const userId = comment.userId?._id  || '';
  const profilePic = comment.userId?.profilePic || '';
  el.innerHTML = `
    <div class="avatar avatar-sm" style="${profilePic ? 'background:none;' : ''}">
      ${profilePic ? `<img src="${profilePic}" alt="${escapeHtml(name)}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block;">` : getInitials(name)}
    </div>
    <div class="comment-body">
      <a href="/profile.html?id=${userId}" class="comment-author">${escapeHtml(name)}</a>
      <p class="comment-text">${escapeHtml(comment.comment)}</p>
      <span class="comment-time">${timeAgo(comment.createdAt)}</span>
    </div>
  `;
  return el;
}

// ── Delete Post (owner only) ───────────────────────────────
async function handleDelete(postId, card) {
  if (!confirm('Delete this post? This cannot be undone.')) return;

  try {
    await postsAPI.deletePost(postId);
    card.style.transition = 'opacity 0.3s, transform 0.3s';
    card.style.opacity = '0';
    card.style.transform = 'scale(0.96)';
    setTimeout(() => {
      card.remove();
      if (!feedContainer.querySelector('.post-card')) {
        feedContainer.innerHTML = `
          <div class="feed-empty" id="feed-empty">
            <div class="feed-empty-icon">✨</div>
            <h3>No posts yet</h3>
            <p>Be the first to share something!</p>
          </div>`;
      }
    }, 300);
    showToast('Post deleted.', 'info');
  } catch (err) {
    showToast(err.message || 'Failed to delete post.', 'error');
  }
}

// ── XSS Protection ────────────────────────────────────────
function escapeHtml(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ── Init ───────────────────────────────────────────────────
loadFeed();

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

      const card = createPostCard(data.post);
      const emptyState = document.getElementById('feed-empty');
      if (emptyState) emptyState.remove();
      feedContainer.insertBefore(card, feedContainer.firstChild);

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
initMobileNavigation('feed');
