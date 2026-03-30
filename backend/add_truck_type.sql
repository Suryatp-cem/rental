-- Alter the vehicles table to allow longer type values
ALTER TABLE vehicles MODIFY COLUMN type VARCHAR(10) NOT NULL;
