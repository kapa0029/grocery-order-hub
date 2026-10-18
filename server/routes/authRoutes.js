const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/manager', authController.verifyManagerPin);
router.post('/reset-manager-password', authController.resetManagerPassword);
router.post('/clerk-reset-password', authController.clerkResetPassword);
router.post('/member-lookup', authController.memberLookup);

module.exports = router;
