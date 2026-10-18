const express = require('express');
const systemController = require('../controllers/systemController');

const router = express.Router();

router.get('/status', systemController.getStatus);
router.post('/clean-reset', systemController.cleanReset);

module.exports = router;
