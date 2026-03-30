USE rental_db;

INSERT INTO vehicles (name, brand, type, fuelType, seats, transmission, mileage, location, pricePerDay, description, image_url, isAvailable) 
VALUES 
-- Cars
('Maruti Suzuki Swift', 'Maruti Suzuki', 'CAR', 'Petrol', 5, 'Manual', '22 km/l', 'Bangalore', 1500.00, 'A compact and fuel-efficient hatchback ideal for city driving.', 'https://images.unsplash.com/photo-1609520778163-a1a8d436a518?w=800&auto=format&fit=crop&q=60', TRUE),
('Honda Amaze', 'Honda', 'CAR', 'Diesel', 5, 'Automatic', '24 km/l', 'Pune', 2000.00, 'A stylish and comfortable compact sedan with great fuel economy.', 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=60', TRUE),
('Hyundai Creta', 'Hyundai', 'CAR', 'Petrol', 5, 'Automatic', '17 km/l', 'Chennai', 3200.00, 'A popular compact SUV offering a smooth ride and premium features.', 'https://images.unsplash.com/photo-1616769911961-755a5b5fc0d9?w=800&auto=format&fit=crop&q=60', TRUE),

-- Bikes
('Yamaha R15 V4', 'Yamaha', 'BIKE', 'Petrol', 2, 'Manual', '40 km/l', 'Bangalore', 1500.00, 'A sporty and agile sports bike for thrills and fun rides.', 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=60', TRUE),
('Bajaj Pulsar NS200', 'Bajaj', 'BIKE', 'Petrol', 2, 'Manual', '35 km/l', 'Chennai', 1000.00, 'A naked streetfighter bike with excellent performance.', 'https://images.unsplash.com/photo-1558981359-219d6364c9c8?w=800&auto=format&fit=crop&q=60', TRUE),
('KTM Duke 390', 'KTM', 'BIKE', 'Petrol', 2, 'Manual', '28 km/l', 'Delhi', 2000.00, 'An aggressive and powerful bike for enthusiasts.', 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&auto=format&fit=crop&q=60', TRUE),

-- SUVs
('Mahindra Thar', 'Mahindra', 'SUV', 'Diesel', 4, 'Manual', '15 km/l', 'Bangalore', 4500.00, 'An iconic 4x4 SUV built for tough terrains and off-roading.', 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&auto=format&fit=crop&q=60', TRUE),
('Tata Safari', 'Tata', 'SUV', 'Diesel', 7, 'Automatic', '14 km/l', 'Mumbai', 5500.00, 'A luxurious and spacious 7-seater SUV for family trips.', 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&auto=format&fit=crop&q=60', TRUE),
('Jeep Compass', 'Jeep', 'SUV', 'Petrol', 5, 'Automatic', '13 km/l', 'Pune', 4800.00, 'A premium compact SUV with great off-road and on-road capabilities.', 'https://images.unsplash.com/photo-1519961655809-34fa156820ff?w=800&auto=format&fit=crop&q=60', TRUE);
