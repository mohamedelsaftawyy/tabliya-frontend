const countdownInfo = document.getElementById('countdownInfo');
const countdownBoxes = document.getElementById('countdownBoxes');

// Holds the setInterval timer for the countdown
let countdownTimer = null;

// Ask the server how much time is left and show it (the page never reads the device clock)
async function loadCountdown() {
    try {
        const response = await fetch(`${API}/countdown`, {
            method: 'GET'
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to load countdown');
        }

        const countdown = data.data;

        // The movie is out, so stop asking the server
        if (countdown.released) {
            countdownInfo.textContent = 'Now showing in Egyptian cinemas!';
            countdownBoxes.innerHTML = '';
            clearInterval(countdownTimer);
            return;
        }

        countdownInfo.textContent = 'Opens in Egypt on ' + countdown.releaseText;

        countdownBoxes.innerHTML = `
            <div class="stat-box"><span>${esc(countdown.days)}</span>Days</div>
            <div class="stat-box"><span>${esc(countdown.hours)}</span>Hours</div>
            <div class="stat-box"><span>${esc(countdown.minutes)}</span>Minutes</div>
            <div class="stat-box"><span>${esc(countdown.seconds)}</span>Seconds</div>
        `;

    } catch (error) {
        const msg = error instanceof TypeError
            ? 'Cannot connect to server. Is the backend running?'
            : error.message;
        countdownInfo.innerHTML = `<span class="error">${esc(msg)}</span>`;
        clearInterval(countdownTimer);
    }
}

loadCountdown();

// Ask the server again every second
countdownTimer = setInterval(loadCountdown, 1000);