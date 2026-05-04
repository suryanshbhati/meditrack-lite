const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * TEACHING POINT: JWT Authentication Flow
 * 
 * 1. User logs in → server creates JWT with { userId, role, iat, exp }
 * 2. Client stores JWT in httpOnly cookie (more secure than localStorage)
 * 3. Every request sends the cookie automatically
 * 4. This middleware verifies the JWT on protected routes
 * 
 * Why httpOnly cookies vs localStorage?
 * - localStorage is accessible by JavaScript → XSS attacks can steal it
 * - httpOnly cookies are NOT accessible by JS → XSS-safe
 */

const protect = async (req, res, next) => {
  try {
    let token = req.cookies?.accessToken;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.userId)
      .select('-password -refreshTokens');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token invalid — user no longer exists'
      });
    }

    // ✅ Extra safety: Block unapproved doctors at middleware level
    // Even if somehow they have a valid token
    if (user.role === 'doctor' && !user.isApproved) {
      return res.status(403).json({
        success: false,
        message: 'Your doctor account is pending admin approval'
      });
    }

    req.user = user;
    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message:  'Token expired',
        code:     'TOKEN_EXPIRED'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error in auth middleware'
    });
  }
};

module.exports = { protect };