const express = require('express');
const storeController = require('../controllers/storeController');
const { authenticateUser, requireManager } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticateUser, storeController.getStores);
router.post('/', authenticateUser, requireManager, storeController.createStore);
router.delete('/:id', authenticateUser, requireManager, storeController.deleteStore);

module.exports = router;
