const express = require('express');
const { isAuthenticated } = require('../middleware/auth');
const User = require('../models/User');
const router = express.Router();

// Root redirect
router.get('/', (req, res) => {
  if (req.session && req.session.userId) {
    res.redirect('/home');
  } else {
    res.redirect('/auth/login');
  }
});

// Home page (protected)
router.get('/home', isAuthenticated, (req, res) => {
  res.sendFile('home.html', { root: './views' });
});

// API endpoint for user info
router.get('/api/user', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      userId: user.id,
      username: user.username,
      email: user.email,
      createdAt: user.created_at
    });
  } catch (error) {
    console.error('User fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch user information' });
  }
});

module.exports = router;