const bookingForm = document.getElementById('bookingForm');
const bookingErr = document.getElementById('bookingErr');
const bookingMsg = document.getElementById('bookingMsg');
const bookingsResult = document.getElementById('bookingsResult');

// Readable text and a Bootstrap badge colour for each status
const bookingLabels = {
    pending: '<span class="badge bg-warning text-dark">Waiting for confirmation</span>',
    confirmed: '<span class="badge bg-success">Confirmed</span>',
    cancelled: '<span class="badge bg-secondary">Cancelled</span>'
};

// The date picker can't go before today (YYYY-MM-DD)
document.getElementById('bookingDate').min = new Date().toISOString().split('T')[0];

// Get the customer's bookings and show them as a table
async function loadBookings() {
    try {
        const response = await fetch(`${API}/reservations/my`, {
            method: 'GET',
            credentials: 'include'
        });

        // Not logged in -> ask them to log in (the form still shows)
        if (response.status === 401) {
            bookingsResult.innerHTML = '<p class="placeholder">Please <a href="login.html">log in</a> to book a table and see your bookings.</p>';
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
        table.innerHTML = '<thead><tr><th>Date</th><th>Time</th><th>Guests</th><th>Notes</th><th>Status</th><th></th></tr></thead><tbody></tbody>';

        data.data.forEach(booking => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${esc(booking.RESERVATION_DATE)}</td>
                <td>${esc(booking.RESERVATION_TIME)}</td>
                <td>${esc(booking.GUESTS)}</td>
                <td>${esc(booking.NOTES)}</td>
                <td>${bookingLabels[booking.STATUS]}</td>
                <td>${booking.STATUS === 'cancelled' ? '' : '<button class="btn btn-sm btn-outline-danger">Cancel</button>'}</td>
            `;

            // Cancel button (not shown for cancelled bookings)
            const cancelBtn = row.querySelector('button');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => cancelBooking(booking.ID));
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

// Cancel one of my bookings
async function cancelBooking(id) {
    try {
        await fetch(`${API}/reservations/${id}/cancel`, {
            method: 'PATCH',
            credentials: 'include'
        });
        loadBookings();
    } catch (error) {
        bookingErr.innerText = 'Cannot connect to server';
    }
}

// Send a new booking
bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const date = document.getElementById('bookingDate').value;
    const time = document.getElementById('bookingTime').value;
    const guests = Number(document.getElementById('bookingGuests').value);
    const notes = document.getElementById('bookingNotes').value.trim();

    bookingMsg.innerText = '';

    // Same checks as the backend
    if (!date) {
        bookingErr.innerText = 'Please choose a date';
        return;
    }

    if (guests < 1 || guests > 10) {
        bookingErr.innerText = 'Guests must be between 1 and 10';
        return;
    }
    bookingErr.innerText = '';

    try {
        const response = await fetch(`${API}/reservations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ date, time, guests, notes })
        });

        // Not logged in -> go to login
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
            bookingMsg.innerText = data.message;
            bookingForm.reset();
            loadBookings();
        } else {
            bookingErr.innerText = data.message || 'Could not book';
        }
    } catch (error) {
        bookingErr.innerText = 'Cannot connect to server. Is the backend running?';
    }
});

loadBookings();