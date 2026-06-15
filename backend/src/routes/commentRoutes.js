const express = require('express');
const router = express.Router();
const { addComment, getComments, addCommentRules } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');

router.post('/', protect, addCommentRules, addComment);
router.get('/:postId', getComments);

module.exports = router;
