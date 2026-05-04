const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false  // Never return password in queries by default
  },
  role: {
    type: String,
    enum: ['patient', 'doctor', 'admin'],
    default: 'patient'
  },
  avatar: {
    type: String,
    default: ''
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  refreshTokens: [String],  // Store multiple refresh tokens (multi-device)
  
  // Doctor-specific fields
  specialization: {
    type: String,
    default: ''
  },
  licenseNumber: {
    type: String,
    default: ''
  },
  isApproved: {         // Admin approves doctors
    type: Boolean,
    default: false
  }
}, {
  timestamps: true      // Automatically adds createdAt and updatedAt
});

// ===== PRE-SAVE HOOK: Hash password before saving =====
// This runs automatically before every .save() call
userSchema.pre('save', async function() {
  // Only hash if password was modified (not on other updates)
  if (!this.isModified('password')) return;
  
  // bcrypt salt rounds: 12 is the sweet spot (secure but not too slow)
  // Higher = more secure but slower. 10=~100ms, 12=~400ms, 14=~1.5s
  this.password = await bcrypt.hash(this.password, 12);
});

// ===== INSTANCE METHOD: Compare passwords =====
userSchema.methods.comparePassword = async function(candidatePassword) {
  // 'this.password' won't be available unless we explicitly select it
  return await bcrypt.compare(candidatePassword, this.password);
};

// ===== STATIC METHOD: Find by email with password =====
userSchema.statics.findByCredentials = async function(email, password) {
  const user = await this.findOne({ email }).select('+password');
  if (!user) throw new Error('Invalid credentials');
  
  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new Error('Invalid credentials');
  
  return user;
};

module.exports = mongoose.model('User', userSchema);