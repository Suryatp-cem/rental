const db = require('../config/db');

// Create a new damage bill
exports.createDamageBill = async (req, res) => {
    try {
        const { 
            booking_id, 
            customer_name, 
            vehicle_name, 
            return_date,
            actual_return_date,
            damage_type, 
            description, 
            repair_cost, 
            security_deposit,
            image_urls 
        } = req.body;

        // Set extra payable (repair cost since it's a separate bill)
        const repairCost = parseFloat(repair_cost);
        const extraPayable = repairCost;

        const [result] = await db.execute(
            `INSERT INTO damage_bills 
            (booking_id, customer_name, vehicle_name, return_date, actual_return_date, damage_type, description, repair_cost, security_deposit, extra_payable, image_urls) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [booking_id, customer_name, vehicle_name, return_date, actual_return_date || return_date, damage_type, description, repairCost, security_deposit || 0, extraPayable, JSON.stringify(image_urls || [])]
        );

        res.status(201).json({ 
            id: result.insertId, 
            message: 'Damage bill created successfully',
            extra_payable: extraPayable,
            covered_by_deposit: extraPayable === 0
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error creating damage bill' });
    }
};

// Get all damage bills
exports.getAllDamageBills = async (req, res) => {
    try {
        const [bills] = await db.execute('SELECT * FROM damage_bills ORDER BY created_at DESC');
        
        // Parse image_urls JSON
        const parsedBills = bills.map(bill => ({
            ...bill,
            image_urls: bill.image_urls ? JSON.parse(bill.image_urls) : []
        }));
        
        res.json(parsedBills);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching damage bills' });
    }
};

// Get damage bill by ID
exports.getDamageBillById = async (req, res) => {
    try {
        const [bill] = await db.execute('SELECT * FROM damage_bills WHERE id = ?', [req.params.id]);
        
        if (bill.length === 0) {
            return res.status(404).json({ error: 'Damage bill not found' });
        }

        const parsedBill = {
            ...bill[0],
            image_urls: bill[0].image_urls ? JSON.parse(bill[0].image_urls) : []
        };
        
        res.json(parsedBill);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching damage bill' });
    }
};

// Get damage bill by booking ID
exports.getDamageBillByBooking = async (req, res) => {
    try {
        const [bill] = await db.execute('SELECT * FROM damage_bills WHERE booking_id = ?', [req.params.bookingId]);
        
        if (bill.length === 0) {
            return res.status(404).json({ error: 'No damage bill found for this booking' });
        }

        const parsedBill = {
            ...bill[0],
            image_urls: bill[0].image_urls ? JSON.parse(bill[0].image_urls) : []
        };
        
        res.json(parsedBill);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching damage bill' });
    }
};

// Update damage bill status
exports.updateDamageBillStatus = async (req, res) => {
    try {
        const { status } = req.body;
        
        await db.execute(
            'UPDATE damage_bills SET status = ? WHERE id = ?',
            [status, req.params.id]
        );

        res.json({ message: 'Damage bill status updated successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating damage bill status' });
    }
};

// Delete damage bill
exports.deleteDamageBill = async (req, res) => {
    try {
        await db.execute('DELETE FROM damage_bills WHERE id = ?', [req.params.id]);
        res.json({ message: 'Damage bill deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error deleting damage bill' });
    }
};
