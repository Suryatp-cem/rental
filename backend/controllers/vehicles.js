const db = require('../config/db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, '../uploads/vehicles');
        // Ensure directory exists
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'vehicle-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: function (req, file, cb) {
        const filetypes = /jpeg|jpg|png|gif|webp/;
        const mimetype = filetypes.test(file.mimetype);
        const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
        
        if (mimetype && extname) {
            return cb(null, true);
        }
        cb(new Error('Only image files are allowed!'));
    }
});

exports.upload = upload;

exports.getAllVehicles = async (req, res) => {
    try {
        const { type, fuelType, types, fuels, minPrice, maxPrice, location, pickupLocation, dropoffLocation, seats, search, sortBy, sortDir, pickupDate, returnDate } = req.query;

        // With dates: availability = calendar only (ignore stale isAvailable=0).
        // Without dates: use isAvailable for "off fleet" hint.
        // Overlap uses actual return_date from vehicle_returns when set (early return frees the car).
        let query = 'SELECT *, CASE ';
        let params = [];

        if (pickupDate && returnDate) {
            query += `WHEN EXISTS (
                SELECT 1 FROM bookings b
                WHERE b.vehicle_id = vehicles.id
                AND b.status IN ('PENDING', 'CONFIRMED')
                AND (
                    (b.pickupDate <= ? AND COALESCE(
                        (SELECT MAX(vr.return_date) FROM vehicle_returns vr WHERE vr.booking_id = b.id),
                        b.returnDate
                    ) > ?)
                    OR (b.pickupDate = b.returnDate AND b.pickupDate = ? AND b.pickupDate = ?)
                )
            ) THEN 0 `;
            params.push(returnDate, pickupDate, pickupDate, returnDate);
            query += 'ELSE 1 END AS computed_available FROM vehicles WHERE 1=1';
        } else {
            query += `WHEN vehicles.isAvailable = 0 THEN 0 ELSE 1 END AS computed_available FROM vehicles WHERE 1=1`;
        }


        // Legacy single filter support
        if (type) {
            query += ' AND type = ?';
            params.push(type);
        }
        if (fuelType) {
            query += ' AND fuelType = ?';
            params.push(fuelType);
        }

        // New multi-filter support
        if (types) {
            const typesArray = types.split(',');
            query += ` AND type IN (${typesArray.map(() => '?').join(',')})`;
            params.push(...typesArray);
        }
        if (fuels) {
            const fuelsArray = fuels.split(',');
            query += ` AND fuelType IN (${fuelsArray.map(() => '?').join(',')})`;
            params.push(...fuelsArray);
        }

        if (minPrice) {
            query += ' AND pricePerDay >= ?';
            params.push(minPrice);
        }
        if (maxPrice) {
            query += ' AND pricePerDay <= ?';
            params.push(maxPrice);
        }
        if (location) {
            query += ' AND location LIKE ?';
            params.push(`%${location}%`);
        }
        // Filter by pickup location
        if (pickupLocation && dropoffLocation && pickupLocation !== dropoffLocation) {
            // Show vehicles available at either location (for one-way rentals)
            query += ' AND (location LIKE ? OR location LIKE ?)';
            params.push(`%${pickupLocation}%`, `%${dropoffLocation}%`);
        } else if (pickupLocation) {
            query += ' AND location LIKE ?';
            params.push(`%${pickupLocation}%`);
        } else if (dropoffLocation) {
            query += ' AND location LIKE ?';
            params.push(`%${dropoffLocation}%`);
        }
        if (seats) {
            query += ' AND seats >= ?';
            params.push(seats);
        }
        if (search) {
            query += ' AND (name LIKE ? OR brand LIKE ? OR description LIKE ?)';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        // Sorting
        const allowedSortFields = ['pricePerDay', 'name', 'created_at', 'brand', 'rating', 'seats'];
        const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
        const sortDirection = sortDir === 'desc' ? 'DESC' : 'ASC';

        query += ` ORDER BY ${sortField} ${sortDirection}`;

        const [rows] = await db.execute(query, params);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching vehicles' });
    }
};

exports.getVehicleById = async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM vehicles WHERE id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }
        const vehicle = rows[0];
        const { pickupDate, returnDate } = req.query;

        let computed = 1;
        if (pickupDate && returnDate) {
            const [overlap] = await db.execute(
                `SELECT 1 FROM bookings b
                 WHERE b.vehicle_id = ?
                 AND b.status IN ('PENDING', 'CONFIRMED')
                 AND (
                    (b.pickupDate <= ? AND COALESCE(
                        (SELECT MAX(vr.return_date) FROM vehicle_returns vr WHERE vr.booking_id = b.id),
                        b.returnDate
                    ) > ?)
                    OR (b.pickupDate = b.returnDate AND b.pickupDate = ? AND b.pickupDate = ?)
                 )
                 LIMIT 1`,
                [req.params.id, returnDate, pickupDate, pickupDate, returnDate]
            );
            computed = overlap.length > 0 ? 0 : 1;
        } else {
            const [noActiveButDisabled] = await db.execute(
                `SELECT 1 FROM vehicles v
                 WHERE v.id = ? AND v.isAvailable = 0`,
                [req.params.id]
            );
            computed = noActiveButDisabled.length > 0 ? 0 : 1;
        }

        vehicle.computed_available = computed;
        res.json(vehicle);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching vehicle' });
    }
};

exports.addVehicle = async (req, res) => {
    const { name, brand, type, fuelType, seats, transmission, mileage, location, pricePerDay, description, image_url } = req.body;
    try {
        const [result] = await db.execute(
            'INSERT INTO vehicles (name, brand, type, fuelType, seats, transmission, mileage, location, pricePerDay, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                name,
                brand || null,
                type,
                fuelType || null,
                seats || null,
                transmission || null,
                mileage || null,
                location || null,
                pricePerDay,
                description || null,
                image_url || null
            ]
        );
        res.status(201).json({ id: result.insertId, message: 'Vehicle added successfully' });
    } catch (err) {
        console.error('Error adding vehicle:', err);
        res.status(500).json({ error: 'Server error adding vehicle' });
    }
};

exports.updateVehicle = async (req, res) => {
    const { name, brand, type, fuelType, seats, transmission, mileage, location, pricePerDay, description, image_url, isAvailable } = req.body;
    try {
        await db.execute(
            'UPDATE vehicles SET name=?, brand=?, type=?, fuelType=?, seats=?, transmission=?, mileage=?, location=?, pricePerDay=?, description=?, image_url=?, isAvailable=? WHERE id=?',
            [
                name,
                brand || null,
                type,
                fuelType || null,
                seats || null,
                transmission || null,
                mileage || null,
                location || null,
                pricePerDay,
                description || null,
                image_url || null,
                isAvailable === undefined ? 1 : isAvailable,
                req.params.id
            ]
        );
        res.json({ message: 'Vehicle updated successfully' });
    } catch (err) {
        console.error('Error updating vehicle:', err);
        res.status(500).json({ error: 'Server error updating vehicle' });
    }
};

exports.deleteVehicle = async (req, res) => {
    try {
        await db.execute('DELETE FROM vehicles WHERE id = ?', [req.params.id]);
        res.json({ message: 'Vehicle deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting vehicle' });
    }
};

// Get all images for a vehicle
exports.getVehicleImages = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM vehicle_images WHERE vehicle_id = ? ORDER BY is_primary DESC, created_at DESC',
            [req.params.id]
        );
        res.json(rows);
    } catch (err) {
        console.error('Error fetching vehicle images:', err);
        res.status(500).json({ error: 'Server error fetching vehicle images' });
    }
};

// Add image to vehicle
exports.addVehicleImage = async (req, res) => {
    const { image_url, is_primary } = req.body;
    const vehicle_id = req.params.id;
    
    try {
        // If setting as primary, unset other primary images first
        if (is_primary) {
            await db.execute(
                'UPDATE vehicle_images SET is_primary = FALSE WHERE vehicle_id = ?',
                [vehicle_id]
            );
        }
        
        const [result] = await db.execute(
            'INSERT INTO vehicle_images (vehicle_id, image_url, is_primary) VALUES (?, ?, ?)',
            [vehicle_id, image_url, is_primary || false]
        );
        
        res.status(201).json({ id: result.insertId, message: 'Image added successfully' });
    } catch (err) {
        console.error('Error adding vehicle image:', err);
        res.status(500).json({ error: 'Server error adding vehicle image' });
    }
};

// Delete vehicle image
exports.deleteVehicleImage = async (req, res) => {
    try {
        await db.execute('DELETE FROM vehicle_images WHERE id = ?', [req.params.imageId]);
        res.json({ message: 'Image deleted successfully' });
    } catch (err) {
        console.error('Error deleting vehicle image:', err);
        res.status(500).json({ error: 'Server error deleting vehicle image' });
    }
};

// Set image as primary
exports.setPrimaryImage = async (req, res) => {
    const vehicle_id = req.params.id;
    const image_id = req.params.imageId;
    
    try {
        // Unset all primary images for this vehicle
        await db.execute(
            'UPDATE vehicle_images SET is_primary = FALSE WHERE vehicle_id = ?',
            [vehicle_id]
        );
        
        // Set the selected image as primary
        await db.execute(
            'UPDATE vehicle_images SET is_primary = TRUE WHERE id = ? AND vehicle_id = ?',
            [image_id, vehicle_id]
        );
        
        res.json({ message: 'Primary image updated successfully' });
    } catch (err) {
        console.error('Error setting primary image:', err);
        res.status(500).json({ error: 'Server error setting primary image' });
    }
};

// Upload image file for vehicle
exports.uploadVehicleImage = async (req, res) => {
    const vehicle_id = req.params.id;
    const is_primary = req.body.is_primary === 'true';
    
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        
        // Generate the URL for the uploaded file
        const image_url = `/uploads/vehicles/${req.file.filename}`;
        
        // If setting as primary, unset other primary images first
        if (is_primary) {
            await db.execute(
                'UPDATE vehicle_images SET is_primary = FALSE WHERE vehicle_id = ?',
                [vehicle_id]
            );
        }
        
        // Save to database
        const [result] = await db.execute(
            'INSERT INTO vehicle_images (vehicle_id, image_url, is_primary) VALUES (?, ?, ?)',
            [vehicle_id, image_url, is_primary]
        );
        
        res.status(201).json({ 
            id: result.insertId, 
            image_url: image_url,
            message: 'Image uploaded successfully' 
        });
    } catch (err) {
        console.error('Error uploading vehicle image:', err);
        res.status(500).json({ error: 'Server error uploading vehicle image' });
    }
};
