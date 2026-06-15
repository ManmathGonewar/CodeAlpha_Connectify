const { body } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Post = require('../models/Post');
const Follower = require('../models/Follower');
const { validate } = require('../utils/validate');

// ── Multer setup for profile picture upload ──────────────────
const uploadDir = path.join(__dirname, '../../..', 'frontend', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `avatar-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

const upload = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024 } });
const uploadAvatar = upload.single('profilePic');

const updateRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('bio').optional().trim().isLength({ max: 300 }).withMessage('Bio cannot exceed 300 characters'),
];

// @desc    Get user profile by ID
// @route   GET /api/users/:id
// @access  Public
const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const [postCount, followerCount, followingCount] = await Promise.all([
      Post.countDocuments({ userId: user._id }),
      Follower.countDocuments({ followingId: user._id }),
      Follower.countDocuments({ followerId: user._id }),
    ]);

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        bio: user.bio,
        profilePic: user.profilePic || '',
        createdAt: user.createdAt,
        postCount,
        followerCount,
        followingCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/users/:id
// @access  Private
const updateUser = [
  uploadAvatar,
  ...updateRules,
  async (req, res, next) => {
    if (!validate(req, res)) return;

    try {
      // Only allow users to update their own profile
      if (req.params.id !== req.user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this profile' });
      }

      const { name, bio } = req.body;
      const updateFields = {};
      if (name !== undefined) updateFields.name = name;
      if (bio !== undefined) updateFields.bio = bio;

      if (req.file) {
        updateFields.profilePic = `/uploads/${req.file.filename}`;
      }

      const user = await User.findByIdAndUpdate(
        req.params.id,
        { $set: updateFields },
        { new: true, runValidators: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          bio: user.bio,
          profilePic: user.profilePic || '',
          createdAt: user.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  },
];

// @desc    Get followers list of a user
// @route   GET /api/users/:id/followers
// @access  Public
const getFollowers = async (req, res, next) => {
  try {
    const records = await Follower.find({ followingId: req.params.id })
      .populate('followerId', 'name profilePic')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const users = records.map((r) => ({
      _id: r.followerId?._id,
      name: r.followerId?.name || 'User',
      profilePic: r.followerId?.profilePic || '',
    }));
    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get following list of a user
// @route   GET /api/users/:id/following
// @access  Public
const getFollowing = async (req, res, next) => {
  try {
    const records = await Follower.find({ followerId: req.params.id })
      .populate('followingId', 'name profilePic')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const users = records.map((r) => ({
      _id: r.followingId?._id,
      name: r.followingId?.name || 'User',
      profilePic: r.followingId?.profilePic || '',
    }));
    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUser, updateUser, updateRules, getFollowers, getFollowing };
