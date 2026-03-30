-- Vehicle Returns Table
CREATE TABLE IF NOT EXISTS vehicle_returns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    return_date DATE NOT NULL,
    delay_days INT DEFAULT 0,
    late_fee DECIMAL(10, 2) DEFAULT 0,
    security_deposit DECIMAL(10, 2) NOT NULL,
    refund_status ENUM('REFUNDED', 'NOT_REFUNDED') DEFAULT 'NOT_REFUNDED',
    refund_reason TEXT,
    vehicle_condition ENUM('GOOD', 'DAMAGED') DEFAULT 'GOOD',
    total_rent DECIMAL(10, 2) NOT NULL,
    final_amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
