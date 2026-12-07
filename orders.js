// Readable names for the status values stored in the database
const statusLabels = {
    received: 'Received',
    preparing: 'Preparing',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
};

// Get the logged-in customer's orders and show them as a table
async function loadOrders() {
    const ordersResult = document.getElementById('ordersResult');

    try {
        const response = await fetch(`${API}/orders/my`, {
            method: 'GET',
            credentials: 'include'
        });

        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load orders');
        }

        if (data.data.length === 0) {
            ordersResult.innerHTML = '<p class="placeholder">No orders yet. <a href="index.html#menu">Order something</a></p>';
            return;
        }

        const table = document.createElement('table');
        table.className = 'table';
        table.innerHTML = '<thead><tr><th>Order</th><th>Date</th><th>Type</th><th>Status</th><th>Payment</th><th>Total</th><th></th></tr></thead><tbody></tbody>';

        data.data.forEach(order => {
            // For pickup orders, "delivered" means the customer collected it
            const status = order.ORDER_TYPE === 'pickup' && order.STATUS === 'delivered'
                ? 'Collected'
                : statusLabels[order.STATUS];

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>#${esc(order.ID)}</td>
                <td>${esc(new Date(order.CREATED_AT).toLocaleString())}</td>
                <td>${esc(order.ORDER_TYPE)}</td>
                <td>${esc(status)}</td>
                <td>${order.PAYMENT_METHOD === 'card' ? 'Card' : 'Cash'} (${esc(order.PAYMENT_STATUS)})</td>
                <td>${Number(order.TOTAL).toFixed(2)} EGP</td>
                <td><a href="track.html?id=${esc(order.ID)}" class="btn btn-sm btn-outline-dark">Track</a></td>
            `;
            table.querySelector('tbody').appendChild(row); // rows go inside <tbody> so Bootstrap styles them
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

loadOrders();