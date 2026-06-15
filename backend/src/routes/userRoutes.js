const express = require('express');
const router = express.Router();
const { getUser, updateUser, updateRules, getFollowers, getFollowing } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.get('/:id', getUser);
router.put('/:id', protect, updateRules, updateUser);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);

module.exports = router;
