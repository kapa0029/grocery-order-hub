const express = require('express');
const authController = require('../controllers/authController');
const { authenticateUser } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/verify-email', authController.verifyEmail);
router.post('/resend-email-verification', authController.resendEmailVerification);
router.post('/clerk-reset-password', authController.clerkResetPassword);
router.post('/member-lookup', authController.memberLookup);
router.delete('/account', authenticateUser, authController.deleteAccount);
router.post('/delete-account', authenticateUser, authController.deleteAccount);
router.post('/verify-session', authenticateUser, authController.verifySession);

module.exports = router;
