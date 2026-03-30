-- Add cancelReason column to bookings table if it doesn't exist
ALTER TABLE bookings ADD COLUMN cancelReason TEXT NULL;
