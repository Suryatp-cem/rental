const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicles');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');

// Public routes
router.get('/', vehicleController.getAllVehicles);
router.get('/:id', vehicleController.getVehicleById);

// Admin only routes
router.post('/', authMiddleware, adminMiddleware, vehicleController.addVehicle);
router.put('/:id', authMiddleware, adminMiddleware, vehicleController.updateVehicle);
router.delete('/:id', authMiddleware, adminMiddleware, vehicleController.deleteVehicle);

// Vehicle images routes
router.get('/:id/images', vehicleController.getVehicleImages);
router.post('/:id/images', authMiddleware, adminMiddleware, vehicleController.addVehicleImage);
router.post('/:id/images/upload', authMiddleware, adminMiddleware, vehicleController.upload.single('image'), vehicleController.uploadVehicleImage);
router.delete('/:id/images/:imageId', authMiddleware, adminMiddleware, vehicleController.deleteVehicleImage);
router.put('/:id/images/:imageId/primary', authMiddleware, adminMiddleware, vehicleController.setPrimaryImage);

module.exports = router;
