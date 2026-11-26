const express = require('express');
const staffController = require('../controllers/staffController');
const { authenticateUser, requireManager } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticateUser, requireManager, staffController.getStaff);
router.post('/', authenticateUser, requireManager, staffController.createStaff);
router.patch('/:id', authenticateUser, requireManager, staffController.updateStaff);
router.put('/:id', authenticateUser, requireManager, staffController.updateStaff);
router.delete('/:id', authenticateUser, requireManager, staffController.deleteStaff);

module.exports = router;
