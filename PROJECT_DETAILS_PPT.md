# RentWheels - Vehicle Rental Management System
## Complete Project Details for Presentation

---

# 1. PROJECT OVERVIEW

**Project Name:** RentWheels
**Project Type:** Full-Stack Web Application (Vehicle Rental System)
**Purpose:** A B.Tech/CSE mini project for vehicle rental management where customers can browse, book, and manage vehicle rentals, and admins can manage the vehicle inventory.

---

# 2. TECHNOLOGY STACK

## Frontend
- **HTML5** - Structure
- **CSS3** - Styling (Responsive design)
- **JavaScript (Vanilla)** - Client-side logic
- **Frontend Framework:** None (Pure HTML/CSS/JS)

## Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Authentication:** JWT (JSON Web Tokens)

## Database
- **DBMS:** MySQL
- **Database Name:** rental_db

## Additional Tools

---

# 3. PROJECT STRUCTURE

```
rental/
├── backend/                      # Node.js Backend
│   ├── server.js                 # Main server file
│   ├── package.json               # Dependencies
│   ├── .env                      # Environment variables
│   ├── config/
│   │   └── db.js                 # Database configuration
│   ├── controllers/              # Business logic
│   │   ├── auth.js               # Authentication
│   │   ├── vehicles.js           # Vehicle management
│   │   ├── bookings.js           # Booking management
│   │   ├── users.js              # User management
│   │   ├── cancellations.js      # Cancellation handling
│   │   └── damageBills.js        # Damage bill management
│   ├── routes/                   # API routes
│   │   ├── auth.js
│   │   ├── vehicles.js
│   │   ├── bookings.js
│   │   ├── users.js
│   │   ├── cancellations.js
│   │   └── damageBills.js
│   ├── middlewares/
│   │   └── auth.js               # JWT authentication
│   ├── services/
│   │   ├── emailService.js       # Email notifications
│   │   └── cronJobs.js           # Scheduled tasks
│   ├── uploads/                  # Uploaded files
│   │   └── vehicles/             # Vehicle images
│   └── schema.sql                # Database schema
│
├── frontend/                     # HTML/CSS/JS Files
│   ├── index.html                # Landing page
│   ├── login.html                # Login & Registration
│   ├── browse.html               # Browse vehicles
│   ├── booking.html              # Book a vehicle
│   ├── dashboard.html            # User dashboard
│   ├── history.html              # Booking history
│   ├── cancel.html               # Cancel booking
│   ├── about.html                # About us
│   ├── contact.html              # Contact form
│   ├── cancel-invoice.html       # Cancellation invoice
│   ├── admin/
│   │   ├── admin.html            # Admin panel
│   │   ├── return-vehicle.html   # Return vehicle
│   │   └── return-invoice.html   # Return invoice
│   ├── customer/
│   │   ├── cancel-booking.html   # Cancel booking
│   │   └── cancel-confirmation.html
│   ├── css/
│   │   └── style.css             # Main stylesheet
│   └── js/
│       └── main.js               # Main JavaScript
│
├── README.md                     # Project documentation
└── STEP-BY-STEP-GUIDE.md        # Setup guide
```

---

# 4. DATABASE SCHEMA

## 4.1 Users Table
```sql
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20) UNIQUE,
    role ENUM('USER', 'ADMIN') DEFAULT 'USER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 4.2 Vehicles Table
```sql
CREATE TABLE vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    brand VARCHAR(255),
    type VARCHAR(10) NOT NULL,  -- CAR, BIKE, SUV, VAN, TRUCK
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
```

## 4.2.1 Vehicle Images Table
```sql
CREATE TABLE vehicle_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id INT NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);
```

## 4.3 Bookings Table
```sql
CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    pickupDate DATE NOT NULL,
    returnDate DATE NOT NULL,
    pickupLocation VARCHAR(255),
    dropoffLocation VARCHAR(255),
    totalDays INT NOT NULL,
    totalCost DECIMAL(10, 2) NOT NULL,
    advancePaid DECIMAL(10, 2) DEFAULT 0.00,
    transactionId VARCHAR(255),
    paymentProof TEXT,
    status ENUM('PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'REJECTED') DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);
```

## 4.4 Cancellations Table
```sql
CREATE TABLE cancellations (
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
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

## 4.5 Vehicle Returns Table
```sql
CREATE TABLE vehicle_returns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    return_date DATE NOT NULL,
    actual_return_date DATE,
    delay_days INT DEFAULT 0,
    late_fee DECIMAL(10, 2) DEFAULT 0,
    security_deposit DECIMAL(10, 2) NOT NULL,
    refund_status ENUM('REFUNDED', 'NOT_REFUNDED') DEFAULT 'NOT_REFUNDED',
    refund_reason TEXT,
    vehicle_condition ENUM('GOOD', 'DAMAGED') DEFAULT 'GOOD',
    total_rent DECIMAL(10, 2) NOT NULL,
    final_amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
```

## 4.6 Damage Bills Table
```sql
CREATE TABLE damage_bills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    vehicle_name VARCHAR(255) NOT NULL,
    return_date DATE,
    actual_return_date DATE,
    damage_type ENUM('Scratch', 'Dent', 'Engine Issue', 'Accident', 'Other') NOT NULL,
    description TEXT,
    repair_cost DECIMAL(10, 2) NOT NULL,
    security_deposit DECIMAL(10, 2) NOT NULL,
    extra_payable DECIMAL(10, 2) NOT NULL DEFAULT 0,
    image_urls TEXT,
    status ENUM('Pending', 'Paid', 'Cancelled') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);
```

## 4.7 Contact Messages Table
```sql
CREATE TABLE contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    subject VARCHAR(255),
    message TEXT NOT NULL,
    status ENUM('NEW', 'READ', 'REPLIED') DEFAULT 'NEW',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

# 5. API ENDPOINTS

## Authentication API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login user |

## Vehicles API
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/vehicles | Get all vehicles (with filters) |
| GET | /api/vehicles/:id | Get vehicle by ID |
| POST | /api/vehicles | Add new vehicle (Admin) |
| PUT | /api/vehicles/:id | Update vehicle (Admin) |
| DELETE | /api/vehicles/:id | Delete vehicle (Admin) |
| GET | /api/vehicles/:id/images | Get vehicle images |
| POST | /api/vehicles/:id/images | Upload vehicle image (Admin) |
| DELETE | /api/vehicles/:id/images/:imageId | Delete vehicle image (Admin) |
| PUT | /api/vehicles/:id/images/:imageId/primary | Set primary image (Admin) |

## Bookings API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/bookings | Create new booking |
| GET | /api/bookings/user/:id | Get user's bookings |
| GET | /api/bookings/all | Get all bookings (Admin) |
| GET | /api/bookings/booking-requests | Get pending bookings (Admin) |
| PUT | /api/bookings/confirm-payment/:id | Confirm payment (Admin) |
| PUT | /api/bookings/cancel/:id | Cancel booking |
| PUT | /api/bookings/reject/:id | Reject booking (Admin) |
| GET | /api/bookings/return-by-booking/:id | Get return details |
| GET | /api/bookings/return-by-id/:id | Get return by ID (Admin) |
| POST | /api/bookings/return-vehicle | Process vehicle return (Admin) |

## Users API
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users | Get all users (Admin) |

## Cancellations API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/cancellations | Create cancellation request |
| GET | /api/cancellations/all | Get all cancellations (Admin) |

## Damage Bills API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/damage-bills | Create damage bill |
| GET | /api/damage-bills/all | Get all damage bills (Admin) |
| PUT | /api/damage-bills/:id | Update damage bill |

## Contact API
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/contact | Submit contact form |
| GET | /api/contact-messages | Get all messages (Admin) |

---

# 6. FILTERING & SORTING PARAMETERS

## Filter Parameters (GET /api/vehicles)
- `type` - CAR, BIKE, SUV, VAN, TRUCK
- `fuelType` - PETROL, DIESEL, ELECTRIC, CNG
- `minPrice` - Minimum price per day
- `maxPrice` - Maximum price per day
- `location` - City/location
- `seats` - Number of seats
- `search` - Search in name/brand/description

## Sort Parameters
- `sortBy` - pricePerDay, name, created_at, brand
- `sortDir` - asc, desc

## Example Request
```
GET /api/vehicles?type=CAR&minPrice=500&maxPrice=5000&location=Thiruvananthapuram&sortBy=pricePerDay&sortDir=asc
```

---

# 7. USER ROLES

## Customer (USER)
- Register/Login
- Browse vehicles
- Book vehicles
- View booking history
- Cancel bookings
- Submit contact form

## Admin
- All customer features
- Add/Edit/Delete vehicles
- View all bookings
- Confirm/Reject bookings
- Manage vehicle returns
- Manage damage bills
- View contact messages
- View all users

---

# 8. FEATURES IMPLEMENTED

1. ✅ User Registration & Login (JWT Authentication)
2. ✅ Search & Browse Vehicles with Sorting/Filtering
3. ✅ Book Vehicles with date selection
4. ✅ Payment Processing (Transaction ID upload)
5. ✅ Admin Vehicle Management
6. ✅ Cancel Booking with refund calculation
7. ✅ Return Vehicle with condition assessment
8. ✅ View Rental History
9. ✅ Damage Bill Management
10. ✅ Contact Form
11. ✅ Vehicle Images Management (Multiple images per vehicle)
12. ✅ Email Notifications (Payment confirmation, booking updates)
13. ✅ Cron Jobs for automated tasks


---

# 9. TEST ACCOUNTS

## Admin Account
```
Email: admin@rentwheels.com
Password: admin123
```

## Sample User Account
```
Email: ram@gmail.com
Password: (registered in system)
```

---

# 10. VEHICLE TYPES AVAILABLE

## Cars
- Honda City
- Maruti Suzuki Swift
- Honda Amaze
- Hyundai Creta
- Swift VXi

## Bikes
- Royal Enfield Classic 350
- Yamaha R15 V4
- Bajaj Pulsar NS200
- KTM Duke 390

## SUVs
- Toyota Fortuner
- Mahindra Thar
- Tata Safari
- Jeep Compass

## Trucks
- Various truck models available for commercial use

---

# 11. LOCATIONS

Vehicles are available in multiple Kerala cities:
- Thiruvananthapuram (Capital)
- Kollam
- Pathanamthitta
- Alappuzha
- Kottayam
- Idukki
- Ernakulam
- Thrissur
- Palakkad
- Malappuram
- Kozhikode
- Wayanad
- Kannur

---

# 12. PROJECT WORKFLOW

## Customer Flow
1. Visit homepage → Browse vehicles
2. Filter by type, location, price
3. Select vehicle → View details
4. Select pickup/return dates and locations
5. Login/Register to book
6. Enter transaction ID for payment
7. Wait for admin confirmation
8. Receive vehicle on pickup date
9. Use vehicle for rental period
10. Return vehicle → Admin assesses condition
11. If damaged → Pay damage bill
12. Receive refund (if applicable)

## Admin Flow
1. Login to admin panel
2. View all booking requests
3. Confirm payment after verifying
4. Monitor vehicle returns
5. Process damage bills if needed
6. Manage vehicle inventory
7. View customer messages

---

# 13. ENVIRONMENT CONFIGURATION

```env
PORT=8080
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root123
DB_NAME=rental_db
JWT_SECRET=your_jwt_secret_key_here
EMAIL_USER=rentwheels345@gmail.com
EMAIL_PASS=Rentwheels@2026
```

---

# 14. RUNNING THE PROJECT

## Prerequisites
1. Node.js installed
2. MySQL installed and running
3. Web browser

## Steps
1. Create database: `rental_db`
2. Run schema.sql in MySQL
3. Update .env with database credentials
4. Install dependencies: `npm install` (in backend folder)
5. Start server: `node backend/server.js`
6. Open browser: http://localhost:8080

---

# 15. KEY TECHNICAL CONCEPTS

## JWT (JSON Web Token)
- Stateless authentication
- Token stored in localStorage
- Verified on each API request
- Contains user ID and role

## REST API
- Uniform interface
- Client-server architecture
- Stateless communication
- JSON data format

## MySQL Relationships
- One-to-Many: Users → Bookings
- One-to-Many: Vehicles → Bookings
- One-to-One: Bookings → Cancellations
- One-to-One: Bookings → Vehicle Returns

---

# 16. SCREENSHOTS DESCRIPTIONS (for presentation)

1. **Homepage** - Hero section with search, vehicle categories
2. **Login Page** - Login and registration tabs
3. **Browse Vehicles** - Grid view with filters
4. **Vehicle Details** - Image, specs, booking form
5. **User Dashboard** - Active bookings, history
6. **Admin Panel** - Stats, pending requests, vehicle management
7. **Booking Confirmation** - Transaction details
8. **Return Vehicle** - Condition assessment form
9. **Damage Bill** - Repair cost calculation

---

# 17. VIVA QUESTIONS & ANSWERS

**Q1: What is the difference between GET and POST?**
- GET: Retrieve data, parameters in URL
- POST: Send data, parameters in request body

**Q2: What is JWT and why is it used?**
- JWT (JSON Web Token) is used for stateless authentication
- Server validates token without storing session
- Token contains user information encoded in it

**Q3: What is the purpose of REST API?**
- REST (Representational State Transfer) provides standards for web services
- Enables communication between client and server
- Uses HTTP methods: GET, POST, PUT, DELETE

**Q4: How does the booking system work?**
- User selects vehicle and dates
- System calculates total cost
- User makes payment and enters transaction ID
- Admin verifies and confirms booking
- Vehicle is allocated to user

**Q5: What is the difference between PUT and PATCH?**
- PUT: Complete replacement of resource
- PATCH: Partial modification of resource

**Q6: How is security implemented?**
- Passwords hashed using bcrypt
- JWT tokens for authentication
- Admin-only routes protected with middleware

**Q7: What is CORS and why is it needed?**
- Cross-Origin Resource Sharing
- Allows frontend to communicate with backend API
- Enabled using cors middleware

---

# 18. CONCLUSION

RentWheels is a complete vehicle rental management system that demonstrates:
- Full-stack development skills
- REST API design
- Database management
- Authentication & Authorization
- Payment integration concepts
- Email notifications
- Responsive frontend design

The project successfully implements all required features for a B.Tech CSE mini project with proper documentation and code structure.

---

**End of Project Details**
