import { Router } from 'express';

const router = Router();

// GET /api/user/profile - Get user profile
router.get('/profile', (req, res) => {
  res.json({ message: 'User profile endpoint - Coming soon' });
});

// PUT /api/user/profile - Update user profile
router.put('/profile', (req, res) => {
  res.json({ message: 'Update user profile endpoint - Coming soon' });
});

export default router; 