const { body } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Post = require('../models/Post');
const Like = require('../models/Like');
const Comment = require('../models/Comment');
const { validate } = require('../utils/validate');

// ── Multer config for image uploads ──────────────────────────
const uploadDir = path.join(__dirname, '../../..', 'frontend', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    cb(null, unique + path.extname(file.originalname));
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype);
  if (ext && mime) cb(null, true);
  else cb(new Error('Only image files (jpeg, jpg, png, gif, webp) are allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadImage = upload.single('image');

// ── Validation rules ─────────────────────────────────────────
const createPostRules = [
  body('content')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Post content cannot exceed 1000 characters'),
];

// @desc    Get all posts (newest first) with like/comment counts
// @route   GET /api/posts
// @access  Public
const getPosts = async (req, res, next) => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .populate('userId', 'name email profilePic')
      .lean();

    const postIds = posts.map((p) => p._id);

    // Batch-fetch like and comment counts
    const [likeCounts, commentCounts] = await Promise.all([
      Like.aggregate([
        { $match: { postId: { $in: postIds } } },
        { $group: { _id: '$postId', count: { $sum: 1 } } },
      ]),
      Comment.aggregate([
        { $match: { postId: { $in: postIds } } },
        { $group: { _id: '$postId', count: { $sum: 1 } } },
      ]),
    ]);

    const likeMap = Object.fromEntries(likeCounts.map((l) => [l._id.toString(), l.count]));
    const commentMap = Object.fromEntries(commentCounts.map((c) => [c._id.toString(), c.count]));

    // If a user is authenticated, determine which posts they've liked
    let likedPostIds = new Set();
    if (req.user) {
      const userLikes = await Like.find({ userId: req.user._id }).select('postId');
      likedPostIds = new Set(userLikes.map((l) => l.postId.toString()));
    }

    const enrichedPosts = posts.map((post) => ({
      ...post,
      likeCount: likeMap[post._id.toString()] || 0,
      commentCount: commentMap[post._id.toString()] || 0,
      likedByMe: likedPostIds.has(post._id.toString()),
    }));

    res.status(200).json({ success: true, posts: enrichedPosts });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new post (with optional image)
// @route   POST /api/posts
// @access  Private
const createPost = [
  uploadImage,
  ...createPostRules,
  async (req, res, next) => {
    if (!validate(req, res)) return;

    const content = req.body.content?.trim() || '';
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    if (!content && !imageUrl) {
      return res.status(400).json({ success: false, message: 'Post must have content or an image.' });
    }

    try {
      const post = await Post.create({ userId: req.user._id, content, imageUrl });
      await post.populate('userId', 'name email profilePic');

      res.status(201).json({
        success: true,
        message: 'Post created successfully',
        post: { ...post.toObject(), likeCount: 0, commentCount: 0, likedByMe: false },
      });
    } catch (error) {
      next(error);
    }
  },
];

// @desc    Delete own post
// @route   DELETE /api/posts/:id
// @access  Private
const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    }

    // Delete uploaded image file if exists
    if (post.imageUrl) {
      const imgPath = path.join(__dirname, '../../..', 'frontend', post.imageUrl);
      fs.unlink(imgPath, () => {});
    }

    await Promise.all([
      post.deleteOne(),
      Like.deleteMany({ postId: post._id }),
      Comment.deleteMany({ postId: post._id }),
    ]);

    res.status(200).json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPosts, createPost, deletePost, createPostRules };
