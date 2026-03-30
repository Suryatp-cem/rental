-- Create table for booking cancellations
CREATE TABLE IF NOT EXISTS cancellations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    user_id INT NOT NULL,
    cancellation_reason VARCHAR(255) NOT NULL,
    comments TEXT,
    refund_amount DECIMAL(10, 2) DEFAULT 0,
    refund_status ENUM('Pending', 'Approved', 'Refunded') DEFAULT 'Pending',
    cancelled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_booking_id (booking_id),
    INDEX idx_user_id (user_id)
);
