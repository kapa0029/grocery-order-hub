const express = require('express');
const orderController = require('../controllers/orderController');
const { authenticateUser, requireManager } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', authenticateUser, orderController.getOrders);
router.get('/archived', authenticateUser, orderController.getArchivedOrders);
router.get('/:id', authenticateUser, orderController.getOrderById);
router.post('/', authenticateUser, orderController.createOrder);
router.patch('/:id', authenticateUser, orderController.updateOrder);
router.put('/:id', authenticateUser, orderController.updateOrder);
router.delete('/:id', authenticateUser, orderController.deleteOrder);
router.post('/:id/restore', authenticateUser, orderController.restoreOrder);
router.post('/purge', authenticateUser, requireManager, orderController.purgeOrders);

module.exports = router;
