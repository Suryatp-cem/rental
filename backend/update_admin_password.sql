USE rental_db;

-- Update admin password to admin123
UPDATE users SET password = '$2b$10$0isVCSxnceyaUoKpbYSOruMkOhkgsSd6WFmgeN24NCTtYtt9.LpLO' WHERE email = 'admin@rentwheels.com';

SELECT id, name, email, role FROM users;
