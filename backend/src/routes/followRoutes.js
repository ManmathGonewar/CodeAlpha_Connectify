const express = require('express');
const router = express.Router();
const { followUser, unfollowUser } = require('../controllers/followController');
const { protect } = require('../middleware/auth');

router.post('/:userId', protect, followUser);
router.delete('/:userId', protect, unfollowUser);

module.exports = router;
