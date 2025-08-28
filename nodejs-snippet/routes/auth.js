const express = require('express');
const User = require('../models/User');
const { isGuest } = require('../middleware/auth');
const router = express.Router();

// Validation helper
const validateInput = (data) => {
  const errors = [];
  
  if (!data.username || data.username.length < 3 || data.username.length > 30) {
    errors.push('Username must be between 3 and 30 characters');
  }
  
  if (!data.email || !/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(data.email)) {
    errors.push('Please enter a valid email address');
  }
  
  if (!data.password || data.password.length < 6) {
    errors.push('Password must be at least 6 characters');
  }
  
  return errors;
};

// Register page
router.get('/register', isGuest, (req, res) => {
  res.sendFile('register.html', { root: './views' });
});

// Login page
router.get('/login', isGuest, (req, res) => {
  res.sendFile('login.html', { root: './views' });
});

// Register user
router.post('/register', isGuest, async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // Validation
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    const validationErrors = validateInput({ username, email, password });
    if (validationErrors.length > 0) {
      return res.status(400).json({ error: validationErrors[0] });
    }
    
    // Check if user exists
    const existingUser = await User.exists(email, username);
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email or username already exists' });
    }
    
    // Create user
    const userId = await User.create({ username, email, password });
    
    // Create session
    req.session.userId = userId;
    req.session.username = username;
    
    res.status(201).json({ 
      message: 'Registration successful',
      redirect: '/home'
    });
    
  } catch (error) {
    console.error('Registration error:', error);
    
    // Handle duplicate key error
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'User with this email or username already exists' });
    }
    
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login user
router.post('/login', isGuest, async (req, res) => {
  try {
    const { login, password } = req.body;
    
    if (!login || !password) {
      return res.status(400).json({ error: 'Login and password are required' });
    }
    
    // Find user by email or username
    const user = await User.findByLogin(login);
    
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Create session
    req.session.userId = user.id;
    req.session.username = user.username;
    
    res.json({ 
      message: 'Login successful',
      redirect: '/home'
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.clearCookie('express.sid');
    res.json({ message: 'Logged out successfully', redirect: '/auth/login' });
  });
});

module.exports = router;