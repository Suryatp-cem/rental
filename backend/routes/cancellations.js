const express = require('express');
const router = express.Router();
const cancellationController = require('../controllers/cancellations');
const { authMiddleware } = require('../middlewares/auth');

// All routes require authentication
router.use(authMiddleware);

// Create a new cancellation
router.post('/', cancellationController.createCancellation);

// Get cancellation by booking ID
router.get('/booking/:bookingId', cancellationController.getCancellationByBooking);

// Get all cancellations for user
router.get('/', cancellationController.getUserCancellations);

module.exports = router;
