import { Router } from 'express';

const router = Router();

// POST /api/blockchain/verify - Verify STRK transaction
router.post('/verify', (req, res) => {
  res.json({ message: 'Blockchain verify endpoint - Coming soon' });
});

export default router; 