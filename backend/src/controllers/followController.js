const Follower = require('../models/Follower');

// @desc    Follow a user
// @route   POST /api/follow/:userId
// @access  Private
const followUser = async (req, res, next) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id.toString();

    if (targetUserId === currentUserId) {
      return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
    }

    const existingFollow = await Follower.findOne({
      followerId: currentUserId,
      followingId: targetUserId,
    });

    if (existingFollow) {
      return res.status(409).json({ success: false, message: 'You are already following this user' });
    }

    await Follower.create({ followerId: currentUserId, followingId: targetUserId });

    const followerCount = await Follower.countDocuments({ followingId: targetUserId });

    res.status(201).json({ success: true, message: 'User followed successfully', followerCount });
  } catch (error) {
    next(error);
  }
};

// @desc    Unfollow a user
// @route   DELETE /api/unfollow/:userId
// @access  Private
const unfollowUser = async (req, res, next) => {
  try {
    const targetUserId = req.params.userId;
    const currentUserId = req.user._id.toString();

    const result = await Follower.findOneAndDelete({
      followerId: currentUserId,
      followingId: targetUserId,
    });

    if (!result) {
      return res.status(404).json({ success: false, message: 'Follow record not found' });
    }

    const followerCount = await Follower.countDocuments({ followingId: targetUserId });

    res.status(200).json({ success: true, message: 'User unfollowed successfully', followerCount });
  } catch (error) {
    next(error);
  }
};

module.exports = { followUser, unfollowUser };
