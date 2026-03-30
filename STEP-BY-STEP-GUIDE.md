# RentWheels - Vehicle Rental System

## Complete Step-by-Step Setup Guide

### Project Overview

RentWheels is a full-featured Vehicle on Rent System built as a B.Tech/CSE mini project. It includes all the required modules:

- **User Registration & Login** - Customer and Admin authentication
- **Search & Browse Vehicles** - Filter by type, fuel, price, location, seats
- **Book Vehicle** - Date selection with automatic cost calculation
- **Payment Processing** - QR code payment simulation
- **Cancel Booking** - Cancellation with refund calculation
- **Return Vehicle** - Return with extra charges calculation
- **View Rental History** - Previous bookings with invoice download
- **Admin Panel** - Manage vehicles, bookings, users

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Ready for Node.js or Spring Boot |
| Database | Ready for MySQL |

---

## File Structure

```
rentwheels/
├── frontend/
│   ├── index.html          # Landing page with search
│   ├── login.html          # Login/Signup
│   ├── dashboard.html     # Customer dashboard
│   ├── browse.html         # Browse & filter vehicles
│   ├── booking.html       # Book vehicle with payment
│   ├── history.html       # Rental history
│   ├── about.html         # About Us page
│   ├── contact.html      # Contact page
│   ├── admin/
│   │   └── admin.html     # Admin panel
│   ├── css/
│   │   └── style.css      # All styles
│   └── js/
│       └── main.js        # Shared JavaScript
│
├── backend/               # Backend code (optional)
│   └── (Node.js/Spring Boot files)
│
└── database/
    └── schema.sql         # MySQL schema
```

---

## Quick Start

### Option 1: Run Frontend Only (Demo Mode)

1. Open VS Code
2. Go to **Extensions** → Search **"Live Server"** → Install
3. Right-click `frontend/index.html` → **Open with Live Server**
4. Browser opens at `http://127.0.0.1:5500`

**Demo Mode Features:**
- All vehicle data is pre-loaded in JavaScript
- Login accepts any email (use email containing "admin" for admin access)
- Bookings saved to localStorage
- Full functionality without backend

### Option 2: Connect to Backend (Full Stack)

For backend setup, see backend section below.

---

## All Pages Guide

### 1. Home Page (index.html)

**URL:** `index.html`

**Features:**
- Hero section with search
- Browse vehicles by type and city
- Popular vehicles with ratings
- View Details opens modal popup
- Quick Book Now button
- About Us and Contact links in navigation

**Testing:**
1. Open index.html in browser
2. See vehicle cards with ratings
3. Click "View Details" - opens modal
4. Click "Book Now" - redirects to login (if not logged in)
5. Click navigation links

### 2. Login Page (login.html)

**URL:** `login.html`

**Features:**
- Tab switching between Login and Sign Up
- Form validation
- Demo authentication

**Demo Credentials:**
- Any email works for login
- Use email containing "admin" (e.g., admin@rentwheels.com) for admin access
- Any email for customer login

**Testing:**
1. Open login.html
2. Click "Sign Up" tab
3. Fill form → See success message
4. Switch to "Login" tab
5. Login with any email
6. Redirect to dashboard

### 3. Dashboard (dashboard.html)

**URL:** After login (auto-redirect)

**Features:**
- Sidebar navigation
- User stats: Total, Active, Pending, Completed, Cancelled bookings
- Quick action buttons
- User profile section
- Vehicle booking links

**Testing:**
1. Login as customer
2. See dashboard with sidebar
3. View booking stats
4. Click sidebar links

### 4. Browse Vehicles (browse.html)

**URL:** `browse.html`

**Features:**
- Sidebar filters:
  - Type (Car, Bike, SUV, Van)
  - Fuel (Petrol, Diesel, Electric, CNG)
  - Price Range (slider)
  - Location/City
  - Seats (2, 5, 7, 12+)
- Sort by: Price, Name, Rating, Seats
- Sort direction: Low to High, High to Low
- Grid/List view toggle
- Vehicle cards with ratings
- View Details opens modal
- Active filter tags with remove button

**Testing:**
1. Open browse.html
2. Use sidebar filters
3. Change sort options
4. Toggle grid/list view
5. Click "View Details" on any vehicle

### 5. Booking Page (booking.html)

**URL:** `booking.html?vehicleId=1`

**Features:**
- Vehicle details display
- Date pickers (Pickup & Return)
- Automatic cost calculation with GST
- Driver option toggle
- Terms acceptance
- QR Code payment modal
- Transaction ID entry
- Success confirmation

**Testing:**
1. Click Book Now on any vehicle
2. Select pickup and return dates
3. See cost calculation update
4. Click Proceed to Payment
5. See QR code modal
6. Enter transaction ID
7. See success message

### 6. History Page (history.html)

**URL:** `history.html`

**Features:**
- Booking list with filters (All, Active, Completed, Cancelled)
- Booking details: Vehicle, dates, status, cost
- Actions:
  - Cancel booking (if active)
  - Return vehicle (if active)
  - Download Invoice
- Invoice modal with printable details

**Testing:**
1. Make a booking
2. Go to history page
3. See your booking
4. Try cancel action
5. Try invoice download

### 7. About Us Page (about.html)

**URL:** `about.html`

**Features:**
- Company information
- Mission, Vision, Values
- Statistics (5000+ customers, 200+ vehicles, 10+ cities)
- Professional team section

### 8. Contact Page (contact.html)

**URL:** `contact.html`

**Features:**
- Contact form with validation
- Phone, email, address details
- Working hours
- Social media links
- Map placeholder

### 9. Admin Panel (admin/admin.html)

**URL:** `admin/admin.html`

**Features:**
- Login as admin (email containing "admin")
- Sidebar navigation with sections:
  - Overview (stats)
  - Manage Vehicles (CRUD)
  - All Bookings
  - Return Requests
  - Cancelled Bookings
  - Users
- Add/Edit/Delete vehicles
- View all bookings
- Manage returns

**Testing:**
1. Login with admin email (e.g., admin@rentwheels.com)
2. See admin dashboard
3. Go to Manage Vehicles
4. Add new vehicle
5. Edit existing vehicle
6. Delete vehicle

---

## API Endpoints (for Backend)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login user |
| GET | /api/vehicles | Get all vehicles |
| GET | /api/vehicles/:id | Get vehicle by ID |
| POST | /api/vehicles | Add vehicle (admin) |
| PUT | /api/vehicles/:id | Update vehicle (admin) |
| DELETE | /api/vehicles/:id | Delete vehicle (admin) |
| POST | /api/bookings | Create booking |
| GET | /api/bookings/user/:id | User's bookings |
| PUT | /api/bookings/cancel/:id | Cancel booking |
| PUT | /api/bookings/return/:id | Return vehicle |

---

## Database Schema (MySQL)

```sql
-- Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(15) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('customer', 'admin') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles Table
CREATE TABLE vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('CAR', 'BIKE', 'SUV', 'VAN') NOT NULL,
    brand VARCHAR(50),
    fuel_type ENUM('Petrol', 'Diesel', 'Electric', 'CNG'),
    seats INT,
    price_per_day DECIMAL(10,2) NOT NULL,
    location VARCHAR(100),
    image_url VARCHAR(255),
    rating DECIMAL(3,2) DEFAULT 4.0,
    reviews INT DEFAULT 0,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bookings Table
CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    pickup_date DATE NOT NULL,
    return_date DATE NOT NULL,
    total_days INT NOT NULL,
    total_cost DECIMAL(10,2) NOT NULL,
    extra_charges DECIMAL(10,2) DEFAULT 0,
    status ENUM('pending', 'confirmed', 'cancelled', 'completed') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
);

-- Payments Table
CREATE TABLE payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(20),
    transaction_id VARCHAR(100),
    status ENUM('pending', 'success', 'failed') DEFAULT 'pending',
    paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
);
```

---

## Viva Questions & Answers

### 1. What is the difference between GET and POST methods?

**Answer:** GET is used to request data from a server (read-only), parameters visible in URL. POST is used to send data to server, parameters hidden in request body, more secure for sensitive data.

### 2. How do you handle authentication in this project?

**Answer:** User credentials are stored in localStorage with JWT-like tokens. In production, we use JWT (JSON Web Tokens) with bcrypt password hashing.

### 3. What is the purpose of localStorage in this project?

**Answer:** localStorage stores user session data and bookings in the browser, allowing the demo mode to work without a backend.

### 4. How does the booking cost calculation work?

**Answer:** 
```
totalDays = returnDate - pickupDate
subtotal = totalDays * pricePerDay
gst = subtotal * 0.18 (18%)
deposit = 2000
total = subtotal + gst + deposit
```

### 5. What is the cancellation policy?

**Answer:** 
- Free cancellation if cancelled 24+ hours before pickup
- 50% refund if cancelled 12-24 hours before
- No refund if cancelled within 12 hours

### 6. How do you implement filtering on the browse page?

**Answer:** Client-side filtering using JavaScript array filter() method with multiple conditions for type, fuel, price, location, and seats.

### 7. What is the difference between SQL and NoSQL databases?

**Answer:** SQL (MySQL) uses structured tables with predefined schemas, supports complex queries. NoSQL (MongoDB) uses flexible JSON-like documents, better for unstructured data.

### 8. How do you ensure data security?

**Answer:** Passwords are hashed using bcrypt. JWT tokens for authentication. HTTPS for data transmission in production.

### 9. What is the role of an admin in this system?

**Answer:** Admin can add/edit/delete vehicles, view all bookings, manage returns, cancel bookings, and view all users.

### 10. How do you handle vehicle availability?

**Answer:** When a booking is confirmed, vehicle is marked as unavailable. When booking is cancelled or completed, vehicle becomes available again.

---

## Running the Backend (Optional)

### Node.js Backend

```bash
cd backend
npm install
# Configure .env file with MySQL credentials
node server.js
```

### Spring Boot Backend

```bash
cd backend
# Configure application.properties with MySQL credentials
./mvnw spring-boot:run
```

---

## Project Features Checklist

- [x] User Registration
- [x] Login & Authentication
- [x] Search & Browse Vehicles
- [x] Filter by Type, Fuel, Price, Location, Seats
- [x] Sort by Price, Name, Rating
- [x] Book Vehicle
- [x] QR Code Payment
- [x] Cancel Booking
- [x] Return Vehicle
- [x] View Rental History
- [x] Download Invoice
- [x] Admin Panel - Manage Vehicles
- [x] Admin Panel - Manage Bookings
- [x] Rating System
- [x] Responsive Design
- [x] Demo Mode (works without backend)

---

## Common Issues & Fixes

### Issue: Page not loading
**Fix:** Make sure you're using Live Server or a web server, not opening file directly

### Issue: Images not showing
**Fix:** Check internet connection (images from external URLs). Fallback images are provided.

### Issue: Login not working
**Fix:** In demo mode, any email works. For admin, use email containing "admin"

### Issue: Booking not saving
**Fix:** In demo mode, bookings are saved to localStorage. Check browser storage.

---

## Credits

- Vehicle images from Wikimedia Commons
- Icons from Font Awesome
- Design inspiration from modern rental platforms

---

## License

This project is for educational purposes.

---

**End of Guide**
