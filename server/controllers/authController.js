const User = require('../models/User');

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

// POST /login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    if (user.password !== password) {
      return res.status(400).json({ error: 'Wrong password' });
    }

    res.status(200).json({ mess: 'Login successful', value: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /signup
const signupUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existUser = await User.findOne({ email });

    if (existUser) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const user = new User({ name, email, password });
    await user.save();

    console.log('New user:', user.email);
    res.status(201).json({ mess: 'Registered successfully', value: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// PUT /user/:id
const updateProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { name: name.trim() },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({ mess: 'Profile updated', value: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { loginUser, signupUser, updateProfile };
