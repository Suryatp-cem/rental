CREATE DATABASE IF NOT EXISTS rental_db;
USE rental_db;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20) UNIQUE,
    role ENUM('USER', 'ADMIN') DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    brand VARCHAR(255),
    type ENUM('CAR', 'BIKE', 'SUV', 'VAN') NOT NULL,
    fuelType VARCHAR(50),
    seats INT,
    transmission VARCHAR(50),
    mileage VARCHAR(50),
    location VARCHAR(255),
    pricePerDay DECIMAL(10, 2) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    isAvailable BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    pickupDate DATE NOT NULL,
    returnDate DATE NOT NULL,
    pickupLocation VARCHAR(255),
    totalDays INT NOT NULL,
    totalCost DECIMAL(10, 2) NOT NULL,
    advancePaid DECIMAL(10, 2) DEFAULT 0.00,
    transactionId VARCHAR(255),
    status ENUM('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED') DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

-- Seed some initial data
INSERT INTO users (name, email, password, role) VALUES ('Admin User', 'admin@rentwheels.com', '$2b$10$gLWB7Zd3FFBcD1wcd96gBu2b.wKD6HAPjFz.3g/rcWs5JF.IIiFzq', 'ADMIN');

INSERT INTO vehicles (name, brand, type, fuelType, seats, transmission, mileage, location, pricePerDay, description) 
VALUES 
('Honda City', 'Honda', 'CAR', 'Petrol', 5, 'Automatic', '18 km/l', 'Mumbai', 2500.00, 'A comfortable sedan for city travel.'),
('Royal Enfield Classic 350', 'Royal Enfield', 'BIKE', 'Petrol', 2, 'Manual', '35 km/l', 'Mumbai', 1200.00, 'A classic bike for long rides.'),
('Toyota Fortuner', 'Toyota', 'SUV', 'Diesel', 7, 'Automatic', '12 km/l', 'Delhi', 5000.00, 'A powerful SUV for off-road and family trips.');
