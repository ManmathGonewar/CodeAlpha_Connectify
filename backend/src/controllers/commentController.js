const { body } = require('express-validator');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { validate } = require('../utils/validate');

const addCommentRules = [
  body('postId').notEmpty().withMessage('Post ID is required'),
  body('comment')
    .trim()
    .notEmpty()
    .withMessage('Comment text is required')
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters'),
];

// @desc    Add a comment to a post
// @route   POST /api/comments
// @access  Private
const addComment = async (req, res, next) => {
  if (!validate(req, res)) return;

  try {
    const { postId, comment } = req.body;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const newComment = await Comment.create({
      postId,
      userId: req.user._id,
      comment,
    });

    await newComment.populate('userId', 'name profilePic');

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment: newComment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all comments for a post
// @route   GET /api/comments/:postId
// @access  Public
const getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ postId: req.params.postId })
      .sort({ createdAt: -1 })
      .populate('userId', 'name profilePic');

    res.status(200).json({ success: true, comments });
  } catch (error) {
    next(error);
  }
};

module.exports = { addComment, getComments, addCommentRules };
