const express = require('express');
const router = express.Router();
const { likePost, unlikePost, getLikers, getReceivedLikes } = require('../controllers/likeController');
const { protect } = require('../middleware/auth');

router.get('/received', protect, getReceivedLikes);
router.get('/:postId', getLikers);            // public — who liked
router.post('/:postId', protect, likePost);
router.delete('/:postId', protect, unlikePost);

module.exports = router;
