/* ========================================
   RentWheels - Vehicle on Rent System
   Main JavaScript File
   ======================================== */

// ===== CONFIGURATION =====
const API_BASE_URL = 'http://localhost:8080/api';
const STORAGE_KEYS = {
    TOKEN: 'rentwheels_token',
    USER: 'rentwheels_user'
};

// ===== API HELPERS =====
const API = {
    // Get auth header
    getHeaders() {
        const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
        console.log('Token from localStorage:', token);
        const headers = {
            'Content-Type': 'application/json'
        };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        return headers;
    },

    // GET request
    async get(endpoint) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            const result = await response.json();
            console.log('API result:', result);
            return result;
        } catch (error) {
            console.error('API GET Error:', error);
            return null;
        }
    },

    // POST request
    async post(endpoint, data) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            return await response.json();
        } catch (error) {
            console.error('API POST Error:', error);
            return null;
        }
    },

    // PUT request
    async put(endpoint, data) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            return await response.json();
        } catch (error) {
            console.error('API PUT Error:', error);
            return null;
        }
    },

    // DELETE request
    async delete(endpoint) {
        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('API DELETE Error:', error);
            return null;
        }
    }
};

// ===== AUTHENTICATION =====
const Auth = {
    // Check if user is logged in
    isLoggedIn() {
        return !!localStorage.getItem(STORAGE_KEYS.TOKEN);
    },

    // Get current user
    getUser() {
        const userStr = localStorage.getItem(STORAGE_KEYS.USER);
        return userStr ? JSON.parse(userStr) : null;
    },

    // Check if user is admin
    isAdmin() {
        const user = this.getUser();
        return user && user.role === 'ADMIN';
    },

    // Login
    async login(email, password) {
        const response = await API.post('/auth/login', { email, password });

        if (response && response.token) {
            localStorage.setItem(STORAGE_KEYS.TOKEN, response.token);
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify({
                id: response.id,
                name: response.name,
                email: response.email,
                role: response.role
            }));
            return { success: true };
        } else {
            return { success: false, message: response?.error || 'Login failed' };
        }
    },

    // Register
    async register(userData) {
        const response = await API.post('/auth/register', userData);

        if (response && !response.error) {
            return { success: true, message: response.message };
        } else {
            return { success: false, message: response?.error || 'Registration failed' };
        }
    },

    // Logout
    logout() {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
        window.location.href = '/index.html';
    },

    // Initialize auth state on page
    init() {
        const isLoggedIn = this.isLoggedIn();
        const user = this.getUser();

        // Update UI with user info
        const nameElements = document.querySelectorAll('.user-name, #user-name, #welcome-name');
        nameElements.forEach(el => el.textContent = user?.name || 'User');

        const emailElements = document.querySelectorAll('.user-email, #user-email');
        emailElements.forEach(el => el.textContent = user?.email || 'user@email.com');

        const avatarElements = document.querySelectorAll('.user-avatar, #user-avatar, .sidebar-avatar');
        avatarElements.forEach(el => {
            if (user?.name) {
                el.textContent = user.name.charAt(0).toUpperCase();
            }
        });

        // Show/hide based on login state
        document.querySelectorAll('.user-only').forEach(el => el.style.display = isLoggedIn ? '' : 'none');
        document.querySelectorAll('.guest-only').forEach(el => el.style.display = isLoggedIn ? 'none' : '');
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = (isLoggedIn && this.isAdmin()) ? '' : 'none');

        // Handle specific header buttons on landing page
        const headerDiv = document.querySelector('.header > .container > nav > div');
        if (headerDiv) {
            if (isLoggedIn) {
                // Show profile icon when logged in
                headerDiv.innerHTML = `
                    <a href="dashboard.html" style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 50%; background: #1e3a8a; color: white; text-decoration: none;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                            <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                    </a>
                `;
            }
            // If not logged in, keep the original Login/Sign Up buttons (do nothing)
        }
    }
};

// ===== VEHICLES =====
const Vehicles = {
    // Current filter state
    filters: {
        types: [],
        fuels: [],
        minPrice: '',
        maxPrice: '',
        location: '',
        seats: '',
        search: '',
        pickupDate: '',
        returnDate: ''
    },

    // Current sort state
    sort: {
        by: 'pricePerDay',
        direction: 'asc'
    },

    // View mode
    viewMode: 'grid',

    // Get all vehicles with filters and sort
    async getAll(ignoreFilters = false) {
        let queryParams = new URLSearchParams();

        if (!ignoreFilters) {
            // Add filters
            if (this.filters.types.length > 0) queryParams.append('types', this.filters.types.join(','));
            if (this.filters.fuels.length > 0) queryParams.append('fuels', this.filters.fuels.join(','));
            if (this.filters.minPrice) queryParams.append('minPrice', this.filters.minPrice);
            if (this.filters.maxPrice) queryParams.append('maxPrice', this.filters.maxPrice);
            if (this.filters.location) queryParams.append('location', this.filters.location);
            if (this.filters.seats) queryParams.append('seats', this.filters.seats);
            if (this.filters.search) queryParams.append('search', this.filters.search);
            if (this.filters.pickupDate) queryParams.append('pickupDate', this.filters.pickupDate);
            if (this.filters.returnDate) queryParams.append('returnDate', this.filters.returnDate);

            // Add sorting
            queryParams.append('sortBy', this.sort.by);
            queryParams.append('sortDir', this.sort.direction);
        }

        const response = await API.get(`/vehicles?${queryParams.toString()}`);
        return response || [];
    },

    // Get single vehicle (optional pickupDate/returnDate for computed_available)
    async getById(id, dateOpts = {}) {
        const { pickupDate, returnDate } = dateOpts;
        let qs = '';
        if (pickupDate && returnDate) {
            qs = `?pickupDate=${encodeURIComponent(pickupDate)}&returnDate=${encodeURIComponent(returnDate)}`;
        }
        try {
            const response = await fetch(`${API_BASE_URL}/vehicles/${id}${qs}`, {
                method: 'GET',
                headers: API.getHeaders()
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                return { error: data.error || `HTTP ${response.status}`, ...data };
            }
            return data;
        } catch (e) {
            console.error('Vehicles.getById', e);
            return null;
        }
    },

    // Add vehicle (Admin)
    async add(vehicleData) {
        return await API.post('/vehicles', vehicleData);
    },

    // Update vehicle (Admin)
    async update(id, vehicleData) {
        return await API.put(`/vehicles/${id}`, vehicleData);
    },

    // Delete vehicle (Admin)
    async delete(id) {
        return await API.delete(`/vehicles/${id}`);
    },

    // Get vehicle images
    async getImages(vehicleId) {
        return await API.get(`/vehicles/${vehicleId}/images`);
    },

    // Add vehicle image (Admin)
    async addImage(vehicleId, imageData) {
        return await API.post(`/vehicles/${vehicleId}/images`, imageData);
    },

    // Delete vehicle image (Admin)
    async deleteImage(vehicleId, imageId) {
        return await API.delete(`/vehicles/${vehicleId}/images/${imageId}`);
    },

    // Set primary image (Admin)
    async setPrimaryImage(vehicleId, imageId) {
        return await API.put(`/vehicles/${vehicleId}/images/${imageId}/primary`, {});
    },

    // Set filter
    setFilter(key, value) {
        this.filters[key] = value;
    },

    // Set sort
    setSort(by, direction) {
        this.sort.by = by;
        this.sort.direction = direction;
    },

    // Clear all filters
    clearFilters() {
        this.filters = {
            types: [],
            fuels: [],
            minPrice: '',
            maxPrice: '',
            location: '',
            seats: '',
            search: ''
        };
    },

    // Render vehicle card
    renderCard(vehicle) {
        const typeIcon = {
            'CAR': 'fa-car',
            'BIKE': 'fa-motorcycle',
            'SUV': 'fa-truck',
            'VAN': 'fa-shuttle-van',
            'TRUCK': 'fa-truck'
        };

        const isAvail = vehicle.computed_available !== undefined ? Number(vehicle.computed_available) === 1 : !!vehicle.isAvailable;
        const hasDateRange = !!(this.filters.pickupDate && this.filters.returnDate);
        const badgeLabel = isAvail ? 'Available' : (hasDateRange ? 'Sold out' : 'Out of service');

        return `
            <div class="vehicle-card">
                <div class="vehicle-badge ${isAvail ? 'available' : 'rented'}">
                    ${badgeLabel}
                </div>
                <div class="vehicle-image">
                    ${vehicle.image_url ?
                `<img src="${vehicle.image_url}" alt="${vehicle.name}" onerror="this.onerror=null;this.parentElement.innerHTML='<div class=\'vehicle-image-placeholder\'>${typeIcon[vehicle.type] || '🚗'}</div>';">` :
                `<div class="vehicle-image-placeholder">${typeIcon[vehicle.type] || '🚗'}</div>`
            }
                </div>
                <div class="vehicle-details">
                    <h3 class="vehicle-name">${vehicle.name}</h3>
                    <div class="vehicle-info">
                        <span class="vehicle-info-item">${vehicle.brand || ''}</span>
                        <span class="vehicle-info-item">📍 ${vehicle.location || 'N/A'}</span>
                        <span class="vehicle-info-item">⛽ ${vehicle.fuelType || 'Petrol'}</span>
                        ${vehicle.seats ? `<span class="vehicle-info-item">👥 ${vehicle.seats} seats</span>` : ''}
                    </div>
                    <div class="vehicle-price">
                        ₹${vehicle.pricePerDay}/day
                    </div>
                    <div class="vehicle-actions">
                        <button class="btn btn-primary" onclick="Vehicles.showDetail(${vehicle.id})">View Details</button>
                        <button class="btn btn-secondary" onclick="Vehicles.bookNow(${vehicle.id})" ${isAvail ? '' : 'disabled style="opacity:0.5;cursor:not-allowed;"'}>Book Now</button>
                    </div>
                </div>
            </div>
        `;
    },

    // Render list item
    renderListItem(vehicle) {
        const typeIcon = {
            'CAR': 'fa-car',
            'BIKE': 'fa-motorcycle',
            'SUV': 'fa-truck',
            'VAN': 'fa-shuttle-van',
            'TRUCK': 'fa-truck'
        };

        const isAvail = vehicle.computed_available !== undefined ? Number(vehicle.computed_available) === 1 : !!vehicle.isAvailable;
        const hasDateRange = !!(this.filters.pickupDate && this.filters.returnDate);
        const badgeLabel = isAvail ? 'Available' : (hasDateRange ? 'Sold out' : 'Out of service');

        return `
            <div class="vehicle-list-item" style="position: relative;">
                <div class="vehicle-badge ${isAvail ? 'available' : 'rented'}">
                    ${badgeLabel}
                </div>
                <div class="vehicle-image">
                    ${vehicle.image_url ?
                `<img src="${vehicle.image_url}" alt="${vehicle.name}" onerror="this.onerror=null;this.parentElement.innerHTML='<div class=\'vehicle-image-placeholder\'>${typeIcon[vehicle.type] || '🚗'}</div>';">` :
                `<div class="vehicle-image-placeholder">${typeIcon[vehicle.type] || '🚗'}</div>`
            }
                </div>
                <div class="vehicle-list-details">
                    <h3 class="vehicle-name">${vehicle.name}</h3>
                    <div class="vehicle-info">
                        <span class="vehicle-info-item">${vehicle.brand || ''}</span>
                        <span class="vehicle-info-item">📍 ${vehicle.location || 'N/A'}</span>
                        <span class="vehicle-info-item">⛽ ${vehicle.fuelType || 'Petrol'}</span>
                        ${vehicle.seats ? `<span class="vehicle-info-item">👥 ${vehicle.seats} seats</span>` : ''}
                        ${vehicle.transmission ? `<span class="vehicle-info-item">⚙️ ${vehicle.transmission}</span>` : ''}
                        ${vehicle.mileage ? `<span class="vehicle-info-item">📊 ${vehicle.mileage} km/l</span>` : ''}
                    </div>
                </div>
                <div class="vehicle-list-actions">
                    <div class="vehicle-price">₹${vehicle.pricePerDay}/day</div>
                    <button class="btn btn-primary btn-sm" onclick="Vehicles.showDetail(${vehicle.id})">View</button>
                    <button class="btn btn-secondary btn-sm" onclick="Vehicles.bookNow(${vehicle.id})" ${isAvail ? '' : 'disabled style="opacity:0.5;cursor:not-allowed;"'}>Book</button>
                </div>
            </div>
        `;
    },

    // Show vehicle detail modal
    async showDetail(id) {
        const pickupEl = document.getElementById('search-pickup') || document.getElementById('filter-pickup');
        const returnEl = document.getElementById('search-return') || document.getElementById('filter-return');
        const pu = pickupEl?.value || this.filters.pickupDate || '';
        const rt = returnEl?.value || this.filters.returnDate || '';
        const vehicle = await this.getById(id, pu && rt ? { pickupDate: pu, returnDate: rt } : {});
        if (!vehicle || vehicle.error || vehicle.id == null) {
            showToast(vehicle?.error || 'Vehicle not found', 'error');
            return;
        }

        const isAvail = vehicle.computed_available !== undefined && vehicle.computed_available !== null
            ? Number(vehicle.computed_available) === 1
            : !!vehicle.isAvailable;
        const hasDateRange = !!(pu && rt);
        const badgeLabel = isAvail ? 'Available for your dates' : (hasDateRange ? 'Sold out for these dates' : 'Out of service');

        // Fetch all images for this vehicle
        const images = await this.getImages(id);
        const hasMultipleImages = images && images.length > 1;
        
        // Get primary image or first image or fallback to image_url
        let primaryImage = null;
        if (images && images.length > 0) {
            primaryImage = images.find(img => img.is_primary) || images[0];
        }
        
        const imageSrc = primaryImage ? primaryImage.image_url : vehicle.image_url;
        const typeIcon = vehicle.type === 'CAR' ? 'fa-car' : vehicle.type === 'BIKE' ? 'fa-motorcycle' : vehicle.type === 'SUV' ? 'fa-truck' : vehicle.type === 'TRUCK' ? 'fa-truck' : 'fa-shuttle-van';

        const modalContent = `
            <div class="vehicle-detail-modal">
                <div style="margin-bottom: 0.75rem;">
                    <span class="vehicle-badge ${isAvail ? 'available' : 'rented'}" style="display: inline-block;">${badgeLabel}</span>
                    ${!hasDateRange ? '<span style="color: var(--gray-600); font-size: 0.85rem; margin-left: 0.5rem;">Set pickup & return on browse to check calendar availability.</span>' : ''}
                </div>
                <div class="vehicle-image" style="height: 250px; overflow: hidden; border-radius: var(--radius); position: relative;">
                    ${imageSrc ?
                        `<img src="${imageSrc}" alt="${vehicle.name}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.onerror=null;this.parentElement.innerHTML='<div class=\'vehicle-image-placeholder\' style=\'height: 250px; font-size: 5rem;\'>${typeIcon}</div>';">` :
                        `<div class="vehicle-image-placeholder" style="height: 250px; font-size: 5rem;">${typeIcon}</div>`
                    }
                    ${hasMultipleImages ? `
                        <div style="position: absolute; bottom: 10px; right: 10px; background: rgba(0,0,0,0.7); color: white; padding: 0.25rem 0.5rem; border-radius: var(--radius); font-size: 0.8rem;">
                            <i class="fas fa-images"></i> ${images.length} photos
                        </div>
                    ` : ''}
                </div>
                ${hasMultipleImages ? `
                    <div style="margin-top: 0.5rem; display: flex; gap: 0.5rem; overflow-x: auto; padding-bottom: 0.5rem;">
                        ${images.map((img, index) => `
                            <img src="${img.image_url}" alt="Image ${index + 1}" 
                                style="width: 60px; height: 60px; object-fit: cover; border-radius: var(--radius); cursor: pointer; border: 2px solid ${img.is_primary ? 'var(--primary-color)' : 'transparent'};"
                                onclick="this.parentElement.previousElementSibling.querySelector('img').src='${img.image_url}'"
                                onerror="this.style.display='none'">
                        `).join('')}
                    </div>
                ` : ''}
                <h2 class="vehicle-name" style="margin-top: 1rem;">${vehicle.name}</h2>
                <p style="color: var(--gray-600);">${vehicle.brand}</p>
                
                <div class="vehicle-detail-grid">
                    <div class="detail-item">
                        <span class="detail-label">Type</span>
                        <span class="detail-value">${vehicle.type}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Fuel</span>
                        <span class="detail-value">${vehicle.fuelType || 'Petrol'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Seats</span>
                        <span class="detail-value">${vehicle.seats || '2'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Transmission</span>
                        <span class="detail-value">${vehicle.transmission || 'Manual'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Mileage</span>
                        <span class="detail-value">${vehicle.mileage || 'N/A'} km/l</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Location</span>
                        <span class="detail-value">${vehicle.location || 'N/A'}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Price/Day</span>
                        <span class="detail-value" style="color: var(--primary-color); font-size: 1.25rem;">₹${vehicle.pricePerDay}</span>
                    </div>
                    ${vehicle.description ? `
                    <div class="detail-item full-width">
                        <span class="detail-label">Description</span>
                        <span class="detail-value">${vehicle.description}</span>
                    </div>
                    ` : ''}
                </div>
                
                <button class="btn btn-primary btn-lg" style="width: 100%;" onclick="Vehicles.bookNow(${vehicle.id})" ${isAvail ? '' : 'disabled style="opacity:0.55;cursor:not-allowed;"'}>
                    ${isAvail ? `Book Now - ₹${vehicle.pricePerDay}/day` : 'Sold out for selected dates'}
                </button>
            </div>
        `;

        showModal('Vehicle Details', modalContent);
    },

    // Book vehicle
    bookNow(vehicleId) {
        if (!Auth.isLoggedIn()) {
            showToast('Please login to book a vehicle', 'warning');
            window.location.href = 'login.html';
            return;
        }
        const params = new URLSearchParams();
        params.set('vehicleId', String(vehicleId));
        const pickupEl = document.getElementById('search-pickup') || document.getElementById('filter-pickup');
        const returnEl = document.getElementById('search-return') || document.getElementById('filter-return');
        const pickupDate = (pickupEl && pickupEl.value) || this.filters.pickupDate || '';
        const returnDate = (returnEl && returnEl.value) || this.filters.returnDate || '';
        if (pickupDate) params.set('pickupDate', pickupDate);
        if (returnDate) params.set('returnDate', returnDate);
        window.location.href = `booking.html?${params.toString()}`;
    },

    // Apply filters and render
    async applyFilters() {
        const container = document.getElementById('vehicle-grid') || document.getElementById('vehicles-container');
        if (!container) return;

        container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

        const vehicles = await this.getAll();

        if (vehicles.length === 0) {
            container.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <i class="fas fa-search" style="font-size: 4rem; color: #d1d5db; margin-bottom: 1rem;"></i>
                    <h3>No vehicles found</h3>
                    <p style="color: var(--gray-600);">Try adjusting your filters</p>
                </div>
            `;
            return;
        }

        // Update results count
        const countElement = document.getElementById('results-count');
        if (countElement) {
            countElement.textContent = vehicles.length;
        }

        // Render based on view mode
        if (this.viewMode === 'grid') {
            container.innerHTML = vehicles.map(v => this.renderCard(v)).join('');
        } else {
            container.innerHTML = vehicles.map(v => this.renderListItem(v)).join('');
        }
    }
};

// ===== BOOKINGS =====
const Bookings = {
    // Create booking
    async create(bookingData) {
        return await API.post('/bookings', bookingData);
    },

    // Get user bookings
    async getUserBookings(userId) {
        return await API.get(`/bookings/user/${userId}`);
    },

    // Get all bookings (Admin)
    async getAllBookings() {
        return await API.get('/bookings/all');
    },

    // Get booking requests (Admin - status = PENDING)
    async getBookingRequests() {
        return await API.get('/bookings/booking-requests');
    },

    // Get pending payments (Admin)
    async getPendingPayments() {
        return await API.get('/bookings/pending-payments');
    },

    // Confirm or reject payment (Admin)
    async confirmPayment(bookingId, action) {
        return await API.put(`/bookings/confirm-payment/${bookingId}`, { action });
    },

    // Confirm or reject payment with reason (Admin)
    async confirmPaymentWithReason(bookingId, action, cancelReason) {
        return await API.put(`/bookings/confirm-payment/${bookingId}`, { action, cancelReason });
    },

    // Cancel booking
    async cancel(bookingId, cancelReason = '') {
        return await API.put(`/bookings/cancel/${bookingId}`, { cancelReason });
    },

    // Return vehicle
    async returnVehicle(bookingId) {
        return await API.put(`/bookings/return/${bookingId}`);
    },

    // Render booking table row
    renderRow(booking) {
        const statusColors = {
            'PENDING': 'warning',
            'CONFIRMED': 'success',
            'CANCELLED': 'danger',
            'COMPLETED': 'info'
        };

        const statusLabel = (booking.status === 'CONFIRMED' || booking.status === 'PENDING') ? 'Booked' : booking.status;
        const statusClass = (booking.status === 'CONFIRMED' || booking.status === 'PENDING') ? 'success' : statusColors[booking.status];
        const statusBadge = `<span class="badge badge-${statusClass}">${statusLabel}</span>`;

        const actions = [];
        // Customers cannot return vehicles themselves; only admins can.
        if (booking.status === 'PENDING' || booking.status === 'CONFIRMED') {
            actions.push(`<button class="btn btn-danger btn-sm" onclick="showCancelBooking(${booking.id})">Cancel</button>`);
        }
        actions.push(`<button class="btn btn-primary btn-sm" onclick="viewInvoice(${booking.id})">Invoice</button>`);

        return `
            <tr>
                <td>#${booking.id}</td>
                <td>${booking.vehicle?.name || 'Vehicle'}</td>
                <td>${formatDate(booking.pickupDate)}</td>
                <td>${formatDate(booking.returnDate)}</td>
                <td>₹${booking.totalCost}</td>
                <td>${statusBadge}</td>
                <td class="actions">${actions.join('')}</td>
            </tr>
        `;
    }
};

// ===== USERS =====
const Users = {
    // Get all users (Admin)
    async getAll() {
        return await API.get('/users');
    }
};

// ===== DAMAGE BILLS =====
const DamageBills = {
    // Create damage bill
    async create(data) {
        return await API.post('/damage-bills', data);
    },
    // Get all damage bills
    async getAll() {
        return await API.get('/damage-bills/all');
    },
    // Get damage bill by ID
    async getById(id) {
        return await API.get(`/damage-bills/${id}`);
    },
    // Get damage bill by booking ID
    async getByBooking(bookingId) {
        return await API.get(`/damage-bills/booking/${bookingId}`);
    },
    // Update damage bill status
    async updateStatus(id, status) {
        return await API.put(`/damage-bills/${id}/status`, { status });
    },
    // Delete damage bill
    async delete(id) {
        return await API.delete(`/damage-bills/${id}`);
    }
};

// ===== ADMIN PANEL =====
async function initAdminPage() {
    const user = Auth.getUser();
    if (!user || user.role !== 'ADMIN') {
        showToast('Admin access required', 'error');
        window.location.href = '../login.html';
        return;
    }

    // Expose Admin functions globally
    window.showSection = showSection;
    window.renderOverview = renderOverview;
    window.renderVehicles = renderVehicles;
    window.renderAllBookings = renderAllBookings;
    window.renderReturns = renderReturns;
    window.renderCancelled = renderCancelled;
    window.renderUsers = renderUsers;
    window.processReturn = processReturn;
    window.deleteVehicle = deleteVehicle;
    window.editVehicle = editVehicle;
    window.renderDamageBills = renderDamageBills;
    window.showDamageBillForm = showDamageBillForm;
    window.viewDamageBillInvoice = viewDamageBillInvoice;
    window.deleteDamageBill = deleteDamageBill;
    window.openVehicleImagesModal = openVehicleImagesModal;
    window.closeVehicleImagesModal = closeVehicleImagesModal;
    window.uploadVehicleImage = uploadVehicleImage;
    window.addVehicleImage = addVehicleImage;
    window.deleteVehicleImage = deleteVehicleImage;
    window.setPrimaryImage = setPrimaryImage;

    console.log('Initializing Admin Page...');
    // Initial load
    renderOverview();

    // Add Vehicle Form
    const addVehicleForm = document.getElementById('add-vehicle-form');
    if (addVehicleForm) {
        addVehicleForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = {
                name: document.getElementById('v-name').value,
                brand: document.getElementById('v-brand').value,
                type: document.getElementById('v-type').value,
                fuelType: document.getElementById('v-fuel').value,
                seats: parseInt(document.getElementById('v-seats').value),
                pricePerDay: parseFloat(document.getElementById('v-price').value),
                location: document.getElementById('v-location').value,
                transmission: document.getElementById('v-transmission').value,
                mileage: document.getElementById('v-mileage').value,
                image_url: document.getElementById('v-image').value,
                description: document.getElementById('v-description').value,
                isAvailable: true
            };

            const result = await Vehicles.add(formData);
            if (result && !result.error) {
                showToast('Vehicle added successfully', 'success');
                addVehicleForm.reset();
                renderVehicles();
            } else {
                showToast(result?.error || 'Failed to add vehicle', 'error');
            }
        });
    }
}

async function renderOverview() {
    const v = await Vehicles.getAll(true);
    const b = await Bookings.getAllBookings();
    const u = await Users.getAll();
    
    let pendingData = [];
    try {
        const bookingRequests = await Bookings.getBookingRequests();
        pendingData = Array.isArray(bookingRequests) ? bookingRequests : [];
    } catch (e) {
        console.error('Error fetching booking requests:', e);
    }

    // Basic defensive checks
    const vehiclesData = Array.isArray(v) ? v : [];
    const bookingsData = Array.isArray(b) ? b : [];
    const usersData = Array.isArray(u) ? u : [];

    const statVehicles = document.getElementById('stat-vehicles');
    const statBookings = document.getElementById('stat-bookings');
    const statActive = document.getElementById('stat-active');
    const statPending = document.getElementById('stat-pending');
    const statUsers = document.getElementById('stat-users');
    const statCancelled = document.getElementById('stat-cancelled');

    if (statVehicles) statVehicles.textContent = vehiclesData.length;
    if (statBookings) statBookings.textContent = bookingsData.length;
    if (statActive) statActive.textContent = bookingsData.filter(x => x.status === 'CONFIRMED').length;
    if (statPending) statPending.textContent = pendingData.length;
    if (statUsers) statUsers.textContent = usersData.length;
    if (statCancelled) statCancelled.textContent = bookingsData.filter(x => x.status === 'CANCELLED').length;

    const tbody = document.getElementById('recent-bookings-table');
    if (tbody) {
        if (bookingsData.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No recent bookings found</td></tr>';
            return;
        }

        tbody.innerHTML = bookingsData.slice(0, 5).map(x => {
            const status = x.status || 'PENDING';
            return `
                <tr>
                    <td>#${x.id}</td>
                    <td>${x.user_name || x.userId || 'N/A'}<br><small>${x.user_email || ''}</small></td>
                    <td>${x.vehicle_name || x.vehicleId || 'N/A'}</td>
                    <td>${formatDate(x.pickupDate)}</td>
                    <td>${formatDate(x.returnDate)}</td>
                    <td>₹${x.totalCost || 0}</td>
                    <td>₹${x.advancePaid || 0}</td>
                    <td><span class="status-badge status-${status.toLowerCase()}">${status === 'CONFIRMED' ? 'Booked' : status}</span></td>
                </tr>
            `;
        }).join('');
    }
}

async function renderVehicles() {
    const vehicles = await Vehicles.getAll();
    const tbody = document.getElementById('vehicles-table');
    if (tbody) {
        // Get image counts for all vehicles
        const imageCounts = {};
        for (const v of vehicles) {
            const images = await Vehicles.getImages(v.id);
            imageCounts[v.id] = images ? images.length : 0;
        }
        
        tbody.innerHTML = vehicles.map(v => `
            <tr>
                <td>${v.id}</td>
                <td>${v.name}</td>
                <td>${v.brand}</td>
                <td>${v.type}</td>
                <td>${v.fuelType}</td>
                <td>${v.seats}</td>
                <td>₹${v.pricePerDay}</td>
                <td>${v.location}</td>
                <td>
                    <span class="image-count-badge" onclick="openVehicleImagesModal(${v.id})">
                        <i class="fas fa-images"></i> ${imageCounts[v.id] || 0}
                    </span>
                </td>
                <td><span class="status-badge status-${v.isAvailable ? 'confirmed' : 'cancelled'}">${v.isAvailable ? 'Available' : 'Rented'}</span></td>
                <td class="action-btns">
                    <button class="action-btn edit" onclick="editVehicle(${v.id})"><i class="fas fa-edit"></i></button>
                    <button class="action-btn delete" onclick="deleteVehicle(${v.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    }
}

async function renderAllBookings() {
    try {
        const data = await Bookings.getAllBookings();
        console.log('renderAllBookings data:', data);
        if (!data) {
            document.getElementById('all-bookings-table').innerHTML = '<tr><td colspan="9" class="text-center">Error loading bookings</td></tr>';
            return;
        }
        const bookings = Array.isArray(data) ? data : [];
        const tbody = document.getElementById('all-bookings-table');
        if (!tbody) {
            alert('Table element not found!');
            return;
        }
        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="text-center">No bookings found - API returned empty array</td></tr>';
            return;
        }
        let html = '';
        for (let i = 0; i < bookings.length; i++) {
            const b = bookings[i];
            html += '<tr>';
            html += '<td>#' + b.id + '</td>';
            html += '<td>' + (b.user_name || 'N/A') + '</td>';
            html += '<td>' + (b.vehicle_name || 'N/A') + '</td>';
            html += '<td>' + (b.pickupDate ? b.pickupDate.substring(0,10) : 'N/A') + '</td>';
            html += '<td>' + (b.returnDate ? b.returnDate.substring(0,10) : 'N/A') + '</td>';
            html += '<td>₹' + (b.totalCost || 0) + '</td>';
            html += '<td>₹' + (b.advancePaid || 0) + '</td>';
            html += '<td><span class="status-badge status-' + (b.status || 'PENDING').toLowerCase() + '">' + (b.status || 'PENDING') + '</span></td>';
            html += '<td><button class="action-btn view" onclick="viewInvoice(' + b.id + ')">Invoice</button></td>';
            html += '</tr>';
        }
        tbody.innerHTML = html;
    } catch (error) {
        document.getElementById('all-bookings-table').innerHTML = '<tr><td colspan="9" class="text-center">Error: ' + error.message + '</td></tr>';
        console.error('renderAllBookings error:', error);
    }
}

async function renderPendingPayments() {
    const data = await Bookings.getPendingPayments();
    const bookings = Array.isArray(data) ? data : [];
    const tbody = document.getElementById('pending-payments-table');
    if (tbody) {
        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="text-center">No pending payment requests</td></tr>';
            return;
        }
        tbody.innerHTML = bookings.map(b => `
            <tr>
                <td>#${b.id}</td>
                <td>${b.user_name || 'N/A'}<br><small>${b.user_email || ''}</small><br><small>${b.user_phone || ''}</small></td>
                <td>${b.vehicle_brand || ''} ${b.vehicle_name || 'N/A'}</td>
                <td>${formatDate(b.pickupDate)}</td>
                <td>${formatDate(b.returnDate)}</td>
                <td>₹${b.totalCost || 0}</td>
                <td>${b.transactionId || 'N/A'}</td>
                <td>${b.paymentProof ? `<button class="btn btn-sm btn-info" onclick="viewPaymentProof(${b.id})">View</button>` : 'No proof'}</td>
                <td class="action-btns">
                    <button class="action-btn confirm" onclick="confirmPayment(${b.id}, 'CONFIRMED')" title="Confirm Payment"><i class="fas fa-check"></i> Confirm</button>
                    <button class="action-btn reject" onclick="confirmPayment(${b.id}, 'REJECTED')" title="Reject Payment"><i class="fas fa-times"></i> Reject</button>
                </td>
            </tr>
        `).join('');
    }
}

// Render booking requests that need admin approval
async function renderBookingRequests() {
    const data = await Bookings.getBookingRequests();
    const bookings = Array.isArray(data) ? data : [];
    const tbody = document.getElementById('booking-requests-table');
    if (tbody) {
        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="text-center">No booking requests</td></tr>';
            return;
        }
        tbody.innerHTML = bookings.map(b => `
            <tr>
                <td>#${b.id}</td>
                <td>${b.user_name || 'N/A'}<br><small>${b.user_email || ''}</small><br><small>${b.user_phone || ''}</small></td>
                <td>${b.vehicle_brand || ''} ${b.vehicle_name || 'N/A'}</td>
                <td>${formatDate(b.pickupDate)}</td>
                <td>${formatDate(b.returnDate)}</td>
                <td>₹${b.totalCost || 0}</td>
                <td>₹${b.advancePaid || 0}</td>
                <td>${b.paymentProof ? `<button class="btn btn-sm btn-info" onclick="viewPaymentProof(${b.id})">View</button>` : 'No proof'}</td>
                <td class="action-btns">
                    <button class="action-btn confirm" onclick="approveBooking(${b.id})" title="Approve Booking"><i class="fas fa-check"></i> Approve</button>
                    <button class="action-btn reject" onclick="rejectBooking(${b.id})" title="Reject Booking"><i class="fas fa-times"></i> Reject</button>
                </td>
            </tr>
        `).join('');
    }
}

// Approve booking request
async function approveBooking(id) {
    if (!confirm('Approve this booking request?')) return;
    const result = await Bookings.confirmPayment(id, 'CONFIRMED');
    if (result && !result.error) {
        showToast('Booking approved successfully', 'success');
        renderBookingRequests();
    } else {
        showToast(result?.error || 'Failed to approve booking', 'error');
    }
}

// Reject booking request
async function rejectBooking(id) {
    const reason = prompt('Please enter the reason for rejecting this booking:');
    if (reason === null) return; // User cancelled
    const cancelReason = reason.trim() || 'Payment rejected by admin';
    
    if (!confirm('Reject this booking request?')) return;
    const result = await Bookings.confirmPaymentWithReason(id, 'REJECTED', cancelReason);
    if (result && !result.error) {
        showToast('Booking rejected', 'success');
        // Reload the booking requests to show updated status
        loadBookingRequests();
    } else {
        showToast(result?.error || 'Failed to reject booking', 'error');
    }
}

async function confirmPayment(bookingId, action) {
    if (action === 'REJECTED') {
        const reason = prompt('Please enter the reason for rejecting this booking:');
        if (reason === null) return; // User cancelled
        const cancelReason = reason.trim() || 'Payment rejected by admin';
        
        if (!confirm('Reject this booking request?')) return;
        const result = await Bookings.confirmPaymentWithReason(bookingId, 'REJECTED', cancelReason);
        if (result && !result.error) {
            showToast('Booking rejected', 'success');
            // Reload the booking requests to show updated status
            loadBookingRequests();
        } else {
            showToast(result?.error || 'Failed to reject booking', 'error');
        }
    } else {
        const confirmMsg = 'Confirm this payment?';
        if (!confirm(confirmMsg)) return;
        
        const result = await Bookings.confirmPayment(bookingId, action);
        if (result && !result.error) {
            showToast('Payment confirmed successfully', 'success');
            renderPendingPayments();
        } else {
            showToast(result?.error || 'Failed to process payment', 'error');
        }
    }
}

function viewPaymentProof(bookingId) {
    // Show modal with payment proof image - centered on page
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.id = 'payment-proof-modal';
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.7);z-index:9999;';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 90%;max-height: 90%;background:#fff;border-radius:8px;overflow:auto;position:relative;">
            <div class="modal-header" style="padding:15px 20px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center;">
                <h3 style="margin:0;">Payment Proof - Booking #${bookingId}</h3>
                <button class="modal-close" onclick="document.getElementById('payment-proof-modal').remove()" style="background:none;border:none;font-size:24px;cursor:pointer;">&times;</button>
            </div>
            <div class="modal-body" id="payment-proof-content" style="padding:20px;">
                Loading...
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // Convert bookingId to number for proper comparison
    const numericId = parseInt(bookingId, 10);
    
    // Fetch the booking requests (since we're on the booking requests page)
    Bookings.getBookingRequests().then(bookings => {
        const booking = bookings.find(b => b.id === numericId);
        if (booking && booking.paymentProof) {
            document.getElementById('payment-proof-content').innerHTML = 
                `<img src="${booking.paymentProof}" alt="Payment Proof" style="max-width: 100%; height: auto;">`;
        } else {
            // Try getAllBookings as fallback
            Bookings.getAllBookings().then(allBookings => {
                const allBooking = allBookings.find(b => b.id === numericId);
                if (allBooking && allBooking.paymentProof) {
                    document.getElementById('payment-proof-content').innerHTML = 
                        `<img src="${allBooking.paymentProof}" alt="Payment Proof" style="max-width: 100%; height: auto;">`;
                } else {
                    document.getElementById('payment-proof-content').innerHTML = 'No payment proof available';
                }
            }).catch(err => {
                console.error('Error fetching payment proof:', err);
                document.getElementById('payment-proof-content').innerHTML = 'Error loading payment proof';
            });
        }
    }).catch(err => {
        console.error('Error fetching booking requests:', err);
        document.getElementById('payment-proof-content').innerHTML = 'Error loading payment proof';
    });
}

async function renderReturns() {
    const data = await Bookings.getAllBookings();
    const bookings = Array.isArray(data) ? data : [];
    const pendingReturns = bookings.filter(b => b.status === 'CONFIRMED');
    const tbody = document.getElementById('returns-table');
    if (tbody) {
        if (pendingReturns.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">No pending returns</td></tr>';
            return;
        }
        tbody.innerHTML = pendingReturns.map(b => `
            <tr>
                <td>#${b.id}</td>
                <td>${b.user_name || b.userId || 'N/A'}</td>
                <td>${b.vehicle_name || b.vehicleId || 'N/A'}</td>
                <td>${formatDate(bookingPickupRaw(b))}</td>
                <td>${formatDate(bookingReturnRaw(b))}</td>
                <td><span class="status-badge status-confirmed">Booked</span></td>
                <td class="action-btns">
                    <a href="return-vehicle.html?bookingId=${b.id}" class="action-btn return"><i class="fas fa-car-return"></i> Return Vehicle</a>
                </td>
            </tr>
        `).join('');
    }
}

async function renderCancelled() {
    const data = await Bookings.getAllBookings();
    const bookings = Array.isArray(data) ? data : [];
    const cancelled = bookings.filter(b => b.status === 'CANCELLED');
    const tbody = document.getElementById('cancelled-table');
    if (tbody) {
        if (cancelled.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No cancelled bookings</td></tr>';
            return;
        }
        tbody.innerHTML = cancelled.map(b => `
            <tr>
                <td>#${b.id}</td>
                <td>${b.user_name || b.userId || 'N/A'}</td>
                <td>${b.vehicle_name || b.vehicleId || 'N/A'}</td>
                <td>${formatDate(b.pickupDate)}</td>
                <td>${formatDate(b.returnDate)}</td>
                <td>₹${b.advancePaid || 0}</td>
                <td>${b.cancelReason || 'N/A'}</td>
                <td><span class="status-badge status-cancelled">Cancelled</span></td>
            </tr>
        `).join('');
    }
}

async function renderUsers() {
    console.log('Frontend: Calling Users.getAll()...');
    const data = await Users.getAll();
    console.log('Frontend: Users data received:', data);
    const tbody = document.getElementById('users-table');
    if (!tbody) return;

    const users = Array.isArray(data) ? data : [];

    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No users found or error fetching data</td></tr>';
        return;
    }

    tbody.innerHTML = users.map(u => `
        <tr>
            <td>${u.id}</td>
            <td>${u.name}</td>
            <td>${u.email}</td>
            <td>${u.phone || 'N/A'}</td>
            <td><span class="badge ${u.role === 'ADMIN' ? 'status-cancelled' : 'status-confirmed'}">${u.role}</span></td>
            <td>${formatDate(u.created_at || u.createdAt)}</td>
        </tr>
    `).join('');
}

// ===== DAMAGE BILLS =====
async function renderDamageBills() {
    const container = document.getElementById('damage-bills-list');
    if (!container) return;

    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    try {
        const bills = await DamageBills.getAll();
        
        if (!bills || bills.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No damage bills found</p></div>';
            return;
        }

        container.innerHTML = `
            <table class="booking-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Booking ID</th>
                        <th>Customer</th>
                        <th>Vehicle</th>
                        <th>Damage Type</th>
                        <th>Repair Cost</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${bills.map(bill => `
                        <tr>
                            <td>${bill.id}</td>
                            <td>${bill.booking_id}</td>
                            <td>${bill.customer_name}</td>
                            <td>${bill.vehicle_name}</td>
                            <td>${bill.damage_type}</td>
                            <td>₹${parseFloat(bill.repair_cost).toFixed(2)}</td>
                            <td>${formatDate(bill.created_at)}</td>
                            <td class="action-btns">
                                <button class="action-btn view" onclick="viewDamageBillInvoice(${bill.id})" title="View Invoice"><i class="fas fa-file-invoice"></i></button>
                                <button class="action-btn delete" onclick="deleteDamageBill(${bill.id})" title="Delete"><i class="fas fa-trash"></i></button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (err) {
        console.error('Error loading damage bills:', err);
        container.innerHTML = '<p class="text-error">Error loading damage bills</p>';
    }
}

function showDamageBillForm() {
    // Remove any existing modal
    const existingModal = document.getElementById('damage-bill-form-container');
    if (existingModal) existingModal.remove();
    
    const container = document.getElementById('damage-bills-list');
    if (!container) return;
    
    container.innerHTML = `
        <div id="damage-bill-form-container" style="max-width: 600px; margin: 0 auto;">
            <h3>Generate Damage Bill</h3>
            <form id="damage-bill-form" style="margin-top: 1rem;">
                        <div class="form-group">
                            <label for="db-booking-id">Booking ID</label>
                            <select id="db-booking-id" required onchange="autoFillBookingDetails()">
                                <option value="">Select Booking</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Customer Name</label>
                            <input type="text" id="db-customer-name" readonly>
                        </div>
                        <div class="form-group">
                            <label>Vehicle Name</label>
                            <input type="text" id="db-vehicle-name" readonly>
                        </div>
                        <div class="form-group">
                            <label for="db-return-date">Scheduled Return Date</label>
                            <input type="date" id="db-return-date">
                        </div>
                        <div class="form-group">
                            <label for="db-actual-return-date">Actual Return Date</label>
                            <input type="date" id="db-actual-return-date">
                        </div>
                        <div class="form-group">
                            <label for="db-damage-type">Damage Type</label>
                            <select id="db-damage-type" required>
                                <option value="">Select Damage Type</option>
                                <option value="Scratch">Scratch</option>
                                <option value="Dent">Dent</option>
                                <option value="Engine Issue">Engine Issue</option>
                                <option value="Accident">Accident</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="db-description">Damage Description</label>
                            <textarea id="db-description" rows="3" placeholder="Describe the damage..."></textarea>
                        </div>
                        <div class="form-group">
                            <label for="db-repair-cost">Repair Cost (₹)</label>
                            <input type="number" id="db-repair-cost" required min="0" step="0.01">
                        </div>
                        <div class="form-group">
                            <label>Damage Images</label>
                            <input type="file" id="db-images" multiple accept="image/jpeg,image/png" onchange="previewDamageImages()">
                            <div id="image-preview" class="image-preview-grid"></div>
                        </div>
                        <button type="submit" class="btn btn-primary" style="width: 100%;">Generate Bill</button>
                    </form>
                </div>
            </div>
        </div>
    `;
    // Load bookings for dropdown
    loadBookingOptions();
    
    // Handle form submit
    document.getElementById('damage-bill-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await submitDamageBill();
    });
}

async function loadBookingOptions() {
    try {
        const bookings = await Bookings.getAllBookings();
        const select = document.getElementById('db-booking-id');
        
        bookings.forEach(b => {
            const option = document.createElement('option');
            option.value = b.id;
            option.textContent = `#${b.id} - ${b.user_name} - ${b.vehicle_name}`;
            option.dataset.customerName = b.user_name;
            option.dataset.vehicleName = b.vehicle_name;
            // Check different possible field names for return date
            option.dataset.returnDate = b.returnDate || b.return_date || b.returndate || '';
            option.dataset.securityDeposit = b.advancePaid || 2000;
            select.appendChild(option);
        });
    } catch (err) {
        console.error('Error loading bookings:', err);
    }
}

function autoFillBookingDetails() {
    const select = document.getElementById('db-booking-id');
    const option = select.options[select.selectedIndex];
    
    if (option.value) {
        document.getElementById('db-customer-name').value = option.dataset.customerName || '';
        document.getElementById('db-vehicle-name').value = option.dataset.vehicleName || '';
        document.getElementById('db-return-date').value = option.dataset.returnDate || '';
    } else {
        document.getElementById('db-customer-name').value = '';
        document.getElementById('db-vehicle-name').value = '';
        document.getElementById('db-return-date').value = '';
    }
}

function previewDamageImages() {
    const input = document.getElementById('db-images');
    const preview = document.getElementById('image-preview');
    preview.innerHTML = '';
    
    Array.from(input.files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = document.createElement('img');
            img.src = e.target.result;
            img.className = 'preview-image';
            preview.appendChild(img);
        };
        reader.readAsDataURL(file);
    });
}

async function submitDamageBill() {
    const repairCost = document.getElementById('db-repair-cost').value;
    if (!repairCost) {
        showToast('Please enter repair cost', 'error');
        return;
    }

    // Get return date or use today's date as fallback
    let returnDate = document.getElementById('db-return-date').value;
    if (!returnDate) {
        returnDate = new Date().toISOString().split('T')[0];
    }

    // Get actual return date or use today's date as fallback
    let actualReturnDate = document.getElementById('db-actual-return-date').value;
    if (!actualReturnDate) {
        actualReturnDate = new Date().toISOString().split('T')[0];
    }

    const formData = {
        booking_id: document.getElementById('db-booking-id').value,
        customer_name: document.getElementById('db-customer-name').value,
        vehicle_name: document.getElementById('db-vehicle-name').value,
        return_date: returnDate,
        actual_return_date: actualReturnDate,
        damage_type: document.getElementById('db-damage-type').value,
        description: document.getElementById('db-description').value,
        repair_cost: parseFloat(repairCost),
        security_deposit: 0,
        extra_payable: parseFloat(repairCost),
        image_urls: []
    };

    try {
        const result = await DamageBills.create(formData);
        showToast(result.message, 'success');
        renderDamageBills();
        showDamageBillForm();
    } catch (err) {
        showToast('Error creating damage bill', 'error');
    }
}

async function viewDamageBillInvoice(id) {
    try {
        const bill = await DamageBills.getById(id);
        
        const imagesHtml = bill.image_urls && bill.image_urls.length > 0
            ? bill.image_urls.map(url => `<img src="${url}" class="invoice-image" alt="Damage">`).join('')
            : '<p>No images uploaded</p>';

        const invoiceHtml = `
            <div class="invoice">
                <div class="invoice-header">
                    <div>
                        <h2 class="invoice-title">🧾 Damage Bill Invoice</h2>
                        <p>Bill #${bill.id} | Booking #${bill.booking_id}</p>
                    </div>
                    <div class="text-right">
                        <p><strong>RentWheels</strong></p>
                        <p>Vehicle Rental System</p>
                    </div>
                </div>
                <div class="invoice-details">
                    <div style="display: flex; justify-content: space-between;">
                        <div>
                            <h4>Customer Details</h4>
                            <p>Name: ${bill.customer_name}</p>
                        </div>
                        <div>
                            <h4>Vehicle Details</h4>
                            <p>Vehicle: ${bill.vehicle_name}</p>
                            <p>Scheduled Return: ${formatDate(bill.return_date)}</p>
                            <p>Actual Return: ${formatDate(bill.actual_return_date)}</p>
                        </div>
                    </div>
                </div>
                <table class="booking-table" style="width: 100%; margin: 1rem 0;">
                    <thead>
                        <tr>
                            <th style="text-align: left;">Description</th>
                            <th style="text-align: right;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Damage Type</td>
                            <td style="text-align: right;">${bill.damage_type}</td>
                        </tr>
                        <tr>
                            <td colspan="2"><strong>Description:</strong><br>${bill.description || 'N/A'}</td>
                        </tr>
                        <tr>
                            <td>Repair Cost</td>
                            <td style="text-align: right;">₹${parseFloat(bill.repair_cost).toFixed(2)}</td>
                        </tr>
                    </tbody>
                </table>
                <div style="margin-top: 1rem;">
                    <h4>Damage Images</h4>
                    <div class="invoice-images">${imagesHtml}</div>
                </div>
                <div style="margin-top: 2rem; text-align: center;">
                    <button class="btn btn-primary" onclick="window.print()">Print Invoice</button>
                </div>
            </div>
        `;
        
        showModal('Damage Bill Invoice', invoiceHtml);
    } catch (err) {
        showToast('Error loading damage bill', 'error');
    }
}

async function deleteDamageBill(id) {
    if (!confirm('Are you sure you want to delete this damage bill?')) return;
    
    try {
        await DamageBills.delete(id);
        showToast('Damage bill deleted', 'success');
        renderDamageBills();
    } catch (err) {
        showToast('Error deleting damage bill', 'error');
    }
}

// ===== CONTACT MESSAGES =====
async function loadContactMessages() {
    const container = document.getElementById('contact-messages-list');
    if (!container) return;
    
    try {
        const response = await fetch('http://localhost:8080/api/contact-messages');
        const messages = await response.json();
        
        if (messages.length === 0) {
            container.innerHTML = '<p style="padding: 1rem; text-align: center;">No messages found</p>';
            return;
        }
        
        container.innerHTML = `
            <table class="booking-table">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Message</th>
                        <th>Date</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${messages.map(msg => `
                        <tr>
                            <td>${msg.id}</td>
                            <td>${msg.name}</td>
                            <td>${msg.email}</td>
                            <td>${msg.phone || '-'}</td>
                            <td style="max-width: 300px;">${msg.message}</td>
                            <td>${new Date(msg.created_at).toLocaleDateString()}</td>
                            <td><span class="status-badge ${msg.status.toLowerCase()}">${msg.status}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    } catch (err) {
        console.error('Error loading contact messages:', err);
        container.innerHTML = '<p style="padding: 1rem; text-align: center; color: red;">Error loading messages</p>';
    }
}

// Make function available globally
window.loadContactMessages = loadContactMessages;

function showSection(section, navItem) {
    document.querySelectorAll('.sidebar-menu-item').forEach(item => item.classList.remove('active'));
    if (navItem) navItem.classList.add('active');

    document.querySelectorAll('.section-content').forEach(sec => sec.classList.remove('active'));
    const sectionEl = document.getElementById('section-' + section);
    if (sectionEl) {
        sectionEl.classList.add('active');
    }

    const titles = {
        'overview': 'Dashboard Overview',
        'vehicles': 'Manage Vehicles',
        'bookings': 'All Bookings',
        'pending-payments': 'Pending Payment Requests',
        'returns': 'Return Vehicle',
        'cancelled': 'Cancelled Bookings',
        'users': 'User Management',
        'damage-bills': 'Generate Damage Bill',
        'contact-messages': 'Contact Messages'
    };
    document.getElementById('page-title').textContent = titles[section];

    if (section === 'overview') renderOverview();
    if (section === 'vehicles') renderVehicles();
    if (section === 'bookings') {
        console.log('showSection: Calling renderAllBookings');
        renderAllBookings();
    }
    if (section === 'booking-requests') renderBookingRequests();
    if (section === 'returns') renderReturns();
    if (section === 'cancelled') renderCancelled();
    if (section === 'users') renderUsers();
    if (section === 'damage-bills') {
        renderDamageBills();
        showDamageBillForm();
    }
    if (section === 'contact-messages') loadContactMessages();
}

async function processReturn(id) {
    if (!confirm('Mark this vehicle as returned?')) return;
    const result = await Bookings.returnVehicle(id);
    if (result && !result.error) {
        showToast('Vehicle marked as returned', 'success');
        renderReturns();
    } else {
        showToast(result?.error || 'Failed to process return', 'error');
    }
}

async function deleteVehicle(id) {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;
    const result = await Vehicles.delete(id);
    if (result && !result.error) {
        showToast('Vehicle deleted successfully', 'success');
        renderVehicles();
    } else {
        showToast(result?.error || 'Failed to delete vehicle', 'error');
    }
}

const KERALA_VEHICLE_DISTRICTS = [
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam', 'Idukki',
    'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram', 'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
];

function escapeHtmlAttr(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;');
}

function buildVehicleLocationSelectHtml(selected) {
    const cur = (selected || '').trim();
    let html = '<option value="">Select District</option>';
    if (cur && !KERALA_VEHICLE_DISTRICTS.includes(cur)) {
        html += `<option value="${escapeHtmlAttr(cur)}" selected>${escapeHtmlAttr(cur)} — pick a district below to update</option>`;
    }
    for (const d of KERALA_VEHICLE_DISTRICTS) {
        html += `<option value="${d}"${cur === d ? ' selected' : ''}>${d}</option>`;
    }
    return html;
}

function bookingPickupRaw(b) {
    if (!b) return null;
    return b.pickupDate ?? b.pickup_date ?? null;
}

function bookingReturnRaw(b) {
    if (!b) return null;
    return b.returnDate ?? b.return_date ?? null;
}

async function editVehicle(id) {
    const vehicle = await Vehicles.getById(id);
    if (!vehicle || vehicle.error || vehicle.id == null) {
        showToast(vehicle?.error || 'Vehicle not found', 'error');
        return;
    }

    const content = `
        <form id="edit-vehicle-form" class="add-form" style="padding: 1rem; display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div class="form-group">
                <label class="form-label">Vehicle Name</label>
                <input type="text" id="edit-v-name" class="form-input" value="${vehicle.name}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Brand</label>
                <input type="text" id="edit-v-brand" class="form-input" value="${vehicle.brand}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Type</label>
                <select id="edit-v-type" class="form-input" required>
                    <option value="CAR" ${vehicle.type === 'CAR' ? 'selected' : ''}>Car</option>
                    <option value="BIKE" ${vehicle.type === 'BIKE' ? 'selected' : ''}>Bike</option>
                    <option value="SUV" ${vehicle.type === 'SUV' ? 'selected' : ''}>SUV</option>
                    <option value="VAN" ${vehicle.type === 'VAN' ? 'selected' : ''}>Van</option>
                    <option value="TRUCK" ${vehicle.type === 'TRUCK' ? 'selected' : ''}>Truck</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Fuel Type</label>
                <select id="edit-v-fuel" class="form-input">
                    <option value="PETROL" ${vehicle.fuelType === 'PETROL' ? 'selected' : ''}>Petrol</option>
                    <option value="DIESEL" ${vehicle.fuelType === 'DIESEL' ? 'selected' : ''}>Diesel</option>
                    <option value="ELECTRIC" ${vehicle.fuelType === 'ELECTRIC' ? 'selected' : ''}>Electric</option>
                    <option value="CNG" ${vehicle.fuelType === 'CNG' ? 'selected' : ''}>CNG</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Seats</label>
                <input type="number" id="edit-v-seats" class="form-input" value="${vehicle.seats}">
            </div>
            <div class="form-group">
                <label class="form-label">Price/Day (₹)</label>
                <input type="number" id="edit-v-price" class="form-input" value="${vehicle.pricePerDay}" required>
            </div>
            <div class="form-group">
                <label class="form-label">Transmission</label>
                <select id="edit-v-transmission" class="form-input">
                    <option value="Manual" ${vehicle.transmission === 'Manual' ? 'selected' : ''}>Manual</option>
                    <option value="Automatic" ${vehicle.transmission === 'Automatic' ? 'selected' : ''}>Automatic</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Mileage</label>
                <input type="text" id="edit-v-mileage" class="form-input" value="${vehicle.mileage || ''}">
            </div>
            <div class="form-group">
                <label class="form-label">Location (district)</label>
                <select id="edit-v-location" class="form-input" required>${buildVehicleLocationSelectHtml(vehicle.location)}</select>
            </div>
            <div class="form-group">
                <label class="form-label">Status</label>
                <select id="edit-v-status" class="form-input">
                    <option value="true" ${vehicle.isAvailable ? 'selected' : ''}>Available</option>
                    <option value="false" ${!vehicle.isAvailable ? 'selected' : ''}>Rented/Maintenance</option>
                </select>
            </div>
            <div class="form-group" style="grid-column: 1 / -1;">
                <label class="form-label">Image URL</label>
                <input type="url" id="edit-v-image" class="form-input" value="${vehicle.image_url || ''}">
            </div>
            <div class="form-group" style="grid-column: 1 / -1;">
                <label class="form-label">Description</label>
                <textarea id="edit-v-description" class="form-input" rows="3">${vehicle.description || ''}</textarea>
            </div>
            <button type="submit" class="btn btn-primary" style="grid-column: 1 / -1; margin-top: 1rem;">Update Vehicle</button>
        </form>
    `;

    showModal('Edit Vehicle', content);

    const form = document.getElementById('edit-vehicle-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const updatedData = {
            name: document.getElementById('edit-v-name').value,
            brand: document.getElementById('edit-v-brand').value,
            type: document.getElementById('edit-v-type').value,
            fuelType: document.getElementById('edit-v-fuel').value,
            seats: parseInt(document.getElementById('edit-v-seats').value),
            pricePerDay: parseFloat(document.getElementById('edit-v-price').value),
            location: document.getElementById('edit-v-location').value,
            transmission: document.getElementById('edit-v-transmission').value,
            mileage: document.getElementById('edit-v-mileage').value,
            image_url: document.getElementById('edit-v-image').value,
            description: document.getElementById('edit-v-description').value,
            isAvailable: document.getElementById('edit-v-status').value === 'true'
        };

        const result = await Vehicles.update(id, updatedData);
        if (result && !result.error) {
            showToast('Vehicle updated successfully', 'success');
            hideModal();
            renderVehicles();
        } else {
            showToast(result?.error || 'Failed to update vehicle', 'error');
        }
    });
}

// Booking actions for dashboard/history
window.showCancelBooking = async (id) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    const result = await Bookings.cancel(id);
    if (result && !result.error) {
        showToast('Booking cancelled successfully', 'success');
        if (typeof loadUserBookings === 'function') loadUserBookings();
    } else {
        showToast(result?.error || 'Failed to cancel booking', 'error');
    }
};

window.showReturnVehicle = async (id) => {
    if (!confirm('Mark this vehicle as returned?')) return;
    const result = await Bookings.returnVehicle(id);
    if (result && !result.error) {
        showToast('Vehicle returned successfully', 'success');
        if (typeof loadUserBookings === 'function') loadUserBookings();
    } else {
        showToast(result?.error || 'Failed to process return', 'error');
    }
};

window.viewInvoice = async (id) => {
    const bookings = await (Auth.isAdmin() ? Bookings.getAllBookings() : Bookings.getUserBookings(Auth.getUser().id));
    const booking = bookings.find(b => b.id === id);
    if (!booking) return showToast('Booking not found', 'error');
    
    // Check if there's a return record for this booking
    let returnRecord = null;
    if (Auth.isAdmin()) {
        try {
            returnRecord = await API.get(`/bookings/return-by-booking/${id}`);
        } catch (e) {}
    }
    
    // If return exists, show return invoice
    if (returnRecord && returnRecord.id) {
        const invoiceHtml = `
            <div class="invoice">
                <div class="invoice-header">
                    <div>
                        <h2 class="invoice-title">🧾 Vehicle Return Invoice</h2>
                        <p>Booking #${booking.id} | Return #${returnRecord.id}</p>
                    </div>
                    <div class="text-right">
                        <p><strong>RentWheels</strong></p>
                        <p>Vehicle Rental System</p>
                    </div>
                </div>
                <div class="invoice-details">
                    <div style="display: flex; justify-content: space-between;">
                        <div>
                            <h4>Customer Details</h4>
                            <p>Name: ${booking.user_name || 'Customer'}</p>
                            <p>Email: ${booking.user_email || 'N/A'}</p>
                        </div>
                        <div>
                            <h4>Vehicle Details</h4>
                            <p>Vehicle: ${booking.vehicle_name || 'Vehicle'}</p>
                            <p>Original Return: ${formatDate(booking.returnDate)}</p>
                            <p>Actual Return: ${formatDate(returnRecord.return_date)}</p>
                        </div>
                    </div>
                </div>
                <table class="booking-table" style="width: 100%; margin: 1rem 0;">
                    <thead>
                        <tr>
                            <th style="text-align: left;">Description</th>
                            <th style="text-align: right;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Total Rent Amount</td>
                            <td style="text-align: right;">₹${returnRecord.total_rent}</td>
                        </tr>
                        <tr>
                            <td>Security Deposit (Advance Paid)</td>
                            <td style="text-align: right;">₹${returnRecord.security_deposit}</td>
                        </tr>
                        <tr>
                            <td>Delay Days</td>
                            <td style="text-align: right;">${returnRecord.delay_days} days</td>
                        </tr>
                        <tr>
                            <td>Late Fee (5% per day)</td>
                            <td style="text-align: right;">₹${parseFloat(returnRecord.late_fee).toFixed(2)}</td>
                        </tr>
                        <tr>
                            <td>Vehicle Condition</td>
                            <td style="text-align: right;">${returnRecord.vehicle_condition}</td>
                        </tr>
                        <tr>
                            <td>Refund Status</td>
                            <td style="text-align: right;">${returnRecord.refund_status === 'REFUNDED' ? 'Refunded' : 'Not Refunded'}</td>
                        </tr>
                        ${returnRecord.refund_reason ? `<tr><td>Reason</td><td style="text-align: right;">${returnRecord.refund_reason}</td></tr>` : ''}
                        <tr style="border-top: 2px solid #eee;">
                            <td><strong>Final Payable Amount</strong></td>
                            <td style="text-align: right;"><strong>₹${parseFloat(returnRecord.final_amount).toFixed(2)}</strong></td>
                        </tr>
                    </tbody>
                </table>
                <div style="margin-top: 2rem; text-align: center;">
                    <button class="btn btn-primary" onclick="window.print()">Print Invoice</button>
                </div>
            </div>
        `;
        showModal('Return Invoice', invoiceHtml);
        return;
    }
    
    // Check if booking is cancelled or rejected - show cancellation invoice
    if (booking.status === 'CANCELLED' || booking.status === 'REJECTED') {
        const cancelInvoiceHtml = `
            <div class="invoice">
                <div class="invoice-header">
                    <div>
                        <h2 class="invoice-title" style="color: #dc2626;">❌ Cancellation Invoice</h2>
                        <p>Booking #${booking.id}</p>
                    </div>
                    <div class="text-right">
                        <p><strong>RentWheels</strong></p>
                        <p>Vehicle Rental System</p>
                    </div>
                </div>
                <div class="invoice-details">
                    <div style="display: flex; justify-content: space-between;">
                        <div>
                            <h4>Customer Details</h4>
                            <p>Name: ${booking.user_name || 'Customer'}</p>
                            <p>Email: ${booking.user_email || 'N/A'}</p>
                        </div>
                        <div>
                            <h4>Vehicle Details</h4>
                            <p>Vehicle: ${booking.vehicle_name || 'Vehicle'}</p>
                            <p>Booking Dates: ${formatDate(booking.pickupDate)} to ${formatDate(booking.returnDate)}</p>
                        </div>
                    </div>
                </div>
                <table class="booking-table" style="width: 100%; margin: 1rem 0;">
                    <thead>
                        <tr>
                            <th style="text-align: left;">Description</th>
                            <th style="text-align: right;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Total Rental Amount</td>
                            <td style="text-align: right;">₹${booking.totalCost}</td>
                        </tr>
                        <tr>
                            <td>Advance Paid</td>
                            <td style="text-align: right;">₹${booking.advancePaid || 0}</td>
                        </tr>
                        <tr style="background: #fee2e2;">
                            <td><strong>Cancellation ${booking.status === 'REJECTED' ? '(Rejected by Admin)' : ''}</strong></td>
                            <td style="text-align: right;"><strong>-₹${booking.advancePaid || 0}</strong></td>
                        </tr>
                        ${booking.cancelReason ? `<tr>
                            <td colspan="2" style="background: #fef3c7; padding: 15px; margin-top: 10px;">
                                <strong>Reason:</strong> ${booking.cancelReason}
                            </td>
                        </tr>` : ''}
                        <tr style="border-top: 2px solid #eee;">
                            <td><strong>Refund Amount</strong></td>
                            <td style="text-align: right;"><strong>₹${booking.advancePaid || 0}</strong></td>
                        </tr>
                    </tbody>
                </table>
                <div style="margin-top: 2rem; text-align: center;">
                    <button class="btn btn-primary" onclick="window.print()">Print Invoice</button>
                </div>
            </div>
        `;
        showModal('Cancellation Invoice', cancelInvoiceHtml);
        return;
    }
    
    // Original booking invoice
    // Compute correct security deposit by vehicle type
    const getInvoiceDeposit = (type) => {
        if (type === 'BIKE') return 700;
        if (type === 'SUV') return 1500;
        if (type === 'TRUCK') return 2000;
        if (type === 'VAN') return 1800;
        return 1000; // CAR default
    };
    const invoiceDeposit = booking.advancePaid || getInvoiceDeposit((booking.vehicle_type || booking.vehicleType || '').toUpperCase());
    const rentalCharges = (parseFloat(booking.totalCost) - invoiceDeposit).toFixed(2);
    const invoiceHtml = `
        <div class="invoice">
            <div class="invoice-header">
                <div>
                    <h2 class="invoice-title">🧾 Rental Invoice</h2>
                    <p>Booking #${booking.id}</p>
                </div>
                <div class="text-right">
                    <p><strong>RentWheels</strong></p>
                    <p>Vehicle Rental System</p>
                </div>
            </div>
            <div class="invoice-details">
                <div style="display: flex; justify-content: space-between;">
                    <div>
                        <h4>Customer Details</h4>
                        <p>Name: ${booking.user_name || 'Customer'}</p>
                        <p>Email: ${booking.user_email || 'N/A'}</p>
                    </div>
                    <div>
                        <h4>Vehicle Details</h4>
                        <p>Vehicle: ${booking.vehicle_name || 'Vehicle'}</p>
                        <p>Dates: ${formatDate(booking.pickupDate)} to ${formatDate(booking.returnDate)}</p>
                    </div>
                </div>
            </div>
            <table class="booking-table" style="width: 100%; margin: 1rem 0;">
                <thead>
                    <tr>
                        <th style="text-align: left;">Description</th>
                        <th style="text-align: right;">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Rental Charges</td>
                        <td style="text-align: right;">₹${rentalCharges}</td>
                    </tr>
                    <tr>
                        <td>Security Deposit (Refundable)</td>
                        <td style="text-align: right;">₹${invoiceDeposit}.00</td>
                    </tr>
                    <tr style="border-top: 2px solid #eee;">
                        <td><strong>Total Paid</strong></td>
                        <td style="text-align: right;"><strong>₹${booking.totalCost}</strong></td>
                    </tr>
                </tbody>
            </table>
            <div style="margin-top: 2rem; text-align: center;">
                <button class="btn btn-primary" onclick="window.print()">Print Invoice</button>
            </div>
        </div>
    `;
    showModal('Booking Invoice', invoiceHtml);
};


// ===== UI HELPERS =====

// Show toast notification
function showToast(message, type = 'info') {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    // Show toast
    setTimeout(() => toast.classList.add('show'), 10);

    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Show modal
function showModal(title, content) {
    const modalOverlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    if (!modalOverlay) {
        // Create modal if doesn't exist
        const modalHtml = `
            <div class="modal-overlay" id="modal-overlay">
                <div class="modal">
                    <div class="modal-header">
                        <h3 class="modal-title" id="modal-title"></h3>
                        <button class="modal-close" onclick="hideModal()">&times;</button>
                    </div>
                    <div class="modal-body" id="modal-body"></div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);

        // Add overlay click to close
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'modal-overlay') hideModal();
        });
    }

    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = content;
    document.getElementById('modal-overlay').classList.add('active');
}

// Hide modal
function hideModal() {
    const modal = document.getElementById('modal-overlay');
    if (modal) {
        modal.classList.remove('active');
        // Remove dynamically created modals after animation
        setTimeout(() => {
            if (modal.id === 'modal-overlay' && !modal.classList.contains('active')) {
                const parent = modal.parentElement;
                if (parent && parent.tagName !== 'BODY') {
                    modal.remove();
                }
            }
        }, 300);
    }
    // Also check for damage-bill-modal
    const damageModal = document.getElementById('damage-bill-modal');
    if (damageModal) {
        damageModal.classList.remove('active');
        setTimeout(() => damageModal.remove(), 300);
    }
}

// Vehicle Images Modal Functions
let currentVehicleId = null;

async function openVehicleImagesModal(vehicleId) {
    currentVehicleId = vehicleId;
    const modal = document.getElementById('vehicle-images-modal');
    modal.style.display = 'flex';
    await loadVehicleImages(vehicleId);
}

function closeVehicleImagesModal() {
    const modal = document.getElementById('vehicle-images-modal');
    modal.style.display = 'none';
    currentVehicleId = null;
}

async function loadVehicleImages(vehicleId) {
    const container = document.getElementById('vehicle-images-container');
    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    
    const images = await Vehicles.getImages(vehicleId);
    
    if (!images || images.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--gray-600);">No images uploaded yet.</p>';
        return;
    }
    
    container.innerHTML = `
        <div class="vehicle-images-grid">
            ${images.map(img => `
                <div class="vehicle-image-item ${img.is_primary ? 'primary' : ''}">
                    <img src="${img.image_url}" alt="Vehicle image" onerror="this.src='https://via.placeholder.com/150?text=No+Image'">
                    <div class="vehicle-image-actions">
                        ${!img.is_primary ? `<button class="set-primary" onclick="setPrimaryImage(${vehicleId}, ${img.id})">Set Primary</button>` : '<span style="color: white; font-size: 0.7rem;">Primary</span>'}
                        <button class="delete-image" onclick="deleteVehicleImage(${vehicleId}, ${img.id})">Delete</button>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

async function uploadVehicleImage() {
    if (!currentVehicleId) return;
    
    const fileInput = document.getElementById('new-image-file');
    const isPrimary = document.getElementById('new-image-primary').checked;
    
    if (!fileInput.files || fileInput.files.length === 0) {
        showToast('Please select an image file', 'error');
        return;
    }
    
    const file = fileInput.files[0];
    
    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
        showToast('File size must be less than 5MB', 'error');
        return;
    }
    
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
        showToast('Only image files (JPG, PNG, GIF, WebP) are allowed', 'error');
        return;
    }
    
    const formData = new FormData();
    formData.append('image', file);
    formData.append('is_primary', isPrimary);
    
    try {
        const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
        const response = await fetch(`${API_BASE_URL}/vehicles/${currentVehicleId}/images/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast('Image uploaded successfully', 'success');
            fileInput.value = '';
            document.getElementById('new-image-primary').checked = false;
            await loadVehicleImages(currentVehicleId);
            renderVehicles(); // Refresh the table to update image count
        } else {
            showToast(result?.error || 'Failed to upload image', 'error');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showToast('Failed to upload image', 'error');
    }
}

async function addVehicleImage() {
    if (!currentVehicleId) return;
    
    const imageUrl = document.getElementById('new-image-url').value.trim();
    const isPrimary = document.getElementById('new-image-primary').checked;
    
    if (!imageUrl) {
        showToast('Please enter an image URL', 'error');
        return;
    }
    
    const result = await Vehicles.addImage(currentVehicleId, {
        image_url: imageUrl,
        is_primary: isPrimary
    });
    
    if (result && !result.error) {
        showToast('Image added successfully', 'success');
        document.getElementById('new-image-url').value = '';
        document.getElementById('new-image-primary').checked = false;
        await loadVehicleImages(currentVehicleId);
        renderVehicles(); // Refresh the table to update image count
    } else {
        showToast(result?.error || 'Failed to add image', 'error');
    }
}

async function deleteVehicleImage(vehicleId, imageId) {
    if (!confirm('Are you sure you want to delete this image?')) return;
    
    const result = await Vehicles.deleteImage(vehicleId, imageId);
    
    if (result && !result.error) {
        showToast('Image deleted successfully', 'success');
        await loadVehicleImages(vehicleId);
        renderVehicles(); // Refresh the table to update image count
    } else {
        showToast(result?.error || 'Failed to delete image', 'error');
    }
}

async function setPrimaryImage(vehicleId, imageId) {
    const result = await Vehicles.setPrimaryImage(vehicleId, imageId);
    
    if (result && !result.error) {
        showToast('Primary image updated', 'success');
        await loadVehicleImages(vehicleId);
    } else {
        showToast(result?.error || 'Failed to set primary image', 'error');
    }
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// Calculate days between dates
function calculateDays(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 1;
}

// Calculate booking cost
function calculateCost(pricePerDay, pickupDate, returnDate, vehicleType = 'CAR') {
    const days = calculateDays(pickupDate, returnDate);
    const subtotal = days * pricePerDay;
    const gst = subtotal * 0.18;
    const getDeposit = (type) => {
        if (type === 'BIKE') return 700;
        if (type === 'SUV') return 1500;
        if (type === 'TRUCK') return 2000;
        if (type === 'VAN') return 1800;
        return 1000; // CAR default
    };
    const deposit = getDeposit(vehicleType);
    const total = subtotal + gst + deposit;

    return {
        days,
        subtotal,
        gst,
        deposit,
        total
    };
}

// ===== PAGE INITIALIZATION =====

// Initialize browse page
async function initBrowsePage() {
    const urlParams = new URLSearchParams(window.location.search);

    // Initial filters from URL
    if (urlParams.get('search')) {
        document.getElementById('search-input').value = urlParams.get('search');
        Vehicles.setFilter('search', urlParams.get('search'));
    }
    if (urlParams.get('type')) {
        const type = urlParams.get('type');
        const checkbox = document.getElementById(`filter-${type.toLowerCase()}`);
        if (checkbox) {
            checkbox.checked = true;
            Vehicles.filters.types.push(type);
        }
    }
    if (urlParams.get('location')) {
        document.getElementById('filter-location').value = urlParams.get('location');
        Vehicles.setFilter('location', urlParams.get('location'));
    }
    if (urlParams.get('pickupLocation')) {
        document.getElementById('filter-pickup-location').value = urlParams.get('pickupLocation');
        Vehicles.setFilter('pickupLocation', urlParams.get('pickupLocation'));
    }
    if (urlParams.get('dropoffLocation')) {
        document.getElementById('filter-dropoff-location').value = urlParams.get('dropoffLocation');
        Vehicles.setFilter('dropoffLocation', urlParams.get('dropoffLocation'));
    }
    if (urlParams.get('pickupDate')) {
        const d = urlParams.get('pickupDate');
        if (document.getElementById('filter-pickup')) document.getElementById('filter-pickup').value = d;
        if (document.getElementById('search-pickup')) document.getElementById('search-pickup').value = d;
        Vehicles.setFilter('pickupDate', d);
    }
    if (urlParams.get('returnDate')) {
        const d = urlParams.get('returnDate');
        if (document.getElementById('filter-return')) document.getElementById('filter-return').value = d;
        if (document.getElementById('search-return')) document.getElementById('search-return').value = d;
        Vehicles.setFilter('returnDate', d);
    }

    // Expose applyFilters globally for inline onchange events
    window.applyFilters = async () => {
        // Collect checkbox values
        const types = [];
        if (document.getElementById('filter-car')?.checked) types.push('CAR');
        if (document.getElementById('filter-bike')?.checked) types.push('BIKE');
        if (document.getElementById('filter-suv')?.checked) types.push('SUV');
        if (document.getElementById('filter-van')?.checked) types.push('VAN');
        if (document.getElementById('filter-truck')?.checked) types.push('TRUCK');
        Vehicles.filters.types = types;

        const fuels = [];
        if (document.getElementById('filter-petrol')?.checked) fuels.push('PETROL');
        if (document.getElementById('filter-diesel')?.checked) fuels.push('DIESEL');
        if (document.getElementById('filter-electric')?.checked) fuels.push('ELECTRIC');
        if (document.getElementById('filter-cng')?.checked) fuels.push('CNG');
        Vehicles.filters.fuels = fuels;

        // Collect other filters
        Vehicles.filters.minPrice = document.getElementById('min-price')?.value || '';
        Vehicles.filters.maxPrice = document.getElementById('max-price')?.value || '';
        Vehicles.filters.location = document.getElementById('filter-location')?.value || '';
        Vehicles.filters.pickupLocation = document.getElementById('filter-pickup-location')?.value || '';
        Vehicles.filters.dropoffLocation = document.getElementById('filter-dropoff-location')?.value || '';
        Vehicles.filters.seats = document.getElementById('filter-seats')?.value || '';
        Vehicles.filters.search = document.getElementById('search-input')?.value || '';
        Vehicles.filters.pickupDate = document.getElementById('filter-pickup')?.value || '';
        Vehicles.filters.returnDate = document.getElementById('filter-return')?.value || '';

        // Collect sort
        Vehicles.sort.by = document.getElementById('sort-by')?.value || 'pricePerDay';
        Vehicles.sort.direction = document.getElementById('sort-dir')?.value || 'asc';

        await Vehicles.applyFilters();
    };

    window.clearFilters = async () => {
        const checkboxes = document.querySelectorAll('.filter-option input');
        checkboxes.forEach(c => c.checked = false);

        if (document.getElementById('min-price')) document.getElementById('min-price').value = '';
        if (document.getElementById('max-price')) document.getElementById('max-price').value = '';
        if (document.getElementById('filter-location')) document.getElementById('filter-location').value = '';
        if (document.getElementById('filter-seats')) document.getElementById('filter-seats').value = '';
        if (document.getElementById('filter-pickup')) document.getElementById('filter-pickup').value = '';
        if (document.getElementById('filter-return')) document.getElementById('filter-return').value = '';
        if (document.getElementById('search-input')) document.getElementById('search-input').value = '';

        Vehicles.clearFilters();
        await Vehicles.applyFilters();
    };

    window.syncAndSearch = (type) => {
        const top = document.getElementById(`search-${type}`);
        const side = document.getElementById(`filter-${type}`);
        if (top && side) {
            side.value = top.value;
        }
        window.applyFilters();
    };

    window.setView = (mode, event) => {
        if (event) event.preventDefault();
        Vehicles.viewMode = mode;
        document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
        if (event && event.currentTarget) event.currentTarget.classList.add('active');
        Vehicles.applyFilters();
    };

    // Initial load
    await Vehicles.applyFilters();
}

// Smart Time Input Handler
function initSmartTimeInput(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;

    // Create wrapper and suggestions container
    const wrapper = document.createElement('div');
    wrapper.className = 'time-input-wrapper';
    input.parentNode.insertBefore(wrapper, input);
    wrapper.appendChild(input);

    const suggestionsDiv = document.createElement('div');
    suggestionsDiv.className = 'time-suggestions';
    wrapper.appendChild(suggestionsDiv);

    // Add hint text
    const hint = document.createElement('div');
    hint.className = 'input-hint';
    hint.textContent = 'Enter hour (1-12) or full time (e.g., 2:30 PM)';
    wrapper.appendChild(hint);

    let selectedIndex = -1;

    function generateSuggestions(value) {
        const suggestions = [];
        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();
        
        // Parse input
        const parsed = parseTimeInput(value);
        if (!parsed) return suggestions;

        if (parsed.type === 'hour') {
            // User entered just an hour (e.g., "3")
            const hour = parsed.value;
            
            // Determine if AM or PM is more appropriate
            let suggestedPeriod = 'AM';
            let suggestedHour = hour;

            // If current time is PM and hour is reasonable for PM, suggest PM
            if (currentHour >= 12 && hour <= 11) {
                suggestedPeriod = 'PM';
            }
            // If current time is AM and hour is reasonable for AM, suggest AM
            else if (currentHour < 12 && hour <= 11) {
                suggestedPeriod = 'AM';
            }
            // For hours 12, always suggest PM (noon/midnight context)
            else if (hour === 12) {
                suggestedPeriod = 'PM';
            }

            // Create suggestions
            suggestions.push({
                display: `${hour}:00 ${suggestedPeriod}`,
                value: `${hour}:00 ${suggestedPeriod}`,
                isPrimary: true
            });

            // Add alternative period
            const altPeriod = suggestedPeriod === 'AM' ? 'PM' : 'AM';
            suggestions.push({
                display: `${hour}:00 ${altPeriod}`,
                value: `${hour}:00 ${altPeriod}`,
                isPrimary: false
            });

            // Add common minute variations
            [15, 30, 45].forEach(minute => {
                suggestions.push({
                    display: `${hour}:${minute} ${suggestedPeriod}`,
                    value: `${hour}:${minute} ${suggestedPeriod}`,
                    isPrimary: false
                });
            });
        } else if (parsed.type === 'partial') {
            // User entered hour:minute without AM/PM (e.g., "2:30")
            const hour = parsed.hour;
            const minute = parsed.minute;
            
            let suggestedPeriod = 'AM';
            if (currentHour >= 12 && hour <= 11) {
                suggestedPeriod = 'PM';
            } else if (currentHour < 12 && hour <= 11) {
                suggestedPeriod = 'AM';
            } else if (hour === 12) {
                suggestedPeriod = 'PM';
            }

            suggestions.push({
                display: `${hour}:${minute.toString().padStart(2, '0')} ${suggestedPeriod}`,
                value: `${hour}:${minute.toString().padStart(2, '0')} ${suggestedPeriod}`,
                isPrimary: true
            });

            const altPeriod = suggestedPeriod === 'AM' ? 'PM' : 'AM';
            suggestions.push({
                display: `${hour}:${minute.toString().padStart(2, '0')} ${altPeriod}`,
                value: `${hour}:${minute.toString().padStart(2, '0')} ${altPeriod}`,
                isPrimary: false
            });
        } else if (parsed.type === 'full') {
            // User entered full time (e.g., "2:30 PM")
            suggestions.push({
                display: parsed.value,
                value: parsed.value,
                isPrimary: true
            });
        }

        return suggestions;
    }

    function parseTimeInput(value) {
        value = value.trim().toUpperCase();
        
        // Match full time format: "2:30 PM" or "2:30PM"
        const fullMatch = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
        if (fullMatch) {
            return {
                type: 'full',
                value: `${fullMatch[1]}:${fullMatch[2]} ${fullMatch[3]}`,
                hour: parseInt(fullMatch[1]),
                minute: parseInt(fullMatch[2]),
                period: fullMatch[3].toUpperCase()
            };
        }

        // Match partial time: "2:30" (no AM/PM)
        const partialMatch = value.match(/^(\d{1,2}):(\d{2})$/);
        if (partialMatch) {
            return {
                type: 'partial',
                hour: parseInt(partialMatch[1]),
                minute: parseInt(partialMatch[2])
            };
        }

        // Match hour only: "2" or "2 PM"
        const hourMatch = value.match(/^(\d{1,2})(?:\s*(AM|PM))?$/i);
        if (hourMatch) {
            const hour = parseInt(hourMatch[1]);
            if (hour >= 1 && hour <= 12) {
                if (hourMatch[2]) {
                    // Has AM/PM
                    return {
                        type: 'full',
                        value: `${hour}:00 ${hourMatch[2].toUpperCase()}`,
                        hour: hour,
                        minute: 0,
                        period: hourMatch[2].toUpperCase()
                    };
                } else {
                    // Just hour
                    return {
                        type: 'hour',
                        value: hour
                    };
                }
            }
        }

        return null;
    }

    function showSuggestions(suggestions) {
        suggestionsDiv.innerHTML = '';
        selectedIndex = -1;

        if (suggestions.length === 0) {
            suggestionsDiv.classList.remove('show');
            return;
        }

        suggestions.forEach((suggestion, index) => {
            const item = document.createElement('div');
            item.className = 'time-suggestion-item' + (suggestion.isPrimary ? ' primary' : '');
            item.innerHTML = `
                <span>${suggestion.display}</span>
                ${suggestion.isPrimary ? '<span class="time-suggestion-label">Suggested</span>' : ''}
            `;
            item.addEventListener('click', () => selectSuggestion(suggestion));
            item.addEventListener('mouseenter', () => {
                selectedIndex = index;
                updateSelection();
            });
            suggestionsDiv.appendChild(item);
        });

        suggestionsDiv.classList.add('show');
    }

    function updateSelection() {
        const items = suggestionsDiv.querySelectorAll('.time-suggestion-item');
        items.forEach((item, index) => {
            item.classList.toggle('selected', index === selectedIndex);
        });
    }

    function selectSuggestion(suggestion) {
        input.value = suggestion.value;
        suggestionsDiv.classList.remove('show');
        selectedIndex = -1;
    }

    // Event listeners
    input.addEventListener('input', function() {
        const suggestions = generateSuggestions(this.value);
        showSuggestions(suggestions);
    });

    input.addEventListener('focus', function() {
        if (this.value) {
            const suggestions = generateSuggestions(this.value);
            showSuggestions(suggestions);
        }
    });

    input.addEventListener('blur', function() {
        // Delay to allow click on suggestions
        setTimeout(() => {
            suggestionsDiv.classList.remove('show');
        }, 200);
    });

    input.addEventListener('keydown', function(e) {
        const items = suggestionsDiv.querySelectorAll('.time-suggestion-item');
        
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
            updateSelection();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            selectedIndex = Math.max(selectedIndex - 1, 0);
            updateSelection();
        } else if (e.key === 'Enter' && selectedIndex >= 0) {
            e.preventDefault();
            const suggestions = generateSuggestions(this.value);
            if (suggestions[selectedIndex]) {
                selectSuggestion(suggestions[selectedIndex]);
            }
        } else if (e.key === 'Escape') {
            suggestionsDiv.classList.remove('show');
            selectedIndex = -1;
        }
    });

    // Auto-populate on blur if only hour is entered
    input.addEventListener('blur', function() {
        const parsed = parseTimeInput(this.value);
        if (parsed && parsed.type === 'hour') {
            const now = new Date();
            const currentHour = now.getHours();
            let period = 'AM';
            
            if (currentHour >= 12 && parsed.value <= 11) {
                period = 'PM';
            } else if (currentHour < 12 && parsed.value <= 11) {
                period = 'AM';
            } else if (parsed.value === 12) {
                period = 'PM';
            }
            
            this.value = `${parsed.value}:00 ${period}`;
        }
    });
}

// Initialize smart time inputs when booking page loads
function initBookingTimeInputs() {
    initSmartTimeInput('pickup-time');
    initSmartTimeInput('dropoff-time');
}

// Initialize login page
function initLoginPage() {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const tabButtons = document.querySelectorAll('.tab');

    // Tab switching
    tabButtons.forEach(tab => {
        tab.addEventListener('click', () => {
            tabButtons.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const target = tab.dataset.tab;
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(`${target}-content`).classList.add('active');
        });
    });

    // Login form submit
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            const result = await Auth.login(email, password);

            if (result.success) {
                showToast('Login successful!', 'success');
                setTimeout(() => {
                    if (Auth.isAdmin()) {
                        window.location.href = 'admin/admin.html';
                    } else {
                        window.location.href = 'dashboard.html';
                    }
                }, 1000);
            } else {
                showToast(result.message, 'error');
            }
        });
    }

    // Register form submit
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const userData = {
                fullName: document.getElementById('register-name').value,
                email: document.getElementById('register-email').value,
                phone: document.getElementById('register-phone').value,
                password: document.getElementById('register-password').value
            };

            const result = await Auth.register(userData);

            if (result.success) {
                showToast('Registration successful! Please login.', 'success');
                // Switch to login tab
                document.querySelector('[data-tab="login"]').click();
                registerForm.reset();
            } else {
                showToast(result.message, 'error');
            }
        });
    }
}

// Load user bookings for history page
async function loadUserBookings(filter = 'all') {
    const user = Auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    const bookings = await Bookings.getUserBookings(user.id);
    const container = document.getElementById('bookings-list');
    if (!container) return;

    if (!bookings || bookings.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📋</div>
                <h3>No bookings yet</h3>
                <p>Browse vehicles and make your first booking!</p>
                <a href="browse.html" class="btn btn-primary mt-2">Browse Vehicles</a>
            </div>
        `;
        return;
    }

    // Apply filtering
    let filtered = bookings;
    if (filter !== 'all') {
        filtered = bookings.filter(b => {
            const status = (b.status || 'PENDING').toLowerCase();
            if (filter === 'confirmed') {
                return status === 'confirmed';
            } else if (filter === 'pending') {
                return status === 'pending';
            }
            return status === filter;
        });
    }

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state"><p>No ${filter} bookings found.</p></div>`;
        return;
    }

    container.innerHTML = filtered.map(b => {
        const typeIcon = { 'CAR': 'fa-car', 'BIKE': 'fa-motorcycle', 'SUV': 'fa-truck', 'VAN': 'fa-shuttle-van', 'TRUCK': 'fa-truck' };
        const statusClass = b.status ? b.status.toLowerCase() : 'pending';
        const statusLabel = b.status || 'PENDING';

        return `
            <div class="booking-card" data-status="${(b.status || 'PENDING').toLowerCase()}">
                <div class="booking-card-header">
                    <span class="booking-id">Booking #${b.id}</span>
                    <span class="booking-status status-${statusClass}">${statusLabel}</span>
                </div>
                <div class="booking-card-body">
                    <div class="booking-vehicle-img">
                        ${b.vehicle?.image_url ? `<img src="${b.vehicle.image_url}" style="width:100%;height:100%;object-fit:cover;border-radius:var(--radius);">` : `<i class="fas ${typeIcon[b.vehicle?.type] || 'fa-car'}"></i>`}
                    </div>
                    <div class="booking-details">
                        <h4>${b.vehicle?.name || 'Vehicle'}</h4>
                        <div class="booking-meta">
                            <span><i class="fas fa-calendar-alt"></i> ${formatDate(b.pickupDate)} - ${formatDate(b.returnDate)}</span>
                            <span><i class="fas fa-map-marker-alt"></i> ${b.pickupLocation || 'Main Hub'}</span>
                            <span><i class="fas fa-clock"></i> ${b.totalDays} Days</span>
                        </div>
                    </div>
                    <div class="booking-price">
                        <div class="booking-price-amount">₹${b.totalCost}</div>
                        <div class="booking-price-label">Total Amount</div>
                    </div>
                </div>
                <div class="booking-card-footer">
                    <button class="btn btn-outline btn-sm" onclick="viewInvoice(${b.id})">Invoice</button>
                    ${(b.status === 'CONFIRMED' || b.status === 'PENDING') ? `<button class="btn btn-danger btn-sm" onclick="showCancelBooking(${b.id})">Cancel</button>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// Initialize booking page
async function initBookingPage() {
    const user = Auth.getUser();
    if (!user) {
        window.location.href = 'login.html?redirect=' + encodeURIComponent(window.location.href);
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const vehicleId = urlParams.get('vehicleId');
    if (!vehicleId) {
        window.location.href = 'browse.html';
        return;
    }

    const vehicle = await Vehicles.getById(vehicleId);
    if (!vehicle || vehicle.error || vehicle.id == null) {
        showToast(vehicle?.error || 'Vehicle not found', 'error');
        window.location.href = 'browse.html';
        return;
    }

    // Set vehicle info UI
    const iconEl = document.getElementById('vehicle-icon');
    const nameEl = document.getElementById('vehicle-name');
    const brandEl = document.getElementById('vehicle-brand');
    const locEl = document.getElementById('vehicle-location');
    const priceEl = document.getElementById('cost-per-day');

    // Load vehicle image
    if (iconEl) {
        const images = await Vehicles.getImages(vehicleId);
        const primaryImage = images.find(img => img.is_primary) || images[0];
        if (primaryImage) {
            iconEl.src = primaryImage.image_url;
        } else if (vehicle.image_url) {
            iconEl.src = vehicle.image_url;
        } else {
            iconEl.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23f3f4f6" width="100" height="100"/><text x="50" y="50" font-family="Arial" font-size="12" fill="%239ca3af" text-anchor="middle" dy=".3em">No Image</text></svg>';
        }
    }
    if (nameEl) nameEl.textContent = vehicle.name;
    if (brandEl) brandEl.textContent = vehicle.brand;
    if (locEl) locEl.textContent = vehicle.location;
    if (priceEl) priceEl.textContent = vehicle.pricePerDay;

    // Auto-set pickup location to vehicle's location
    const pickupLocationEl = document.getElementById('pickup-location');
    if (pickupLocationEl && vehicle.location) {
        pickupLocationEl.value = vehicle.location;
    }

    // Advance amount
    // Security deposit / Advance based on vehicle type
    const getDeposit = (type) => {
        if (type === 'BIKE') return 700;
        if (type === 'SUV') return 1500;
        if (type === 'TRUCK') return 2000;
        if (type === 'VAN') return 1800;
        return 1000; // CAR default
    };
    const advance = getDeposit(vehicle.type);
    const advEl = document.getElementById('advance-amount');
    if (advEl) advEl.textContent = '₹' + advance;

    // Prefill form
    if (document.getElementById('full-name')) document.getElementById('full-name').value = user.name || '';
    if (document.getElementById('email')) document.getElementById('email').value = user.email || '';
    if (document.getElementById('phone')) document.getElementById('phone').value = user.phone || '';

    const pickupInput = document.getElementById('pickup-date');
    const returnInput = document.getElementById('return-date');

    const today = new Date().toISOString().split('T')[0];
    if (pickupInput) pickupInput.min = today;
    if (returnInput) returnInput.min = today;

    const bookingParams = new URLSearchParams(window.location.search);
    const storageKey = 'rentwheels_last_booking_dates';

    function isValidDateStr(dateStr) {
        if (!dateStr || typeof dateStr !== 'string') return false;
        return /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
    }

    function saveBookingDates(pickupDate, returnDate) {
        try {
            localStorage.setItem(storageKey, JSON.stringify({ pickupDate, returnDate }));
        } catch (e) {
        }
    }

    function loadSavedBookingDates() {
        try {
            const raw = localStorage.getItem(storageKey);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : null;
        } catch (e) {
            return null;
        }
    }

    function compareDateStr(a, b) {
        if (!isValidDateStr(a) || !isValidDateStr(b)) return null;
        return a.localeCompare(b);
    }

    function applyPrefillDates() {
        if (!pickupInput || !returnInput) return;

        const urlPickup = bookingParams.get('pickupDate');
        const urlReturn = bookingParams.get('returnDate');

        const saved = loadSavedBookingDates();
        const savedPickup = saved?.pickupDate;
        const savedReturn = saved?.returnDate;

        const candidatePickup = isValidDateStr(urlPickup) ? urlPickup : (isValidDateStr(savedPickup) ? savedPickup : null);
        const candidateReturn = isValidDateStr(urlReturn) ? urlReturn : (isValidDateStr(savedReturn) ? savedReturn : null);

        if (candidatePickup && compareDateStr(candidatePickup, today) >= 0) {
            pickupInput.value = pickupInput.value || candidatePickup;
        }
        if (candidateReturn && compareDateStr(candidateReturn, today) >= 0) {
            returnInput.value = returnInput.value || candidateReturn;
        }

        if (pickupInput.value && returnInput.value && compareDateStr(returnInput.value, pickupInput.value) < 0) {
            returnInput.value = pickupInput.value;
        }
    }

    applyPrefillDates();
    updateSummary();

    const availNote = document.getElementById('booking-availability-note');
    const submitBtn = document.getElementById('booking-submit-btn');
    const submitBtnDefaultHtml = submitBtn ? submitBtn.innerHTML : '';

    function updateSummary() {
        if (pickupInput?.value && returnInput?.value) {
            const costs = calculateCost(vehicle.pricePerDay, pickupInput.value, returnInput.value, vehicle.type);
            if (document.getElementById('cost-days')) document.getElementById('cost-days').textContent = costs.days;
            if (document.getElementById('cost-subtotal')) document.getElementById('cost-subtotal').textContent = costs.subtotal;
            if (document.getElementById('cost-gst')) document.getElementById('cost-gst').textContent = Math.round(costs.gst);
            if (document.getElementById('cost-deposit')) document.getElementById('cost-deposit').textContent = costs.deposit;
            if (document.getElementById('cost-total')) document.getElementById('cost-total').textContent = Math.round(costs.total);
        }
    }

    async function refreshBookingAvailability() {
        if (!pickupInput?.value || !returnInput?.value || !isValidDateStr(pickupInput.value) || !isValidDateStr(returnInput.value)) {
            if (availNote) {
                availNote.style.display = 'none';
                availNote.textContent = '';
            }
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = submitBtnDefaultHtml;
            }
            return;
        }
        if (compareDateStr(returnInput.value, pickupInput.value) < 0) {
            if (availNote) {
                availNote.style.display = 'none';
                availNote.textContent = '';
            }
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = submitBtnDefaultHtml;
            }
            return;
        }

        const v = await Vehicles.getById(vehicleId, { pickupDate: pickupInput.value, returnDate: returnInput.value });
        // Only block when the API clearly says unavailable — not on errors, missing field, or ambiguous responses.
        const ca = v && v.error == null && v.computed_available !== undefined && v.computed_available !== null
            ? Number(v.computed_available)
            : null;
        const explicitlyUnavailable = ca === 0;
        const explicitlyAvailable = ca === 1;

        if (availNote) {
            if (explicitlyUnavailable) {
                availNote.style.display = 'block';
                availNote.textContent = 'These dates are not available for this vehicle (another booking overlaps or that rental is still open). Change dates or choose another vehicle.';
            } else {
                availNote.style.display = 'none';
                availNote.textContent = '';
            }
        }
        if (submitBtn) {
            submitBtn.disabled = explicitlyUnavailable;
            submitBtn.innerHTML = explicitlyUnavailable
                ? '<i class="fas fa-ban"></i> Choose other dates or vehicle'
                : submitBtnDefaultHtml;
        }
    }

    await refreshBookingAvailability();

    pickupInput?.addEventListener('change', async () => {
        if (pickupInput?.value && returnInput?.value && compareDateStr(returnInput.value, pickupInput.value) < 0) {
            returnInput.value = pickupInput.value;
        }
        if (pickupInput?.value) {
            saveBookingDates(pickupInput.value, returnInput?.value || null);
        }
        updateSummary();
        await refreshBookingAvailability();
    });
    returnInput?.addEventListener('change', async () => {
        if (returnInput?.value) {
            saveBookingDates(pickupInput?.value || null, returnInput.value);
        }
        updateSummary();
        await refreshBookingAvailability();
    });

    window.selectPayment = (el) => {
        document.querySelectorAll('.payment-option').forEach(opt => opt.style.border = '2px solid var(--gray-300)');
        el.style.border = '2px solid var(--primary-color)';
        if (el.dataset.method === 'upi') {
            document.getElementById('payment-modal')?.classList.add('active');
        }
    };

    window.closePaymentModal = () => {
        document.getElementById('payment-modal')?.classList.remove('active');
    };

    const form = document.getElementById('booking-form');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            await refreshBookingAvailability();
            if (submitBtn?.disabled) {
                showToast('These dates are not available for this vehicle. Change dates or choose another vehicle.', 'error');
                return;
            }

            const totalCost = parseInt(document.getElementById('cost-total')?.textContent || 0);
            const transactionId = document.getElementById('transaction-id')?.value;

            if (!transactionId) {
                showToast('Please enter Transaction ID', 'warning');
                return;
            }

            // Validate phone number (must be exactly 10 digits)
            const phone = document.getElementById('phone')?.value;
            const phoneRegex = /^\d{10}$/;
            if (!phone || !phoneRegex.test(phone)) {
                showToast('Phone number must be exactly 10 digits!', 'error');
                return;
            }

            // Handle payment screenshot upload (mandatory)
            const paymentProofFile = document.getElementById('payment-proof')?.files[0];
            if (!paymentProofFile) {
                showToast('Please upload payment screenshot', 'warning');
                return;
            }
            let paymentProofBase64 = null;
            if (paymentProofFile) {
                paymentProofBase64 = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(paymentProofFile);
                });
            }

            const costs = calculateCost(vehicle.pricePerDay, pickupInput.value, returnInput.value, vehicle.type);

            const pickupTimeEl = document.getElementById('pickup-time');
            const dropoffTimeEl = document.getElementById('dropoff-time');

            const bookingData = {
                vehicle_id: vehicle.id,
                userId: user.id,
                pickupDate: pickupInput.value,
                returnDate: returnInput.value,
                pickupTime: pickupTimeEl?.dataset?.time24 || null,
                dropoffTime: dropoffTimeEl?.dataset?.time24 || null,
                pickupLocation: document.getElementById('pickup-location').value,
                dropoffLocation: document.getElementById('dropoff-location')?.value || document.getElementById('pickup-location').value,
                totalDays: costs.days,
                totalCost: costs.total,
                advancePaid: advance,
                transactionId: transactionId,
                paymentProof: paymentProofBase64,
                status: 'PENDING'
            };

            const result = await Bookings.create(bookingData);
            if (result && !result.error) {
                showToast('Booking successful!', 'success');
                setTimeout(() => window.location.href = 'dashboard.html', 1500);
            } else {
                showToast(result?.error || 'Booking failed', 'error');
            }
        });
    }

    // Smart Time Input Functionality
    const pickupTimeInput = document.getElementById('pickup-time');
    const dropoffTimeInput = document.getElementById('dropoff-time');

    function to24HourTime(hour12, minute, period) {
        const h = parseInt(hour12, 10);
        const m = parseInt(minute, 10);
        if (!(h >= 1 && h <= 12) || !(m >= 0 && m <= 59)) return null;

        let hour24 = h % 12;
        if (period === 'PM') hour24 += 12;
        return `${hour24.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`;
    }

    function resolvePeriodForDate(hour12, minute, referenceDateStr) {
        const now = new Date();
        const referenceDate = referenceDateStr ? new Date(`${referenceDateStr}T00:00:00`) : null;

        const buildCandidate = (period) => {
            const time24 = to24HourTime(hour12, minute, period);
            if (!time24) return null;

            if (!referenceDate) {
                return { period, time24, dateTime: null };
            }

            const candidate = new Date(referenceDate);
            const [hh, mm] = time24.split(':');
            candidate.setHours(parseInt(hh, 10), parseInt(mm, 10), 0, 0);
            return { period, time24, dateTime: candidate };
        };

        const am = buildCandidate('AM');
        const pm = buildCandidate('PM');
        if (!am || !pm) return null;

        if (referenceDate) {
            const sameDay = referenceDate.toDateString() === now.toDateString();
            if (sameDay) {
                const amAfter = am.dateTime.getTime() >= now.getTime();
                const pmAfter = pm.dateTime.getTime() >= now.getTime();
                if (amAfter && pmAfter) return (am.dateTime.getTime() <= pm.dateTime.getTime()) ? am : pm;
                if (amAfter) return am;
                if (pmAfter) return pm;
            }
        }

        const currentHour = now.getHours();
        const defaultPeriod = (parseInt(hour12, 10) === 12) ? 'PM' : (currentHour >= 12 ? 'PM' : 'AM');
        return defaultPeriod === 'PM' ? pm : am;
    }

    function createSmartTimeInput(inputElement) {
        if (!inputElement) return;

        // Reuse existing wrapper/suggestions container from booking.html if present
        const existingWrapper = inputElement.closest('.smart-time-input-wrapper') || inputElement.closest('.smart-time-wrapper');
        const wrapper = existingWrapper || (() => {
            const w = document.createElement('div');
            w.className = 'smart-time-wrapper';
            inputElement.parentNode.insertBefore(w, inputElement);
            w.appendChild(inputElement);
            return w;
        })();

        const existingSuggestions = wrapper.querySelector('.time-suggestions');
        const suggestionsDiv = existingSuggestions || (() => {
            const d = document.createElement('div');
            d.className = 'time-suggestions';
            wrapper.appendChild(d);
            return d;
        })();
        suggestionsDiv.style.display = 'none';

        // Add hint text (only if not already present in HTML)
        const formGroup = inputElement.closest('.form-group');
        const existingHint = wrapper.querySelector('.time-hint') || formGroup?.querySelector('.time-input-hint');
        if (!existingHint) {
            const hint = document.createElement('div');
            hint.className = 'time-hint';
            hint.textContent = 'Enter hour (1-12) or full time (e.g., 2:30 PM)';
            hint.style.fontSize = '0.75rem';
            hint.style.color = '#6b7280';
            hint.style.marginTop = '0.25rem';
            wrapper.appendChild(hint);
        }

        let selectedIndex = -1;

        function parseTimeInput(value) {
            value = value.trim().toUpperCase();
            
            // Match full time format: "2:30 PM" or "2:30PM"
            const fullMatch = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
            if (fullMatch) {
                const hour = parseInt(fullMatch[1], 10);
                const minute = parseInt(fullMatch[2], 10);
                const period = fullMatch[3].toUpperCase();
                if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
                return {
                    type: 'full',
                    value: `${hour}:${fullMatch[2]} ${period}`,
                    hour,
                    minute,
                    period
                };
            }

            // Match partial time: "2:30" (no AM/PM)
            const partialMatch = value.match(/^(\d{1,2}):(\d{2})$/);
            if (partialMatch) {
                const hour = parseInt(partialMatch[1], 10);
                const minute = parseInt(partialMatch[2], 10);
                if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
                return {
                    type: 'partial',
                    hour,
                    minute
                };
            }

            // Match hour only: "2" or "2 PM"
            const hourMatch = value.match(/^(\d{1,2})(?:\s*(AM|PM))?$/i);
            if (hourMatch) {
                const hour = parseInt(hourMatch[1], 10);
                if (hour >= 1 && hour <= 12) {
                    if (hourMatch[2]) {
                        const period = hourMatch[2].toUpperCase();
                        return {
                            type: 'full',
                            value: `${hour}:00 ${period}`,
                            hour,
                            minute: 0,
                            period
                        };
                    }
                    return {
                        type: 'hour',
                        value: hour
                    };
                }
            }

            return null;
        }

        function normalizeAndStore(value) {
            const parsed = parseTimeInput(value);
            if (!parsed) {
                delete inputElement.dataset.time24;
                return null;
            }

            const referenceDateStr = (inputElement.id === 'pickup-time') ? pickupInput?.value : returnInput?.value;

            if (parsed.type === 'full') {
                const time24 = to24HourTime(parsed.hour, parsed.minute, parsed.period);
                if (!time24) {
                    delete inputElement.dataset.time24;
                    return null;
                }
                inputElement.dataset.time24 = time24;
                return { display: parsed.value, time24 };
            }

            if (parsed.type === 'partial') {
                const resolved = resolvePeriodForDate(parsed.hour, parsed.minute, referenceDateStr);
                if (!resolved) {
                    delete inputElement.dataset.time24;
                    return null;
                }
                inputElement.dataset.time24 = resolved.time24;
                return {
                    display: `${parsed.hour}:${parsed.minute.toString().padStart(2, '0')} ${resolved.period}`,
                    time24: resolved.time24
                };
            }

            if (parsed.type === 'hour') {
                const resolved = resolvePeriodForDate(parsed.value, 0, referenceDateStr);
                if (!resolved) {
                    delete inputElement.dataset.time24;
                    return null;
                }
                inputElement.dataset.time24 = resolved.time24;
                return {
                    display: `${parsed.value}:00 ${resolved.period}`,
                    time24: resolved.time24
                };
            }

            delete inputElement.dataset.time24;
            return null;
        }

        function generateSuggestions(value) {
            const suggestions = [];
            const parsed = parseTimeInput(value);
            if (!parsed) return suggestions;

            const referenceDateStr = (inputElement.id === 'pickup-time') ? pickupInput?.value : returnInput?.value;

            if (parsed.type === 'hour') {
                // User entered just an hour (e.g., "3")
                const hour = parsed.value;

                const resolved = resolvePeriodForDate(hour, 0, referenceDateStr);
                const suggestedPeriod = resolved?.period || 'AM';

                // Create suggestions
                suggestions.push({
                    display: `${hour}:00 ${suggestedPeriod}`,
                    value: `${hour}:00 ${suggestedPeriod}`,
                    isPrimary: true
                });

                // Add alternative period
                const altPeriod = suggestedPeriod === 'AM' ? 'PM' : 'AM';
                suggestions.push({
                    display: `${hour}:00 ${altPeriod}`,
                    value: `${hour}:00 ${altPeriod}`,
                    isPrimary: false
                });

                // Add common minute variations
                [15, 30, 45].forEach(minute => {
                    const minuteResolved = resolvePeriodForDate(hour, minute, referenceDateStr);
                    const minutePeriod = minuteResolved?.period || suggestedPeriod;
                    suggestions.push({
                        display: `${hour}:${minute.toString().padStart(2, '0')} ${minutePeriod}`,
                        value: `${hour}:${minute.toString().padStart(2, '0')} ${minutePeriod}`,
                        isPrimary: false
                    });
                });
            } else if (parsed.type === 'partial') {
                // User entered hour:minute without AM/PM (e.g., "2:30")
                const hour = parsed.hour;
                const minute = parsed.minute;

                const resolved = resolvePeriodForDate(hour, minute, referenceDateStr);
                const suggestedPeriod = resolved?.period || 'AM';

                suggestions.push({
                    display: `${hour}:${minute.toString().padStart(2, '0')} ${suggestedPeriod}`,
                    value: `${hour}:${minute.toString().padStart(2, '0')} ${suggestedPeriod}`,
                    isPrimary: true
                });

                const altPeriod = suggestedPeriod === 'AM' ? 'PM' : 'AM';
                suggestions.push({
                    display: `${hour}:${minute.toString().padStart(2, '0')} ${altPeriod}`,
                    value: `${hour}:${minute.toString().padStart(2, '0')} ${altPeriod}`,
                    isPrimary: false
                });
            } else if (parsed.type === 'full') {
                // User entered full time (e.g., "2:30 PM")
                suggestions.push({
                    display: parsed.value,
                    value: parsed.value,
                    isPrimary: true
                });
            }

            return suggestions;
        }

        function showSuggestions(suggestions) {
            suggestionsDiv.innerHTML = '';
            selectedIndex = -1;

            if (suggestions.length === 0) {
                suggestionsDiv.style.display = 'none';
                return;
            }

            suggestions.forEach((suggestion, index) => {
                const item = document.createElement('div');
                item.className = 'time-suggestion-item';
                if (suggestion.isPrimary) {
                    item.classList.add('primary');
                }
                item.innerHTML = `
                    <span>${suggestion.display}</span>
                    ${suggestion.isPrimary ? '<span class="suggestion-label">Suggested</span>' : ''}
                `;
                item.addEventListener('click', () => selectSuggestion(suggestion));
                item.addEventListener('mouseenter', () => {
                    selectedIndex = index;
                    updateSelection();
                });
                suggestionsDiv.appendChild(item);
            });

            suggestionsDiv.style.display = 'block';
        }

        function updateSelection() {
            const items = suggestionsDiv.querySelectorAll('.time-suggestion-item');
            items.forEach((item, index) => {
                if (index === selectedIndex) {
                    item.classList.add('selected');
                } else {
                    item.classList.remove('selected');
                }
            });
        }

        function selectSuggestion(suggestion) {
            inputElement.value = suggestion.value;
            suggestionsDiv.style.display = 'none';
            selectedIndex = -1;
            inputElement.classList.add('auto-populated');
            setTimeout(() => inputElement.classList.remove('auto-populated'), 1000);

            normalizeAndStore(suggestion.value);
        }

        // Event listeners
        inputElement.addEventListener('input', function() {
            const suggestions = generateSuggestions(this.value);
            showSuggestions(suggestions);

            normalizeAndStore(this.value);
        });

        inputElement.addEventListener('focus', function() {
            if (this.value) {
                const suggestions = generateSuggestions(this.value);
                showSuggestions(suggestions);
            }

            normalizeAndStore(this.value);
        });

        inputElement.addEventListener('blur', function() {
            // Delay to allow click on suggestions
            setTimeout(() => {
                suggestionsDiv.style.display = 'none';
            }, 200);
        });

        inputElement.addEventListener('keydown', function(e) {
            const items = suggestionsDiv.querySelectorAll('.time-suggestion-item');
            
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
                updateSelection();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                selectedIndex = Math.max(selectedIndex - 1, 0);
                updateSelection();
            } else if (e.key === 'Enter' && selectedIndex >= 0) {
                e.preventDefault();
                const suggestions = generateSuggestions(this.value);
                if (suggestions[selectedIndex]) {
                    selectSuggestion(suggestions[selectedIndex]);
                }
            } else if (e.key === 'Escape') {
                suggestionsDiv.style.display = 'none';
                selectedIndex = -1;
            }
        });

        inputElement.addEventListener('blur', function() {
            const normalized = normalizeAndStore(this.value);
            if (normalized && this.value !== normalized.display) {
                this.value = normalized.display;
                this.classList.add('auto-populated');
                setTimeout(() => this.classList.remove('auto-populated'), 1000);
            }
        });
    }

    // Initialize smart time inputs
    createSmartTimeInput(pickupTimeInput);
    createSmartTimeInput(dropoffTimeInput);

    // If user changes the date after entering a time, re-resolve AM/PM to keep stored TIME unambiguous.
    pickupInput?.addEventListener('change', () => {
        if (pickupTimeInput?.value) {
            pickupTimeInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
    });
    returnInput?.addEventListener('change', () => {
        if (dropoffTimeInput?.value) {
            dropoffTimeInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
    });
}

// Initialize dashboard
async function initDashboard() {
    const user = Auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    // Update basic user info
    const welcomeName = document.getElementById('welcome-name');
    if (welcomeName) welcomeName.textContent = user.name;

    const userNameEl = document.getElementById('user-name');
    if (userNameEl) userNameEl.textContent = user.name;

    const userEmailEl = document.getElementById('user-email');
    if (userEmailEl) userEmailEl.textContent = user.email;

    const avatarEl = document.getElementById('user-avatar');
    if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();

    // Fetch and display stats
    const bookings = await Bookings.getUserBookings(user.id);
    if (bookings) {
        const total = bookings.length;
        const pending = bookings.filter(b => b.status === 'PENDING').length;
        const bookedCount = bookings.filter(b => b.status === 'CONFIRMED').length;
        const completed = bookings.filter(b => b.status === 'COMPLETED').length;
        const cancelled = bookings.filter(b => b.status === 'CANCELLED').length;

        if (document.getElementById('stat-total')) document.getElementById('stat-total').textContent = total;
        if (document.getElementById('stat-booked')) document.getElementById('stat-booked').textContent = bookedCount;
        if (document.getElementById('stat-completed')) document.getElementById('stat-completed').textContent = completed;
        if (document.getElementById('stat-cancelled')) document.getElementById('stat-cancelled').textContent = cancelled;

        // Render recent activity
        const activityList = document.getElementById('activity-list');
        if (activityList) {
            if (bookings.length === 0) {
                activityList.innerHTML = `
                    <div class="activity-item">
                        <div class="activity-icon" style="background: #f3f4f6; color: #9ca3af;">
                            <i class="fas fa-info-circle"></i>
                        </div>
                        <div class="activity-details">
                            <h4>No recent activity</h4>
                            <p>Your booking history will appear here</p>
                        </div>
                    </div>
                `;
            } else {
                const recentBookings = [...bookings].sort((a, b) => b.id - a.id).slice(0, 5);
                activityList.innerHTML = recentBookings.map(b => {
                    const statusColors = {
                        'PENDING': '#f59e0b',
                        'CONFIRMED': '#10b981',
                        'COMPLETED': '#6366f1',
                        'CANCELLED': '#ef4444'
                    };
                    const color = statusColors[b.status] || '#6b7280';

                    return `
                        <div class="activity-item">
                            <div class="activity-icon" style="background: ${color}20; color: ${color};">
                                <i class="fas ${b.status === 'CONFIRMED' ? 'fa-check-circle' : b.status === 'PENDING' ? 'fa-clock' : 'fa-history'}"></i>
                            </div>
                            <div class="activity-details" style="flex: 1;">
                                <div style="display: flex; justify-content: space-between;">
                                    <h4>Booking #${b.id} - ${b.vehicle_name || 'Vehicle'}</h4>
                                    <span style="color: ${color}; font-size: 0.75rem; font-weight: 700;">${(b.status === 'CONFIRMED' || b.status === 'PENDING') ? 'Booked' : b.status}</span>
                                </div>
                                <p>${formatDate(b.pickupDate)} - ${formatDate(b.returnDate)}</p>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }
    }

    // Expose toggleSidebar globally
    window.toggleSidebar = () => {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) sidebar.classList.toggle('active');
    };

    window.showProfile = () => {
        const user = Auth.getUser() || {};
        const initial = (user.name || 'U').charAt(0).toUpperCase();

        const content = `
            <div style="padding: 1rem;">
                <div style="text-align: center; margin-bottom: 1.5rem;">
                    <div id="avatar-initial" style="width: 100px; height: 100px; background: var(--primary-color); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 2.5rem; color: white; margin: 0 auto;">${initial}</div>
                </div>
                <form id="profile-form">
                    <div class="form-group">
                        <label class="form-label">Full Name</label>
                        <input type="text" id="edit-name" class="form-input" value="${user.name || ''}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Email</label>
                        <input type="email" class="form-input" value="${user.email || ''}" readonly style="background: var(--gray-100);">
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%;">Save Changes</button>
                </form>
            </div>
        `;

        showModal('Edit Profile', content);

        document.getElementById('profile-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const updatedUser = { ...user, name: document.getElementById('edit-name').value };
            localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(updatedUser));
            showToast('Profile updated!', 'success');
            hideModal();
            location.reload();
        });
    };

    window.showReturnVehicle = (bookingId) => {
        const content = `
            <div style="padding: 1rem; text-align: center;">
                <p>Are you sure you want to return this vehicle?</p>
                <div style="margin-top: 1.5rem; display: flex; gap: 1rem;">
                    <button class="btn btn-outline" style="flex: 1;" onclick="hideModal()">Cancel</button>
                    <button class="btn btn-primary" style="flex: 1;" onclick="Bookings.confirmReturn(${bookingId})">Confirm Return</button>
                </div>
            </div>
        `;
        showModal('Return Vehicle', content);
    };

    Bookings.confirmReturn = async (bookingId) => {
        const result = await Bookings.returnVehicle(bookingId);
        if (result && !result.error) {
            showToast('Vehicle returned successfully!', 'success');
            hideModal();
            initDashboard();
        } else {
            showToast(result?.error || 'Failed to return vehicle', 'error');
        }
    };
}

// Load user bookings for history page
async function loadUserBookings(filter = 'all') {
    const user = Auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    const container = document.getElementById('bookings-list');
    if (!container) return;

    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    const bookings = await Bookings.getUserBookings(user.id);
    if (!bookings) {
        container.innerHTML = '<p>Error loading bookings. Please try again.</p>';
        return;
    }

    window.allBookings = bookings; // Store for filtering

    renderBookingList(bookings, filter);
}

function renderBookingList(bookings, filter = 'all') {
    const container = document.getElementById('bookings-list');
    if (!container) return;

    let filtered = filter === 'all'
        ? bookings
        : bookings.filter(b => b.status.toUpperCase() === filter.toUpperCase());

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📋</div>
                <h3>No bookings found</h3>
                <p>${filter === 'all' ? "You haven't made any bookings yet." : "No " + filter + " bookings found."}</p>
                <a href="browse.html" class="btn btn-primary mt-3">Browse Vehicles</a>
            </div>
        `;
        return;
    }

    const typeIcon = { 'CAR': 'fa-car', 'BIKE': 'fa-motorcycle', 'SUV': 'fa-truck', 'VAN': 'fa-shuttle-van', 'TRUCK': 'fa-truck' };

    container.innerHTML = filtered.map(b => {
        // For rejected bookings, show the rejection reason
        const rejectionNote = b.status === 'REJECTED' && b.cancelReason ? `
            <div class="rejection-reason" style="background: #fee2e2; color: #991b1b; padding: 10px; border-radius: 8px; margin-top: 10px;">
                <i class="fas fa-info-circle"></i> <strong>Rejected:</strong> ${b.cancelReason}
            </div>
        ` : '';
        
        return `
        <div class="booking-card">
            <div class="booking-card-header">
                <span class="booking-id">#${b.id}</span>
                <span class="booking-status status-${b.status.toLowerCase()}">${b.status}</span>
            </div>
            <div class="booking-card-body">
                <div class="booking-vehicle-img">
                    <i class="fas ${typeIcon[b.vehicle_type] || 'fa-car'}"></i>
                </div>
                <div class="booking-details">
                    <h4>${b.vehicle_name || 'Vehicle'}</h4>
                    <div class="booking-meta">
                        <span><i class="fas fa-calendar"></i> ${formatDate(b.pickupDate)} to ${formatDate(b.returnDate)}</span>
                        <span><i class="fas fa-map-marker-alt"></i> ${b.pickupLocation || 'N/A'}</span>
                    </div>
                    ${rejectionNote}
                </div>
                <div class="booking-price">
                    <div class="booking-price-amount">₹${b.totalCost}</div>
                    <div class="booking-price-label">Advance Paid: ₹${b.advancePaid}</div>
                </div>
            </div>
            <div class="booking-card-footer">
                <button class="btn btn-outline" onclick="viewInvoice(${b.id})">
                    <i class="fas fa-file-invoice"></i> View Invoice
                </button>
                ${b.status === 'PENDING' || b.status === 'CONFIRMED' ? `
                    <button class="btn btn-danger" onclick="showCancelBooking(${b.id})">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                ` : ''}
            </div>
        </div>
    `}).join('');
}

window.filterBookings = (status, btn) => {
    document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    renderBookingList(window.allBookings, status);
};

// Note: viewInvoice is defined above at line 943

window.showCancelBooking = (id) => {
    // Redirect to the cancel booking page
    window.location.href = `/customer/cancel-booking.html?id=${id}`;
};

window.confirmCancelBooking = async (id) => {
    const result = await Bookings.cancel(id);
    if (result && !result.error) {
        showToast('Booking cancelled', 'success');
        hideModal();
        loadUserBookings();
    } else {
        showToast(result?.error || 'Failed to cancel', 'error');
    }
};

// Load popular vehicles for index page
async function initIndexPage(location = '') {
    const container = document.getElementById('popular-vehicles');
    if (!container) return;

    container.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

    // Temporarily set location filter if provided
    const prevLocation = Vehicles.filters.location;
    if (location) Vehicles.filters.location = location;

    const vehicles = await Vehicles.getAll();

    // Restore original location filter
    Vehicles.filters.location = prevLocation;

    if (!vehicles || vehicles.length === 0) {
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 2rem;"><h3>No vehicles found for this location.</h3></div>';
        return;
    }

    // Show top 6 vehicles as "popular"
    container.innerHTML = vehicles.slice(0, 6).map(v => Vehicles.renderCard(v)).join('');
}


// Initialize cancel page
async function initCancelPage() {
    const user = Auth.getUser();
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const bookingId = urlParams.get('id');
    if (!bookingId) {
        window.location.href = 'history.html';
        return;
    }

    // Fetch user bookings
    const bookings = await Bookings.getUserBookings(user.id);
    const booking = bookings.find(b => b.id == bookingId);

    if (!booking) {
        showToast('Booking not found', 'error');
        window.location.href = 'history.html';
        return;
    }

    // Update UI with booking details
    const container = document.getElementById('booking-details-content');
    if (container) {
        container.innerHTML = `
            <div class="booking-summary-box">
                <h3 style="margin-top:0; color: #dc2626;"><i class="fas fa-info-circle"></i> Booking Details</h3>
                <div class="detail-row">
                    <span>Booking ID:</span>
                    <strong>#${booking.id}</strong>
                </div>
                <div class="detail-row">
                    <span>Vehicle:</span>
                    <strong>${booking.vehicle_name || 'Vehicle'}</strong>
                </div>
                <div class="detail-row">
                    <span>Pickup Date:</span>
                    <strong>${formatDate(booking.pickupDate)}</strong>
                </div>
                <div class="detail-row">
                    <span>Return Date:</span>
                    <strong>${formatDate(booking.returnDate)}</strong>
                </div>
                <div class="detail-row">
                    <span>Total Cost:</span>
                    <strong>₹${booking.totalCost}</strong>
                </div>
                <div class="detail-row">
                    <span>Advance Paid:</span>
                    <strong>₹${booking.advancePaid || 0}</strong>
                </div>
                <div class="detail-row">
                    <span>Security Deposit:</span>
                    <strong>₹${booking.securityDeposit || booking.advancePaid || 0}</strong>
                </div>
            </div>
        `;
    }

    // Refund logic (12h notice)
    const pickupTime = new Date(booking.pickupDate).getTime();
    const now = new Date().getTime();
    const hoursLeft = (pickupTime - now) / (1000 * 60 * 60);
    const advanceAmt = booking.advancePaid || 0;

    let refundAmount = 0;
    let refundMsg = "";

    if (hoursLeft >= 12) {
        refundAmount = advanceAmt;
        refundMsg = "Full refund applicable (>12h notice)";
    } else {
        refundAmount = 0;
        refundMsg = "Non-refundable (<12h notice)";
        const warning = document.getElementById('refund-warning');
        if (warning) warning.style.display = 'flex';
        const paymentGroup = document.getElementById('refund-payment-group');
        if (paymentGroup) paymentGroup.style.display = 'none';
    }

    const refundDisplay = document.getElementById('display-refund-amount');
    if (refundDisplay) refundDisplay.textContent = `₹${refundAmount}`;
    const policyMsg = document.getElementById('refund-policy-msg');
    if (policyMsg) policyMsg.textContent = refundMsg;

    // Handle form submit
    const form = document.getElementById('cancel-process-form');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const reason = document.getElementById('reason-select').value;
            const upi = document.getElementById('refund-upi')?.value;

            if (refundAmount > 0 && !upi) {
                showToast('Please provide UPI ID for refund', 'warning');
                return;
            }

            if (!confirm('Are you sure you want to cancel this booking?')) return;

            const result = await Bookings.cancel(bookingId, reason);
            if (result && !result.error) {
                showToast('Booking cancelled successfully', 'success');
                // Redirect to cancel invoice page with booking details
                setTimeout(() => {
                    const refund = result.refundAmount || refundAmount;
                    window.location.href = `cancel-invoice.html?id=${bookingId}&reason=${encodeURIComponent(reason || 'Not specified')}&refund=${refund}`;
                }, 1500);
            } else {
                showToast(result?.error || 'Failed to cancel booking', 'error');
            }
        });
    }
}


// ===== INITIALIZE ON PAGE LOAD =====
document.addEventListener('DOMContentLoaded', () => {
    // Check which page we're on
    const path = window.location.pathname;
    
    // Skip processing for customer cancel pages - they have their own JS
    if (path.includes('customer/cancel-') || path.includes('customer/')) {
        return;
    }

    // Prevent past dates in any date picker globally
    const currentToday = new Date().toISOString().split('T')[0];
    document.querySelectorAll('input[type="date"]').forEach(input => {
        input.min = currentToday;
    });

    // Initialize auth state first
    Auth.init();

    if (path.includes('browse.html') || path.endsWith('browse.html')) {
        initBrowsePage();
    } else if (path.includes('login.html')) {
        initLoginPage();
    } else if (path.includes('booking.html')) {
        initBookingPage();
    } else if (path.includes('dashboard.html')) {
        initDashboard();
    } else if (path.includes('history.html')) {
        loadUserBookings();
    } else if (path.includes('admin/') || path.includes('admin.html')) {
        initAdminPage();
    } else if (path.includes('cancel.html')) {
        initCancelPage();
    } else if (path.includes('customer/cancel-')) {
        // Customer cancel pages - do nothing, they have their own JS
    } else {
        // Default to index page init if on root or index.html
        initIndexPage();
    }


    // Logout handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            Auth.logout();
        });
    }
});


// Export for use in HTML
window.logout = () => Auth.logout();

// Check login and redirect
window.checkLogin = function() {
    const token = localStorage.getItem('rentwheels_token');
    if (token) {
        window.location.href = 'dashboard.html';
    } else {
        window.location.href = 'login.html';
    }
};

window.API = API;
window.Auth = Auth;
window.Vehicles = Vehicles;
window.Bookings = Bookings;
window.Users = Users;
window.showToast = showToast;
window.showModal = showModal;
window.hideModal = hideModal;
window.formatDate = formatDate;
window.calculateDays = calculateDays;
window.calculateCost = calculateCost;
