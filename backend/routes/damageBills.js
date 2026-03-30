const express = require('express');
const router = express.Router();
const damageBillController = require('../controllers/damageBills');
const { adminMiddleware } = require('../middlewares/auth');

// All routes require admin authentication
router.post('/', damageBillController.createDamageBill);
router.get('/all', damageBillController.getAllDamageBills);
router.get('/:id', damageBillController.getDamageBillById);
router.get('/booking/:bookingId', damageBillController.getDamageBillByBooking);
router.put('/:id/status', damageBillController.updateDamageBillStatus);
router.delete('/:id', damageBillController.deleteDamageBill);

module.exports = router;
