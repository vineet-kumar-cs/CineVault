const express = require('express');
const router = express.Router();
const { loginUser, signupUser, updateProfile } = require('../controllers/authController');

router.post('/login', loginUser);
router.post('/signup', signupUser);
router.put('/user/:id', updateProfile);

module.exports = router;
