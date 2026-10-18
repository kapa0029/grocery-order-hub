const express = require('express');
const storeController = require('../controllers/storeController');

const router = express.Router();

router.get('/', storeController.getStores);
router.post('/', storeController.createStore);
router.delete('/:id', storeController.deleteStore);

module.exports = router;
