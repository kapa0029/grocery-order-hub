const express = require('express');
const staffController = require('../controllers/staffController');

const router = express.Router();

router.get('/', staffController.getStaff);
router.post('/', staffController.createStaff);
router.delete('/:id', staffController.deleteStaff);
router.post('/:id/reset-password', staffController.resetPassword);

module.exports = router;
