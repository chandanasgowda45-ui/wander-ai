const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide your name']
  },
  email: {
    type: String,
    required: [true, 'Please provide your email'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[\w.-]+@[\w.-]+\.[a-zA-Z]{2,6}$/, 'Please provide a valid email address']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false // Do not return password by default
  },
  preferredLanguage: {
    type: String,
    default: 'en'
  },
  savedAttractions: {
    type: Array,
    default: []
  },
  favoritePlaces: {
    type: Array,
    default: []
  },
  savedRoutes: {
    type: Array,
    default: []
  },
  searchHistory: {
    type: Array,
    default: []
  },
  recentDestinations: {
    type: Array,
    default: []
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  // Only hash if password is modified
  if (!this.isModified('password')) return next();

  // Hash password with cost of 12
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Instance method to check password
userSchema.methods.correctPassword = async function (candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

// Create index on email for fast lookups
userSchema.index({ email: 1 });

const User = mongoose.model('User', userSchema);
module.exports = User;
