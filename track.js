// Readable names for the status values stored in the database
const statusLabels = {
    received: 'Received',
    preparing: 'Preparing',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled'
};

// Read the order ID from the address bar, e.g. track.html?id=5 -> 5
const params = new URLSearchParams(window.location.search);
const orderId = Number(params.get('id'));

// Holds the setInterval timer so we can stop it later
let timer = null;

// Ask the backend for the order (GET /orders/:id only returns the customer's OWN orders)
async function loadOrder() {
    const steps = document.getElementById('steps');

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
        steps.innerHTML = '<p class="error">No order selected. <a href="orders.html">Go to My Orders</a></p>';
        clearInterval(timer);
        return;
    }

    try {
        const response = await fetch(`${API}/orders/${orderId}`, {
            method: 'GET',
            credentials: 'include'
        });

        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Could not load order');
        }

        showOrder(data.data);

        // The order is finished -> stop asking the backend
        const status = data.data.order.STATUS;
        if (status === 'delivered' || status === 'cancelled') {
            clearInterval(timer);
        }

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        steps.innerHTML = `<p class="error">${esc(msg)}</p>`;
        clearInterval(timer);
    }
}

// Draw the steps, the details, the items and the history
function showOrder(info) {
    const order = info.order;

    document.getElementById('orderTitle').textContent = 'Order #' + order.ID;
    document.getElementById('lastUpdated').textContent =
        'Last checked: ' + new Date().toLocaleTimeString() + ' (updates every 10 seconds)';

    // Pickup orders have no "Out for delivery" step
    const stepNames = order.ORDER_TYPE === 'delivery'
        ? ['received', 'preparing', 'out_for_delivery', 'delivered']
        : ['received', 'preparing', 'delivered'];

    const steps = document.getElementById('steps');
    steps.innerHTML = '';

    if (order.STATUS === 'cancelled') {
        steps.innerHTML = '<p class="error">This order was cancelled.</p>';
    } else {
        // Position of the current status in the list (0, 1, 2 ...)
        const currentIndex = stepNames.indexOf(order.STATUS);

        stepNames.forEach((name, index) => {
            const step = document.createElement('div');
            step.className = 'step';

            if (index < currentIndex || order.STATUS === 'delivered') {
                step.className = 'step done';      // finished steps
            } else if (index === currentIndex) {
                step.className = 'step current';  // the step happening now
            }

            // For pickup, the last step means the customer collected the order
            step.textContent = order.ORDER_TYPE === 'pickup' && name === 'delivered'
                ? 'Collected'
                : statusLabels[name];

            steps.appendChild(step);
        });
    }

    // Details
    const payment = order.PAYMENT_METHOD === 'card' ? 'Card' : 'Cash';
    let infoText = 'Type: ' + order.ORDER_TYPE +
        ' | Payment: ' + payment + ' (' + order.PAYMENT_STATUS + ')' +
        ' | Total: ' + Number(order.TOTAL).toFixed(2) + ' EGP';
    if (order.DELIVERY_ADDRESS) {
        infoText += ' | Address: ' + order.DELIVERY_ADDRESS;
    }
    document.getElementById('orderInfo').textContent = infoText;

    // Items (textContent keeps it safe from XSS)
    const itemsList = document.getElementById('itemsList');
    itemsList.innerHTML = '';
    info.items.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item.QUANTITY + ' x ' + item.NAME + ' - ' +
            (Number(item.PRICE) * item.QUANTITY).toFixed(2) + ' EGP';
        itemsList.appendChild(li);
    });

    // History: every status change with its time
    const historyList = document.getElementById('historyList');
    historyList.innerHTML = '';
    info.history.forEach(change => {
        const li = document.createElement('li');
        li.textContent = statusLabels[change.STATUS] + ' - ' + new Date(change.CHANGED_AT).toLocaleString();
        historyList.appendChild(li);
    });
}

// Load once now, then ask again every 10 seconds (polling)
loadOrder();
timer = setInterval(loadOrder, 10000);