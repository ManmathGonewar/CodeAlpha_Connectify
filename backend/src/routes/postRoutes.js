const express = require('express');
const router = express.Router();
const { getPosts, createPost, deletePost } = require('../controllers/postController');
const { protect } = require('../middleware/auth');

// Optional auth on GET so likedByMe can be populated if token present
router.get('/', (req, res, next) => {
  // Attach user from token if present, but don't block if missing
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const jwt = require('jsonwebtoken');
    const User = require('../models/User');
    try {
      const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
      User.findById(decoded.id)
        .select('-password')
        .then((user) => {
          req.user = user;
          next();
        })
        .catch(() => next());
    } catch {
      next();
    }
  } else {
    next();
  }
}, getPosts);

// createPost is now an array of middleware (multer + validators + handler)
router.post('/', protect, ...createPost);
router.delete('/:id', protect, deletePost);

module.exports = router;
