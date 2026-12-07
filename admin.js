const adminMsg = document.getElementById('adminMsg');
const ordersResult = document.getElementById('ordersResult');
const bookingsResult = document.getElementById('bookingsResult');
const menuResult = document.getElementById('menuResult');
const addDishForm = document.getElementById('addDishForm');
const addDishErr = document.getElementById('addDishErr');

// Readable names for the order status values
const statusLabels = {
    received: 'Received',
    preparing: 'Preparing',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
};

// Which status can come next (same rules as the backend, so only valid buttons are shown)
const deliverySteps = {
    received: ['preparing', 'cancelled'],
    preparing: ['out_for_delivery', 'cancelled'],
    out_for_delivery: ['delivered']
};
const pickupSteps = {
    received: ['preparing', 'cancelled'],
    preparing: ['delivered', 'cancelled']
};

// Bootstrap badge for each booking status
const bookingLabels = {
    pending: '<span class="badge bg-warning text-dark">Pending</span>',
    confirmed: '<span class="badge bg-success">Confirmed</span>',
    cancelled: '<span class="badge bg-secondary">Cancelled</span>'
};

// Holds the setInterval timer for the orders list
let ordersTimer = null;

// ---------- Tabs ----------

// Show one tab (stats / orders / bookings / menu / users) and hide the others
function showTab(name) {
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.style.display = 'none';
    });
    document.getElementById(name + 'Tab').style.display = 'block';

    // Highlight the button of the open tab (Bootstrap "active" class)
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(name + 'Btn').classList.add('active');
}

// Show a short message at the top (green = ok, red = error)
function showMessage(text, isError) {
    adminMsg.textContent = text;
    adminMsg.className = isError ? 'error' : 'success';
}

// Not logged in -> login page, logged in but not admin -> message
// Returns true when the page should stop
function checkAccess(response) {
    if (response.status === 401) {
        window.location.href = 'login.html';
        return true;
    }
    if (response.status === 403) {
        document.getElementById('adminContent').innerHTML =
            '<p class="error">Admins only. <a href="index.html">Back to the menu</a></p>';
        clearInterval(ordersTimer);
        return true;
    }
    return false;
}

// ---------- Orders ----------

// Get every order and show it with buttons for the allowed next steps
async function loadOrders() {
    try {
        const response = await fetch(`${API}/orders`, {
            method: 'GET',
            credentials: 'include'
        });

        if (checkAccess(response)) {
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load orders');
        }

        if (data.data.length === 0) {
            ordersResult.innerHTML = '<p class="placeholder">No orders yet.</p>';
            return;
        }

        const table = document.createElement('table');
        table.className = 'table';
        table.innerHTML = '<thead><tr><th>Order</th><th>Customer</th><th>Type</th><th>Address</th><th>Payment</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody></tbody>';

        data.data.forEach(order => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>#${esc(order.ID)}<br><small>${esc(new Date(order.CREATED_AT).toLocaleString())}</small></td>
                <td>${esc(order.CUSTOMER)}<br><small>${esc(order.PHONE)}</small></td>
                <td>${esc(order.ORDER_TYPE)}</td>
                <td>${esc(order.DELIVERY_ADDRESS)}</td>
                <td>${order.PAYMENT_METHOD === 'card' ? 'Card' : 'Cash'} (${esc(order.PAYMENT_STATUS)})</td>
                <td>${Number(order.TOTAL).toFixed(2)} EGP</td>
                <td>${esc(statusLabels[order.STATUS])}</td>
                <td class="actions"></td>
            `;

            // One button for each step the order is allowed to move to
            const steps = order.ORDER_TYPE === 'delivery' ? deliverySteps : pickupSteps;
            const nextSteps = steps[order.STATUS] || []; // delivered/cancelled -> no buttons
            const actions = row.querySelector('.actions');

            nextSteps.forEach(next => {
                const btn = document.createElement('button');

                if (next === 'cancelled') {
                    btn.className = 'btn btn-sm btn-outline-danger';
                    btn.textContent = 'Cancel';
                } else {
                    btn.className = 'btn btn-sm btn-success';
                    // For pickup orders the last step means "collected"
                    btn.textContent = order.ORDER_TYPE === 'pickup' && next === 'delivered'
                        ? 'Mark Collected'
                        : 'Mark ' + statusLabels[next];
                }

                btn.addEventListener('click', () => updateOrderStatus(order.ID, next));
                actions.appendChild(btn);
            });

            table.querySelector('tbody').appendChild(row);
        });

        ordersResult.innerHTML = '';
        ordersResult.appendChild(table);

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        ordersResult.innerHTML = `<p class="error">${esc(msg)}</p>`;
    }
}

// Move an order to its next status (PATCH /orders/:id/status)
async function updateOrderStatus(id, status) {
    try {
        const response = await fetch(`${API}/orders/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ status })
        });

        const data = await response.json().catch(() => ({}));
        showMessage(data.message || 'Done', !response.ok);
        loadOrders();
    } catch (error) {
        showMessage('Cannot connect to server', true);
    }
}

// ---------- Bookings ----------

// Get every booking with Confirm / Cancel buttons
async function loadBookings() {
    try {
        const response = await fetch(`${API}/reservations`, {
            method: 'GET',
            credentials: 'include'
        });

        if (checkAccess(response)) {
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load bookings');
        }

        if (data.data.length === 0) {
            bookingsResult.innerHTML = '<p class="placeholder">No bookings yet.</p>';
            return;
        }

        const table = document.createElement('table');
        table.className = 'table';
        table.innerHTML = '<thead><tr><th>Date</th><th>Time</th><th>Guests</th><th>Customer</th><th>Notes</th><th>Status</th><th>Actions</th></tr></thead><tbody></tbody>';

        data.data.forEach(booking => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${esc(booking.RESERVATION_DATE)}</td>
                <td>${esc(booking.RESERVATION_TIME)}</td>
                <td>${esc(booking.GUESTS)}</td>
                <td>${esc(booking.CUSTOMER)}<br><small>${esc(booking.PHONE)}</small></td>
                <td>${esc(booking.NOTES)}</td>
                <td>${bookingLabels[booking.STATUS]}</td>
                <td class="actions"></td>
            `;

            const actions = row.querySelector('.actions');

            // Only pending bookings can be confirmed
            if (booking.STATUS === 'pending') {
                const confirmBtn = document.createElement('button');
                confirmBtn.className = 'btn btn-sm btn-success';
                confirmBtn.textContent = 'Confirm';
                confirmBtn.addEventListener('click', () => updateBookingStatus(booking.ID, 'confirmed'));
                actions.appendChild(confirmBtn);
            }

            // Pending and confirmed bookings can be cancelled
            if (booking.STATUS !== 'cancelled') {
                const cancelBtn = document.createElement('button');
                cancelBtn.className = 'btn btn-sm btn-outline-danger';
                cancelBtn.textContent = 'Cancel';
                cancelBtn.addEventListener('click', () => updateBookingStatus(booking.ID, 'cancelled'));
                actions.appendChild(cancelBtn);
            }

            table.querySelector('tbody').appendChild(row);
        });

        bookingsResult.innerHTML = '';
        bookingsResult.appendChild(table);

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        bookingsResult.innerHTML = `<p class="error">${esc(msg)}</p>`;
    }
}

// Confirm or cancel a booking (PATCH /reservations/:id/status)
async function updateBookingStatus(id, status) {
    try {
        const response = await fetch(`${API}/reservations/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ status })
        });

        const data = await response.json().catch(() => ({}));
        showMessage(data.message || 'Done', !response.ok);
        loadBookings();
    } catch (error) {
        showMessage('Cannot connect to server', true);
    }
}

// ---------- Menu ----------

// Get every dish with Sold out / Available and Delete buttons
async function loadMenu() {
    try {
        const response = await fetch(`${API}/menu`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load menu');
        }

        const table = document.createElement('table');
        table.className = 'table';
        table.innerHTML = '<thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Available</th><th>Actions</th></tr></thead><tbody></tbody>';

        data.data.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${esc(item.NAME)}</td>
                <td>${esc(item.CATEGORY)}</td>
                <td>${Number(item.PRICE).toFixed(2)} EGP</td>
                <td>${item.IS_AVAILABLE ? '<span class="badge bg-success">Yes</span>' : '<span class="badge bg-secondary">Sold out</span>'}</td>
                <td class="actions"></td>
            `;

            const actions = row.querySelector('.actions');

            // Switch between available and sold out
            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'btn btn-sm btn-outline-dark';
            toggleBtn.textContent = item.IS_AVAILABLE ? 'Mark sold out' : 'Mark available';
            toggleBtn.addEventListener('click', () => setAvailability(item.ID, !item.IS_AVAILABLE));
            actions.appendChild(toggleBtn);

            // Delete the dish
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'btn btn-sm btn-outline-danger';
            deleteBtn.textContent = 'Delete';
            deleteBtn.addEventListener('click', () => deleteDish(item.ID, item.NAME));
            actions.appendChild(deleteBtn);

            table.querySelector('tbody').appendChild(row);
        });

        menuResult.innerHTML = '';
        menuResult.appendChild(table);

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        menuResult.innerHTML = `<p class="error">${esc(msg)}</p>`;
    }
}

// Mark a dish available or sold out (PATCH /menu/:id/availability)
async function setAvailability(id, isAvailable) {
    try {
        const response = await fetch(`${API}/menu/${id}/availability`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ isAvailable })
        });

        const data = await response.json().catch(() => ({}));
        showMessage(data.message || 'Done', !response.ok);
        loadMenu();
    } catch (error) {
        showMessage('Cannot connect to server', true);
    }
}

// Delete a dish after asking "are you sure?" (DELETE /menu/:id)
async function deleteDish(id, name) {
    if (!confirm('Delete ' + name + '?')) {
        return;
    }

    try {
        const response = await fetch(`${API}/menu/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });

        // 409 = the dish is in old orders, so the backend says to mark it sold out instead
        const data = await response.json().catch(() => ({}));
        showMessage(data.message || 'Done', !response.ok);
        loadMenu();
    } catch (error) {
        showMessage('Cannot connect to server', true);
    }
}

// Fill the category drop-down in the "Add a dish" form
async function loadCategories() {
    try {
        const response = await fetch(`${API}/menu/categories`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            return;
        }

        const select = document.getElementById('dishCategory');
        data.data.forEach(category => {
            const option = document.createElement('option');
            option.value = category.ID;
            option.textContent = category.NAME;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Add a new dish (POST /menu)
addDishForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const categoryId = Number(document.getElementById('dishCategory').value);
    const name = document.getElementById('dishName').value.trim();
    const description = document.getElementById('dishDescription').value.trim();
    const price = Number(document.getElementById('dishPrice').value);
    const image = document.getElementById('dishImage').value.trim();

    // Same checks as the backend
    if (name === '' || !price || price <= 0) {
        addDishErr.innerText = 'Name and a price above 0 are required';
        return;
    }
    addDishErr.innerText = '';

    try {
        const response = await fetch(`${API}/menu`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ categoryId, name, description, price, image })
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
            showMessage(data.message, false);
            addDishForm.reset();
            loadMenu();
        } else {
            addDishErr.innerText = data.message || 'Could not add dish';
        }
    } catch (error) {
        addDishErr.innerText = 'Cannot connect to server. Is the backend running?';
    }
});

// ---------- Users ----------

// Get every user with an Activate / Deactivate button for customers
async function loadUsers() {
    const usersResult = document.getElementById('usersResult');

    try {
        const response = await fetch(`${API}/users`, {
            method: 'GET',
            credentials: 'include'
        });

        if (checkAccess(response)) {
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load users');
        }

        const table = document.createElement('table');
        table.className = 'table';
        table.innerHTML = '<thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody></tbody>';

        data.data.forEach(user => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${esc(user.NAME)}</td>
                <td>${esc(user.EMAIL)}</td>
                <td>${esc(user.PHONE)}</td>
                <td>${esc(user.ROLE)}</td>
                <td>${user.IS_ACTIVE ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-secondary">Deactivated</span>'}</td>
                <td class="actions"></td>
            `;

            // Only customers get a button (the admin can't be deactivated)
            if (user.ROLE === 'customer') {
                const btn = document.createElement('button');
                btn.className = user.IS_ACTIVE ? 'btn btn-sm btn-outline-danger' : 'btn btn-sm btn-success';
                btn.textContent = user.IS_ACTIVE ? 'Deactivate' : 'Activate';
                btn.addEventListener('click', () => setUserActive(user.ID, !user.IS_ACTIVE));
                row.querySelector('.actions').appendChild(btn);
            }

            table.querySelector('tbody').appendChild(row);
        });

        usersResult.innerHTML = '';
        usersResult.appendChild(table);

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        usersResult.innerHTML = `<p class="error">${esc(msg)}</p>`;
    }
}

// Activate or deactivate a customer (PATCH /users/:id/status)
async function setUserActive(id, isActive) {
    try {
        const response = await fetch(`${API}/users/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ isActive })
        });

        const data = await response.json().catch(() => ({}));
        showMessage(data.message || 'Done', !response.ok);
        loadUsers();
    } catch (error) {
        showMessage('Cannot connect to server', true);
    }
}

// ---------- Stats ----------

// Get the dashboard numbers and show them as boxes and two small tables
async function loadStats() {
    const statsBoxes = document.getElementById('statsBoxes');

    try {
        const response = await fetch(`${API}/stats`, {
            method: 'GET',
            credentials: 'include'
        });

        if (checkAccess(response)) {
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load stats');
        }

        const stats = data.data;

        // The 4 number boxes
        statsBoxes.innerHTML = `
            <div class="stat-box"><span>${esc(stats.totalOrders)}</span>Orders</div>
            <div class="stat-box"><span>${esc(stats.revenue)} EGP</span>Revenue</div>
            <div class="stat-box"><span>${esc(stats.upcomingBookings)}</span>Upcoming bookings</div>
            <div class="stat-box"><span>${esc(stats.customers)}</span>Customers</div>
        `;

        // Orders by status
        let statusRows = '';
        stats.ordersByStatus.forEach(row => {
            statusRows += `<tr><td>${esc(statusLabels[row.STATUS])}</td><td>${esc(row.COUNT)}</td></tr>`;
        });
        document.getElementById('statusResult').innerHTML =
            `<table class="table"><thead><tr><th>Status</th><th>Orders</th></tr></thead><tbody>${statusRows}</tbody></table>`;

        // Top 5 dishes
        let dishRows = '';
        stats.topDishes.forEach(dish => {
            dishRows += `<tr><td>${esc(dish.NAME)}</td><td>${esc(dish.SOLD)}</td></tr>`;
        });
        document.getElementById('topDishesResult').innerHTML =
            `<table class="table"><thead><tr><th>Dish</th><th>Sold</th></tr></thead><tbody>${dishRows}</tbody></table>`;

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        statsBoxes.innerHTML = `<p class="error">${esc(msg)}</p>`;
    }
}

// ---------- Start ----------

loadStats();
loadOrders();
loadBookings();
loadMenu();
loadCategories();
loadUsers();

// Check for new orders every 15 seconds (same polling idea as the tracking page)
ordersTimer = setInterval(loadOrders, 15000);