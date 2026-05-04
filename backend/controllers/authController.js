const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  sendRegistrationEmail
} = require('../utils/emailService');

// Helper: Generate tokens
const generateTokens = (userId, role) => {
  const accessToken = jwt.sign(
    { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }   // Short-lived access token
  );

  const refreshToken = jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }    // Longer-lived refresh token
  );

  return { accessToken, refreshToken };
};

// Helper: Set cookies
const setCookies = (res, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure:   isProduction,       // HTTPS only in production
    sameSite: isProduction ? 'none' : 'strict',
    // ✅ 'none' required for cross-origin cookies
    // Frontend on Vercel, Backend on Render = cross-origin
    maxAge: 15 * 60 * 1000
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure:   isProduction,
    sameSite: isProduction ? 'none' : 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
};

// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, specialization, licenseNumber } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists'
      });
    }

    // Create user (password hashed in pre-save hook)
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'patient',
      specialization: role === 'doctor' ? specialization : undefined,
      licenseNumber: role === 'doctor' ? licenseNumber : undefined,
      isApproved: role === 'doctor' ? false : true  // Doctors need admin approval
    });

    // Doctors must wait for approval — no cookies set for them
    if (role !== 'doctor') {
      const { accessToken, refreshToken } = generateTokens(
        user._id,
        user.role
      );
      user.refreshTokens.push(refreshToken);
      await user.save({ validateBeforeSave: false });
      setCookies(res, accessToken, refreshToken);
    }

    if (user.role === 'doctor') {
      // Don't await — send in background so registration
      // doesn't slow down or fail if email fails
      sendRegistrationEmail(user).catch(err =>
        console.error('Registration email failed:', err.message)
      );
    }

    res.status(201).json({
      success: true,
      message: role === 'doctor'
        ? 'Registration successful. Await admin approval to access doctor features.'
        : 'Registration successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    const user = await User.findByCredentials(email, password);

    if (!user.isApproved && user.role === 'doctor') {
      return res.status(403).json({
        success: false,
        message: 'Your doctor account is pending approval'
      });
    }

    const { accessToken, refreshToken } = generateTokens(user._id, user.role);

    // Add refresh token to user's list (supports multiple devices)
    user.refreshTokens.push(refreshToken);
    // Keep only last 5 tokens (cleanup)
    if (user.refreshTokens.length > 5) {
      user.refreshTokens = user.refreshTokens.slice(-5);
    }
    await user.save({ validateBeforeSave: false });

    setCookies(res, accessToken, refreshToken);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        specialization: user.specialization
      }
    });

  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
};

// @route   POST /api/auth/refresh-token
exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'No refresh token' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user || !user.refreshTokens.includes(refreshToken)) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = generateTokens(user._id, user.role);

    // Rotate refresh token (security best practice)
    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
    user.refreshTokens.push(newRefreshToken);
    await user.save({ validateBeforeSave: false });

    setCookies(res, newAccessToken, newRefreshToken);

    res.json({ success: true, message: 'Token refreshed' });

  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
};

// @route   POST /api/auth/logout
exports.logout = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;

    if (refreshToken) {
      const user = await User.findById(req.user._id);
      user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
      await user.save({ validateBeforeSave: false });
    }

    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};