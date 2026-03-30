# RentWheels - Vehicle on Rent System

A complete full-stack vehicle rental management system with HTML/CSS frontend and Java Spring Boot backend.

## 🚗 Project Overview

This is a B.Tech/CSE mini project that allows customers to browse, book, and manage vehicle rentals. Admin can manage the vehicle inventory.

### Tech Stack
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Java Spring Boot 3.x
- **Database**: MySQL
- **Authentication**: JWT (JSON Web Tokens)

### Features Implemented
1. ✅ User Registration & Login
2. ✅ Search & Browse Vehicles with Sorting/Filtering
3. ✅ Book Vehicles
4. ✅ Payment Processing
5. ✅ Admin Vehicle Management
6. ✅ Cancel Booking
7. ✅ Return Vehicle
8. ✅ View Rental History

---

## 📁 Project Structure

```
vehicle-rent-system/
│
├── backend/                    # Spring Boot Application
│   ├── src/main/java/
│   │   └── com/rentwheels/
│   │       ├── controller/    # REST API Controllers
│   │       ├── service/        # Business Logic
│   │       ├── repository/    # Database Access
│   │       ├── model/         # Entity Classes
│   │       ├── dto/           # Data Transfer Objects
│   │       ├── config/        # Configuration
│   │       └── security/      # Security & JWT
│   ├── src/main/resources/
│   │   └── application.properties
│   └── pom.xml
│
├── frontend/                  # HTML/CSS/JS Files
│   ├── index.html            # Landing Page
│   ├── login.html            # Login/Register
│   ├── dashboard.html        # Customer Dashboard
│   ├── browse.html           # Browse & Search Vehicles
│   ├── booking.html          # Book a Vehicle
│   ├── history.html          # Rental History
│   ├── admin/
│   │   └── admin.html        # Admin Panel
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── main.js
│
└── database/
    └── schema.sql            # MySQL Schema

---

## ⚡ Quick Start

### Prerequisites
1. Java JDK 17+
2. MySQL 8.0+
3. Maven (or use Maven Wrapper)

### Step 1: Setup Database
```sql
CREATE DATABASE rentwheels_db;
USE rentwheels_db;
-- Run schema.sql in MySQL Workbench
```

### Step 2: Configure Backend
Edit `backend/src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/rentwheels_db
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD
```

### Step 3: Run Backend
```bash
cd backend
./mvnw spring-boot:run
```
Server runs on: http://localhost:8080

### Step 4: Run Frontend
Open `frontend/index.html` in browser or use Live Server.

---

## 🔗 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login user |
| GET | /api/auth/profile | Get user profile |

### Vehicles
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/vehicles | Get all vehicles (with filters) |
| GET | /api/vehicles/{id} | Get vehicle by ID |
| POST | /api/vehicles | Add vehicle (Admin) |
| PUT | /api/vehicles/{id} | Update vehicle (Admin) |
| DELETE | /api/vehicles/{id} | Delete vehicle (Admin) |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/bookings | Create booking |
| GET | /api/bookings/user/{id} | Get user bookings |
| PUT | /api/bookings/cancel/{id} | Cancel booking |
| PUT | /api/bookings/return/{id} | Return vehicle |
| GET | /api/bookings/all | All bookings (Admin) |

---

## 🎯 Sorting & Filtering

### Filter Parameters (GET /api/vehicles)
- `type` - CAR, BIKE, SUV, VAN
- `fuelType` - PETROL, DIESEL, ELECTRIC, CNG
- `minPrice` - Minimum price per day
- `maxPrice` - Maximum price per day
- `location` - City/location
- `seats` - Number of seats
- `available` - true/false

### Sort Parameters
- `sortBy` - price, name, rating, createdAt
- `sortDir` - asc, desc

### Example Request
```
GET /api/vehicles?type=CAR&minPrice=500&maxPrice=5000&location=Mumbai&sortBy=price&sortDir=asc
```

---

## 👥 User Roles

### Customer
- Register/Login
- Browse vehicles
- Book vehicles
- View booking history
- Cancel bookings

### Admin
- All customer features
- Add/Edit/Delete vehicles
- View all bookings
- Manage returns

---

## 📝 Sample Admin Login
```
Email: admin@rentwheels.com
Password: admin123
```

---

## 💡 Viva Questions & Answers

### 1. What is the difference between GET and POST?
- GET: Retrieve data, parameters in URL
- POST: Send data, parameters in request body

### 2. What is JWT and why used?
- JWT (JSON Web Token) is used for stateless authentication.
- Server validates token without storing session.

### 3. What is ORM?
- Object-Relational Mapping - converts Java objects to database tables.
- We use Spring Data J Hibernate.

### 4. WhatPA with is the purpose of @RestController?
- Combines @Controller and @ResponseBody.
- Returns JSON data directly.

### 5. How does filtering work in Spring Data JPA?
- Using Specifications to build dynamic WHERE clauses.
- Repository extends JpaSpecificationExecutor.

---

## 🔧 Common Errors & Fixes

### "Cannot connect to MySQL"
- Check MySQL service is running
- Verify username/password in application.properties

### "Port 8080 already in use"
- Change server.port in application.properties

### "CORS error in browser"
- Ensure @CrossOrigin(origins = "*") on controllers

### "Token expired"
- Login again to get new token
- Check JWT expiry setting

---

## 📚 Learning Resources

- Spring Boot: spring.io
- MySQL: w3schools.com/sql
- REST APIs: restfulapi.net
- JWT: jwt.io

---

## ✅ Checklist for Project Submission

- [ ] All 9 use cases implemented
- [ ] Database schema with relationships
- [ ] JWT authentication working
- [ ] Frontend connected to backend
- [ ] Sorting and filtering working
- [ ] Admin panel functional
- [ ] Documentation complete
- [ ] Code comments added

---

Made with ❤️ for B.Tech CSE Mini Project
