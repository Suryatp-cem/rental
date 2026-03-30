USE rental_db;

-- We randomly assign the 14 Kerala districts to the existing 12 vehicles.
-- Since MySQL does not easily allow RAND() derived specific string mapping without temporary tables in a simple UPDATE, 
-- we will just manually update cases by ID or use a deterministic approach.
-- We have 12 vehicles (IDs 1-12)

UPDATE vehicles SET location = 'Thiruvananthapuram' WHERE id % 14 = 1;
UPDATE vehicles SET location = 'Kollam' WHERE id % 14 = 2;
UPDATE vehicles SET location = 'Pathanamthitta' WHERE id % 14 = 3;
UPDATE vehicles SET location = 'Alappuzha' WHERE id % 14 = 4;
UPDATE vehicles SET location = 'Kottayam' WHERE id % 14 = 5;
UPDATE vehicles SET location = 'Idukki' WHERE id % 14 = 6;
UPDATE vehicles SET location = 'Ernakulam' WHERE id % 14 = 7;
UPDATE vehicles SET location = 'Thrissur' WHERE id % 14 = 8;
UPDATE vehicles SET location = 'Palakkad' WHERE id % 14 = 9;
UPDATE vehicles SET location = 'Malappuram' WHERE id % 14 = 10;
UPDATE vehicles SET location = 'Kozhikode' WHERE id % 14 = 11;
UPDATE vehicles SET location = 'Wayanad' WHERE id % 14 = 12;
UPDATE vehicles SET location = 'Kannur' WHERE id % 14 = 13;
UPDATE vehicles SET location = 'Kasaragod' WHERE id % 14 = 0;
