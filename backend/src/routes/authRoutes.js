const express = require('express');
const router = express.Router();
const { register, login, logout, registerRules, loginRules } = require('../controllers/authController');

router.post('/register', registerRules, register);
router.post('/login', loginRules, login);
router.post('/logout', logout);

module.exports = router;
