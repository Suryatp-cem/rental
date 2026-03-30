const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookings');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');

router.use(authMiddleware);

router.post('/', bookingController.createBooking);
router.get('/user/:userId', bookingController.getUserBookings);
router.get('/all', adminMiddleware, bookingController.getAllBookings);
router.get('/booking-requests', adminMiddleware, bookingController.getBookingRequests);
router.get('/pending-payments', adminMiddleware, bookingController.getPendingPayments);
router.put('/confirm-payment/:id', adminMiddleware, bookingController.confirmPayment);
router.put('/cancel/:id', bookingController.cancelBooking);
router.put('/return/:id', bookingController.returnVehicle);

// New return vehicle routes
router.post('/return-vehicle', adminMiddleware, bookingController.processReturn);
router.get('/return-by-booking/:bookingId', adminMiddleware, bookingController.getReturnByBooking);
router.get('/return-by-id/:id', adminMiddleware, bookingController.getReturnById);

module.exports = router;
