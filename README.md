# Tabliya Frontend

Tabliya is a website for an Egyptian restaurant that sells street food and oriental food.
This repo is the frontend. It is made with HTML, CSS and JavaScript.
It talks to the backend (the tabliya-backend repo) using fetch, and sends the login cookie with every request.

## Pages
- index.html: home page and menu (categories, search, last viewed dish, add to cart) and the Avengers: Doomsday countdown
- signup.html: make a new account
- login.html: log in
- home.html: my account page (the admin also sees the Admin Dashboard button)
- cart.html: the cart and checkout (pickup or delivery, cash or online payment demo)
- orders.html: my orders
- track.html: track the order, it checks the status every 10 seconds
- booking.html: book a table and see or cancel my bookings
- admin.html: admin dashboard for stats, orders (with a Refresh button), bookings, the menu and users

## What I used
- Bootstrap: for the tables, badges, buttons and inputs
- style.css: my own styles with the Tabliya colours and animations
- Live Server (VS Code extension): to open the pages on my laptop

## How to run it
1. Start the backend first (see the tabliya-backend README)
2. Open this folder in VS Code
3. Right click index.html and choose Open with Live Server
4. Use http://127.0.0.1:5500 and not localhost, so the login cookie works

## Security
- Data from the backend is shown with textContent or esc() so no code can run from it (stops XSS)
- The login token is in an HttpOnly cookie so JavaScript can't read it
- The forms are checked before sending, and the backend checks them again

## Bonus
- Countdown (countdown.js): shows the time left until Avengers: Doomsday opens in Egypt. The page asks the backend every second and only shows the numbers, so the device time doesn't change it.

## Pictures
The logo, the banner and the food pictures were made with Google Gemini for this project.

## AI use
I used Google Gemini to make the pictures.


## Made by
Mohamed Sherif ElSaftawy
KH5041CMD Internet and Web Technologies