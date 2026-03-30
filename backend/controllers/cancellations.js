const db = require('../config/db');

// Create a new cancellation
exports.createCancellation = async (req, res) => {
    try {
        const { bookingId, cancellationReason, comments } = req.body;
        const userId = req.user.id;

        // Get booking details
        const [bookings] = await db.execute(
            'SELECT b.*, v.name as vehicle_name FROM bookings b JOIN vehicles v ON b.vehicle_id = v.id WHERE b.id = ? AND b.user_id = ?',
            [bookingId, userId]
        );

        if (bookings.length === 0) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        const booking = bookings[0];

        // Check if already cancelled
        if (booking.status === 'CANCELLED') {
            return res.status(400).json({ error: 'Booking is already cancelled' });
        }

        // Calculate refund based on timing
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const pickupDate = new Date(booking.pickupDate);
        pickupDate.setHours(0, 0, 0, 0);

        const advancePaid = parseFloat(booking.advancePaid) || 0;
        let refundAmount = 0;

        // Refund logic:
        // 1. If cancellation date < rentStartDate: Full refund
        // 2. If cancellation date == rentStartDate: 50% refund
        // 3. If cancellation date > rentStartDate: No refund
        
        const daysDiff = Math.floor((pickupDate - today) / (1000 * 60 * 60 * 24));
        
        if (daysDiff > 0) {
            // Cancellation before pickup date - Full refund
            refundAmount = advancePaid;
        } else if (daysDiff === 0) {
            // Cancellation on pickup date - 50% refund
            refundAmount = advancePaid * 0.5;
        } else {
            // Cancellation after pickup date - No refund
            refundAmount = 0;
        }

        // Insert cancellation record
        const [result] = await db.execute(
            'INSERT INTO cancellations (booking_id, user_id, cancellation_reason, comments, refund_amount, refund_status) VALUES (?, ?, ?, ?, ?, ?)',
            [bookingId, userId, cancellationReason, comments || null, refundAmount, 'Pending']
        );

        // Update booking status to CANCELLED
        await db.execute(
            'UPDATE bookings SET status = ?, cancelReason = ? WHERE id = ?',
            ['CANCELLED', cancellationReason, bookingId]
        );

        // Make vehicle available again
        await db.execute(
            'UPDATE vehicles SET isAvailable = 1 WHERE id = ?',
            [booking.vehicle_id]
        );

        res.json({
            message: 'Booking cancelled successfully',
            cancellationId: result.insertId,
            refundAmount: refundAmount,
            refundStatus: 'Pending',
            vehicleName: booking.vehicle_name,
            bookingDetails: {
                bookingId: booking.id,
                pickupDate: booking.pickupDate,
                advancePaid: advancePaid
            }
        });

    } catch (err) {
        console.error('Cancellation error:', err);
        res.status(500).json({ error: 'Server error processing cancellation' });
    }
};

// Get cancellation details by booking ID
exports.getCancellationByBooking = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const userId = req.user.id;

        const [cancellations] = await db.execute(
            'SELECT * FROM cancellations WHERE booking_id = ? AND user_id = ?',
            [bookingId, userId]
        );

        if (cancellations.length === 0) {
            return res.status(404).json({ error: 'Cancellation not found' });
        }

        res.json(cancellations[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching cancellation' });
    }
};

// Get all cancellations for a user
exports.getUserCancellations = async (req, res) => {
    try {
        const userId = req.user.id;

        const [cancellations] = await db.execute(
            `SELECT c.*, b.pickupDate, b.returnDate, b.totalCost, b.advancePaid, v.name as vehicle_name 
             FROM cancellations c 
             JOIN bookings b ON c.booking_id = b.id 
             JOIN vehicles v ON b.vehicle_id = v.id 
             WHERE c.user_id = ? 
             ORDER BY c.cancelled_at DESC`,
            [userId]
        );

        res.json(cancellations);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching cancellations' });
    }
};
