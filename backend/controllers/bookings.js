const db = require('../config/db');
const emailService = require('../services/emailService');

exports.createBooking = async (req, res) => {
    const { vehicle_id, pickupDate, returnDate, pickupTime, dropoffTime, totalDays, totalCost, pickupLocation, dropoffLocation, advancePaid, transactionId, paymentProof } = req.body;
    const user_id = req.user.id;

    try {
        const [vehicle] = await db.execute('SELECT isAvailable FROM vehicles WHERE id = ?', [vehicle_id]);
        if (vehicle.length === 0) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }

        // Admin maintenance: vehicle disabled and not on any active booking (stale isAvailable=0 is ignored below)
        // Active trip = pending/confirmed and no return processed yet (vehicle still out).
        const [activeForVehicle] = await db.execute(`
            SELECT id FROM bookings 
            WHERE vehicle_id = ? AND status IN ('PENDING', 'CONFIRMED')
            AND NOT EXISTS (SELECT 1 FROM vehicle_returns vr WHERE vr.booking_id = bookings.id)
            LIMIT 1
        `, [vehicle_id]);
        if (!vehicle[0].isAvailable && activeForVehicle.length === 0) {
            return res.status(400).json({ error: 'Vehicle is out of service.' });
        }

        // Calendar: use actual return_date when present (early return); same overlap rules as listing API.
        const [existing] = await db.execute(`
            SELECT id FROM bookings 
            WHERE vehicle_id = ? 
            AND status IN ('PENDING', 'CONFIRMED')
            AND (
                (pickupDate <= ? AND COALESCE(
                    (SELECT MAX(vr.return_date) FROM vehicle_returns vr WHERE vr.booking_id = bookings.id),
                    returnDate
                ) > ?)
                OR (pickupDate = returnDate AND pickupDate = ? AND pickupDate = ?)
            )
        `, [vehicle_id, returnDate, pickupDate, pickupDate, returnDate]);

        if (existing.length > 0) {
            return res.status(400).json({ error: 'Vehicle is not available for these dates (already booked).' });
        }

        // Set initial status based on whether payment proof is uploaded
        const initialStatus = paymentProof ? 'PENDING' : 'CONFIRMED';
        const paymentStatus = paymentProof ? 'PENDING' : 'CONFIRMED';

        const [result] = await db.execute(
            'INSERT INTO bookings (user_id, vehicle_id, pickupDate, returnDate, pickupTime, dropoffTime, totalDays, totalCost, pickupLocation, dropoffLocation, advancePaid, securityDeposit, transactionId, paymentProof, status, paymentStatus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [user_id, vehicle_id, pickupDate, returnDate, pickupTime || null, dropoffTime || null, totalDays, totalCost, pickupLocation, dropoffLocation || null, advancePaid, advancePaid, transactionId, paymentProof || null, initialStatus, paymentStatus]
        );

        // Availability is driven by booking date ranges, not a global isAvailable flag.

        // Get user and vehicle details for email
        const [user] = await db.execute('SELECT email, name FROM users WHERE id = ?', [user_id]);
        const [vehicleDetails] = await db.execute('SELECT name, brand FROM vehicles WHERE id = ?', [vehicle_id]);

        // Send email to admin with payment screenshot if available
        if (paymentProof) {
            try {
                await emailService.sendPaymentNotification({
                    to: process.env.EMAIL_USER || 'rental@example.com',
                    userName: user[0]?.name || 'Customer',
                    userEmail: user[0]?.email || '',
                    vehicleName: vehicleDetails[0]?.name || 'Vehicle',
                    vehicleBrand: vehicleDetails[0]?.brand || '',
                    bookingId: result.insertId,
                    pickupDate,
                    returnDate,
                    totalCost,
                    transactionId,
                    paymentProof
                });
            } catch (emailErr) {
                console.error('Email sending failed:', emailErr);
            }
        }

        res.status(201).json({ id: result.insertId, message: 'Booking created successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error creating booking' });
    }
};

exports.getUserBookings = async (req, res) => {
    try {
        // Enforce that user can only see their own bookings unless admin
        if (req.user.id != req.params.userId && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Unauthorized access' });
        }

        const [rows] = await db.execute(`
            SELECT b.*, v.name as vehicle_name, v.brand as vehicle_brand, v.type as vehicle_type 
            FROM bookings b 
            JOIN vehicles v ON b.vehicle_id = v.id 
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC
        `, [req.params.userId]);

        // Map to nested object structure expected by frontend if needed
        const formattedRows = rows.map(row => ({
            ...row,
            vehicle: {
                id: row.vehicle_id,
                name: row.vehicle_name,
                brand: row.vehicle_brand,
                type: row.vehicle_type
            }
        }));

        res.json(formattedRows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching bookings' });
    }
};

exports.getAllBookings = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT b.*, v.name as vehicle_name, u.name as user_name, u.email as user_email
            FROM bookings b 
            JOIN vehicles v ON b.vehicle_id = v.id 
            JOIN users u ON b.user_id = u.id
            ORDER BY b.created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching all bookings' });
    }
};

// Get booking requests that need admin approval (status = PENDING)
exports.getBookingRequests = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT b.*, v.name as vehicle_name, v.brand as vehicle_brand, 
            u.name as user_name, u.email as user_email, u.phone as user_phone
            FROM bookings b 
            JOIN vehicles v ON b.vehicle_id = v.id 
            JOIN users u ON b.user_id = u.id
            WHERE b.status = 'PENDING'
            ORDER BY b.created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching booking requests' });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        const { cancelReason } = req.body;
        const [rows] = await db.execute('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        const booking = rows[0];
        if (booking.user_id !== req.user.id && req.user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Unauthorized access' });
        }

        await db.execute('UPDATE bookings SET status = ?, cancelReason = ? WHERE id = ?', ['CANCELLED', cancelReason || null, req.params.id]);
        await db.execute('UPDATE vehicles SET isAvailable = 1 WHERE id = ?', [booking.vehicle_id]);
        res.json({ message: 'Booking cancelled successfully', refundAmount: booking.securityDeposit || booking.advancePaid });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error cancelling booking' });
    }
};

// Confirm or reject payment
exports.confirmPayment = async (req, res) => {
    try {
        const { action, cancelReason } = req.body; // 'CONFIRMED' or 'REJECTED'
        const bookingId = req.params.id;

        const [rows] = await db.execute('SELECT * FROM bookings WHERE id = ?', [bookingId]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        const booking = rows[0];

        if (action === 'CONFIRMED') {
            // Update payment status and booking status
            await db.execute(
                'UPDATE bookings SET paymentStatus = ?, status = ? WHERE id = ?',
                ['CONFIRMED', 'CONFIRMED', bookingId]
            );
            res.json({ message: 'Payment confirmed successfully' });
        } else if (action === 'REJECTED') {
            // Update payment status and reject booking
            await db.execute(
                'UPDATE bookings SET paymentStatus = ?, status = ?, cancelReason = ? WHERE id = ?',
                ['REJECTED', 'REJECTED', cancelReason || 'Payment rejected by admin', bookingId]
            );
            res.json({ 
                message: 'Payment rejected and booking cancelled',
                refundAmount: booking.advancePaid || booking.securityDeposit || 0,
                cancelReason: cancelReason || 'Payment rejected by admin'
            });
        } else {
            return res.status(400).json({ error: 'Invalid action' });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating payment status' });
    }
};

// Get pending payment bookings (for admin)
exports.getPendingPayments = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT b.*, v.name as vehicle_name, v.brand as vehicle_brand, v.image as vehicle_image, 
            u.name as user_name, u.email as user_email, u.phone as user_phone
            FROM bookings b 
            JOIN vehicles v ON b.vehicle_id = v.id 
            JOIN users u ON b.user_id = u.id
            WHERE b.paymentStatus = 'PENDING' AND b.status != 'CANCELLED'
            ORDER BY b.created_at DESC
        `);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching pending payments' });
    }
};

exports.returnVehicle = async (req, res) => {
    try {
        const [booking] = await db.execute('SELECT vehicle_id, dropoffLocation, pickupLocation FROM bookings WHERE id = ?', [req.params.id]);
        if (booking.length > 0) {
            const vehicleId = booking[0].vehicle_id;
            const newLocation = booking[0].dropoffLocation || booking[0].pickupLocation;
            if (newLocation) {
                await db.execute('UPDATE vehicles SET location = ?, isAvailable = 1 WHERE id = ?', [newLocation, vehicleId]);
            } else {
                await db.execute('UPDATE vehicles SET isAvailable = 1 WHERE id = ?', [vehicleId]);
            }
        }
        await db.execute('UPDATE bookings SET status = ? WHERE id = ?', ['COMPLETED', req.params.id]);
        res.json({ message: 'Vehicle returned successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error processing return' });
    }
};

// Process vehicle return
exports.processReturn = async (req, res) => {
    try {
        const { 
            booking_id, 
            return_date, 
            delay_days, 
            late_fee, 
            security_deposit, 
            refund_status, 
            refund_reason, 
            vehicle_condition, 
            total_rent, 
            final_amount 
        } = req.body;

        // Insert return record
        // Ensure all values are properly defined
        const returnDateVal = return_date || null;
        const delayDaysVal = delay_days != null ? delay_days : 0;
        const lateFeeVal = late_fee != null ? late_fee : 0;
        const securityDepositVal = security_deposit || 0;
        const refundStatusVal = refund_status || 'NOT_REFUNDED';
        const refundReasonVal = refund_reason || null;
        const vehicleConditionVal = vehicle_condition || 'GOOD';
        const totalRentVal = total_rent || 0;
        const finalAmountVal = final_amount != null ? final_amount : 0;

        const [result] = await db.execute(
            `INSERT INTO vehicle_returns 
            (booking_id, return_date, delay_days, late_fee, security_deposit, refund_status, refund_reason, vehicle_condition, total_rent, final_amount) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [booking_id, returnDateVal, delayDaysVal, lateFeeVal, securityDepositVal, refundStatusVal, refundReasonVal, vehicleConditionVal, totalRentVal, finalAmountVal]
        );

        // Update booking status to COMPLETED
        await db.execute('UPDATE bookings SET status = ? WHERE id = ?', ['COMPLETED', booking_id]);

        // Get vehicle_id from booking and update vehicle availability to available
        const [booking] = await db.execute('SELECT vehicle_id FROM bookings WHERE id = ?', [booking_id]);
        if (booking.length > 0) {
            await db.execute('UPDATE vehicles SET isAvailable = 1 WHERE id = ?', [booking[0].vehicle_id]);
        }

        // Get the inserted record to return
        const [returnRecord] = await db.execute('SELECT * FROM vehicle_returns WHERE id = ?', [result.insertId]);

        res.json({ 
            message: 'Vehicle return processed successfully', 
            return: returnRecord[0] 
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error processing return' });
    }
};

// Get return details by booking ID
exports.getReturnByBooking = async (req, res) => {
    try {
        const [returnRecord] = await db.execute(
            'SELECT * FROM vehicle_returns WHERE booking_id = ?', 
            [req.params.bookingId]
        );

        if (returnRecord.length === 0) {
            return res.status(404).json({ error: 'Return record not found' });
        }

        res.json(returnRecord[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching return record' });
    }
};

// Get return details by return ID
exports.getReturnById = async (req, res) => {
    try {
        const [returnRecord] = await db.execute(
            'SELECT * FROM vehicle_returns WHERE id = ?', 
            [req.params.id]
        );

        if (returnRecord.length === 0) {
            return res.status(404).json({ error: 'Return record not found' });
        }

        res.json(returnRecord[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching return record' });
    }
};
