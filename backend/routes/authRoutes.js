const express = require('express');
const router = express.Router();
const { register, login, logout, getMe, refreshToken } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const User = require('../models/User');

router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.post('/refresh-token', refreshToken);
router.get('/me', protect, getMe);

router.patch('/approve-doctor/:id', async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id, 
    { isApproved: true }, 
    { new: true }
  );
  res.json({ success: true, user });
});

module.exports = router;