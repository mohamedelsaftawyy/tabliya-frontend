// Every dish from the backend, kept here so we can filter without asking the server again
let allItems = [];

// Get all dishes from the backend
async function getMenu() {
    const result = document.getElementById('result');
    result.innerHTML = '<p class="placeholder">Loading menu...</p>';

    try {
        const response = await fetch(`${API}/menu`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch menu');
        }

        allItems = data.data;
        showItems(allItems);

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        result.innerHTML = `<p class="error">${esc(msg)}</p>`;
        console.error('Error fetching menu:', error);
    }
}

// Draw a card for each dish in the list it is given
function showItems(items) {
    const result = document.getElementById('result');

    if (items.length === 0) {
        result.innerHTML = '<p class="placeholder">No dishes found.</p>';
        return;
    }

    result.innerHTML = '';

    items.forEach(item => {
        const card = document.createElement('div');
        // Sold-out dishes get an extra class so they look faded
        card.className = item.IS_AVAILABLE ? 'menu-card' : 'menu-card sold-out';
        // esc() stops any HTML inside the data from running (XSS protection)
        card.innerHTML = `
            <img src="images/${esc(item.IMAGE)}" alt="${esc(item.NAME)}">
            <span class="badge bg-success">${esc(item.CATEGORY)}</span>
            ${item.IS_AVAILABLE ? '' : '<span class="badge bg-secondary">Sold out</span>'}
            <h3>${esc(item.NAME)}</h3>
            <p>${esc(item.DESCRIPTION)}</p>
            <p class="price">${Number(item.PRICE).toFixed(2)} EGP</p>
            ${item.IS_AVAILABLE ? '<button class="add-btn">Add to cart</button>' : ''}
        `;
        // Clicking a card opens that dish on the backend, which saves it in the lastViewedItem cookie
        card.addEventListener('click', () => viewItem(item.ID));

        // "Add to cart" button (sold-out cards don't have one)
        const addBtn = card.querySelector('.add-btn');
        if (addBtn) {
            addBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // stop the click from also reaching the card (last viewed)
                addToCart(item.ID, addBtn);
            });
        }

        result.appendChild(card);
    });
}

// Get the categories and make one button for each
async function getCategories() {
    const buttons = document.getElementById('categoryButtons');

    try {
        const response = await fetch(`${API}/menu/categories`, {
            method: 'GET',
            credentials: 'include'
        });

        const data = await response.json();

        if (!response.ok) {
            return;
        }

        data.data.forEach(category => {
            const btn = document.createElement('button');
            btn.className = 'btn btn-outline-dark';
            btn.textContent = category.NAME; // textContent = always plain text
            // Show only the dishes in this category
            btn.addEventListener('click', () => {
                showItems(allItems.filter(item => item.CATEGORY === category.NAME));
            });
            buttons.appendChild(btn);
        });

    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

// Open one dish (the backend sets the lastViewedItem cookie), then update the text
async function viewItem(id) {
    try {
        const response = await fetch(`${API}/menu/${id}`, {
            method: 'GET',
            credentials: 'include' // needed so the browser saves the cookie
        });

        const data = await response.json();

        if (response.ok) {
            document.getElementById('lastViewed').textContent = 'Last viewed: ' + data.data.NAME;
        }
    } catch (error) {
        console.error('Error fetching dish:', error);
    }
}

// Read the last viewed dish from the cookie (sent automatically with credentials)
async function getLastViewed() {
    try {
        const response = await fetch(`${API}/menu/last-viewed`, {
            method: 'GET',
            credentials: 'include'
        });

        // 400 = no cookie yet, so show nothing
        if (!response.ok) {
            return;
        }

        const data = await response.json();
        document.getElementById('lastViewed').textContent = 'Last viewed: ' + data.data.NAME;
    } catch (error) {
        console.error('Error fetching last viewed dish:', error);
    }
}

// Add one dish to the cart (the backend saves it in CART_ITEMS)
async function addToCart(id, btn) {
    try {
        const response = await fetch(`${API}/cart`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ menuItemId: id, quantity: 1 })
        });

        // Not logged in -> go to login first
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
            btn.textContent = 'Added ✓';
        } else {
            btn.textContent = data.message || 'Could not add';
        }

        // Put the button text back after 1.5 seconds
        setTimeout(() => {
            btn.textContent = 'Add to cart';
        }, 1500);

    } catch (error) {
        btn.textContent = 'Cannot connect to server';
    }
}

// Search: runs every time the user types, matches the dish name
document.getElementById('searchInput').addEventListener('input', (e) => {
    const text = e.target.value.trim().toLowerCase();
    showItems(allItems.filter(item => item.NAME.toLowerCase().includes(text)));
});

// Load everything when the page opens
getMenu();
getCategories();
getLastViewed();