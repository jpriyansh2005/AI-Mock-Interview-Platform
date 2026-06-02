const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema
 *
 * Security:
 *   - password field has select:false — never returned in queries by default
 *   - pre-save hook hashes password via bcryptjs (salt rounds: 12)
 *   - toJSON strips password from all serialized responses
 *   - comparePassword is the sole way to validate credentials
 */
const userSchema = new mongoose.Schema(
  {
    // ── Identity ──────────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // NEVER returned in queries
    },

    // ── Profile ───────────────────────────────────────────────
    avatar: {
      type: String,
      default: '',
    },

    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },

    // ── Interview Statistics (future use) ─────────────────────
    totalInterviews: {
      type: Number,
      default: 0,
      min: 0,
    },

    averageScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    // Legacy alias kept for backward compatibility
    interviewsCompleted: {
      type: Number,
      default: 0,
    },

    // ── Security & Password Recovery ──────────────────────────
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    passwordResetUsed: {
      type: Boolean,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true, // createdAt + updatedAt auto-managed
  }
);

// ── Pre-save hook: hash password before any save ──────────────
userSchema.pre('save', async function (next) {
  // Only re-hash if the password field was actually changed
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Instance method: verify a candidate password ──────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  // 'this.password' is available here because we explicitly select it in login query
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Serialization: strip sensitive fields from JSON output ─────
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
