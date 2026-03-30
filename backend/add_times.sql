ALTER TABLE bookings 
ADD COLUMN pickupTime TIME AFTER pickupDate,
ADD COLUMN dropoffTime TIME AFTER returnDate;
