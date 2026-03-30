-- Add actual_return_date column to damage_bills table
ALTER TABLE damage_bills ADD COLUMN actual_return_date DATE AFTER return_date;
