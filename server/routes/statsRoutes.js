const express = require('express');
const statsController = require('../controllers/statsController');
const { authenticateUser } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticateUser, statsController.getStats);

module.exports = router;
