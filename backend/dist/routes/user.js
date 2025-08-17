"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
router.get('/profile', (req, res) => {
    res.json({ message: 'User profile endpoint - Coming soon' });
});
router.put('/profile', (req, res) => {
    res.json({ message: 'Update user profile endpoint - Coming soon' });
});
exports.default = router;
//# sourceMappingURL=user.js.map