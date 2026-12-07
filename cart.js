const cartResult = document.getElementById('cartResult');
const cartMsg = document.getElementById('cartMsg');
const cartTotal = document.getElementById('cartTotal');
const checkoutForm = document.getElementById('checkoutForm');
const addressGroup = document.getElementById('addressGroup');
const checkoutErr = document.getElementById('checkoutErr');

// Get the cart from the backend and show it as a table
async function loadCart() {
    try {
        const response = await fetch(`${API}/cart`, {
            method: 'GET',
            credentials: 'include'
        });

        // Not logged in -> go to login
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load cart');
        }

        // Empty cart -> message and no checkout form
        if (data.data.length === 0) {
            cartResult.innerHTML = '<p class="placeholder">Your cart is empty. <a href="index.html#menu">Browse the menu</a></p>';
            cartTotal.textContent = '';
            checkoutForm.style.display = 'none';
            return;
        }

        // Bootstrap "table" class gives the table its style
        const table = document.createElement('table');
        table.className = 'table';
        table.innerHTML = '<thead><tr><th>Dish</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th></th></tr></thead><tbody></tbody>';

        data.data.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <img src="images/${esc(item.IMAGE)}" alt="${esc(item.NAME)}" class="cart-img">
                    ${esc(item.NAME)}
                    ${item.IS_AVAILABLE ? '' : '<span class="badge bg-secondary">Sold out</span>'}
                </td>
                <td>${Number(item.PRICE).toFixed(2)} EGP</td>
                <td><input type="number" min="1" max="20" value="${item.QUANTITY}" class="form-control qty-input"></td>
                <td>${(Number(item.PRICE) * item.QUANTITY).toFixed(2)} EGP</td>
                <td><button class="btn btn-sm btn-outline-danger">Remove</button></td>
            `;

            // Quantity changed -> save it on the backend
            row.querySelector('.qty-input').addEventListener('change', (e) => {
                updateQuantity(item.ID, Number(e.target.value));
            });

            // Remove button -> delete the row on the backend
            row.querySelector('button').addEventListener('click', () => {
                removeItem(item.ID);
            });

            table.querySelector('tbody').appendChild(row); // rows go inside <tbody> so Bootstrap styles them
        });

        cartResult.innerHTML = '';
        cartResult.appendChild(table);
        cartTotal.textContent = 'Total: ' + data.total + ' EGP'; // total calculated by the backend
        checkoutForm.style.display = 'block';

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        cartResult.innerHTML = `<p class="error">${esc(msg)}</p>`;
    }
}

// Change the quantity of one cart row
async function updateQuantity(id, quantity) {
    try {
        const response = await fetch(`${API}/cart/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ quantity })
        });

        const data = await response.json().catch(() => ({}));
        cartMsg.textContent = response.ok ? '' : (data.message || 'Could not update');
        loadCart(); // reload to show the new subtotal and total
    } catch (error) {
        cartMsg.textContent = 'Cannot connect to server';
    }
}

// Remove one dish from the cart
async function removeItem(id) {
    try {
        await fetch(`${API}/cart/${id}`, {
            method: 'DELETE',
            credentials: 'include'
        });
        loadCart();
    } catch (error) {
        cartMsg.textContent = 'Cannot connect to server';
    }
}

// Show the address box only when Delivery is selected
function showAddress() {
    const orderType = document.querySelector('input[name="orderType"]:checked').value;
    addressGroup.style.display = orderType === 'delivery' ? 'block' : 'none';
}

document.querySelectorAll('input[name="orderType"]').forEach(radio => {
    radio.addEventListener('change', showAddress);
});

// Fill the checkout with saved choices:
// the preferredOrderType cookie (pickup/delivery) and the address from the user's account
async function loadCheckoutDefaults() {
    try {
        const prefRes = await fetch(`${API}/orders/preference`, { method: 'GET', credentials: 'include' });
        if (prefRes.ok) {
            const pref = await prefRes.json();
            if (pref.data) {
                document.querySelector(`input[name="orderType"][value="${pref.data}"]`).checked = true;
            }
        }

        const meRes = await fetch(`${API}/auth/me`, { method: 'GET', credentials: 'include' });
        if (meRes.ok) {
            const me = await meRes.json();
            if (me.user.ADDRESS) {
                document.getElementById('address').value = me.user.ADDRESS;
            }
        }

        showAddress();
    } catch (error) {
        console.error('Error loading checkout defaults:', error);
    }
}

// Place the order
checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const orderType = document.querySelector('input[name="orderType"]:checked').value;
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    const address = document.getElementById('address').value.trim();

    // Same rule as the backend: delivery needs an address
    if (orderType === 'delivery' && address === '') {
        checkoutErr.innerText = 'Please enter your delivery address';
        return;
    }
    checkoutErr.innerText = '';

    try {
        const response = await fetch(`${API}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ orderType, paymentMethod, address })
        });

        const data = await response.json().catch(() => ({}));

               if (response.ok) {
            // Go straight to the tracking page of the new order
            window.location.href = 'track.html?id=' + data.data.orderId;
        } else {
            checkoutErr.innerText = data.message || 'Could not place order';
        }
    } catch (error) {
        checkoutErr.innerText = 'Cannot connect to server. Is the backend running?';
    }
});

loadCart();
loadCheckoutDefaults();