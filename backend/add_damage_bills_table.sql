-- Create damage_bills table
CREATE TABLE IF NOT EXISTS damage_bills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    vehicle_name VARCHAR(255) NOT NULL,
    return_date DATE,
    damage_type ENUM('Scratch', 'Dent', 'Engine Issue', 'Accident', 'Other') NOT NULL,
    description TEXT,
    repair_cost DECIMAL(10, 2) NOT NULL,
    security_deposit DECIMAL(10, 2) NOT NULL,
    extra_payable DECIMAL(10, 2) NOT NULL DEFAULT 0,
    image_urls TEXT,
    status ENUM('Pending', 'Paid', 'Cancelled') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);
