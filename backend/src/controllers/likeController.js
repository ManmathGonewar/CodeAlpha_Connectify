const Like = require('../models/Like');
const Post = require('../models/Post');

// @desc    Like a post
// @route   POST /api/likes/:postId
// @access  Private
const likePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const existingLike = await Like.findOne({
      postId: req.params.postId,
      userId: req.user._id,
    });

    if (existingLike) {
      return res.status(409).json({ success: false, message: 'You have already liked this post' });
    }

    await Like.create({ postId: req.params.postId, userId: req.user._id });
    const likeCount = await Like.countDocuments({ postId: req.params.postId });

    res.status(201).json({ success: true, message: 'Post liked', likeCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Unlike a post
// @route   DELETE /api/likes/:postId
// @access  Private
const unlikePost = async (req, res, next) => {
  try {
    const result = await Like.findOneAndDelete({
      postId: req.params.postId,
      userId: req.user._id,
    });

    if (!result) {
      return res.status(404).json({ success: false, message: 'Like not found' });
    }

    const likeCount = await Like.countDocuments({ postId: req.params.postId });

    res.status(200).json({ success: true, message: 'Post unliked', likeCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Get list of users who liked a post
// @route   GET /api/likes/:postId
// @access  Public
const getLikers = async (req, res, next) => {
  try {
    const likes = await Like.find({ postId: req.params.postId })
      .populate('userId', 'name profilePic')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    const users = likes.map((l) => ({
      _id: l.userId?._id,
      name: l.userId?.name || 'User',
      profilePic: l.userId?.profilePic || '',
    }));
    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get list of likes received on the current user's posts
// @route   GET /api/likes/received
// @access  Private
const getReceivedLikes = async (req, res, next) => {
  try {
    const posts = await Post.find({ userId: req.user._id }).select('_id content');
    const postIds = posts.map(p => p._id);

    const likes = await Like.find({
      postId: { $in: postIds },
      userId: { $ne: req.user._id },
    })
      .populate('userId', 'name profilePic')
      .populate('postId', 'content imageUrl')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, likes });
  } catch (error) {
    next(error);
  }
};

module.exports = { likePost, unlikePost, getLikers, getReceivedLikes };
