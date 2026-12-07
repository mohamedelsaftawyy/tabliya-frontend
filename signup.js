document.getElementById("signupForm").addEventListener("submit", async (e) => {
  e.preventDefault(); // stop the form from reloading the page

  // Read what the user typed (.trim() removes spaces at the start and end)
  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value; // never trim passwords
  const phone = document.getElementById("signupPhone").value.trim();
  const address = document.getElementById("signupAddress").value.trim();

  const nameErr = document.getElementById("nameErr");
  const emailErr = document.getElementById("signupEmailErr");
  const passErr = document.getElementById("signupPassErr");
  let valid = true;

  if (name.length < 2) {
    nameErr.innerText = "Name too short";
    valid = false;
  } else nameErr.innerText = "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    emailErr.innerText = "Invalid email";
    valid = false;
  } else emailErr.innerText = "";

  // Same rule as the backend: 8+ chars, upper, lower, number, special
  const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (!strong.test(password)) {
    passErr.innerText = "8+ chars with upper, lower, number and special character";
    valid = false;
  } else passErr.innerText = "";

  if (!valid) return; // stop here if any check failed

  try {
    const res = await fetch(`${API}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include", // allow the backend to set the login cookie
      // keys match what registerUser reads from req.body
      body: JSON.stringify({ name, email, password, phone, address })
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      // backend already set the login cookie
      window.location.href = "home.html";
    } else {
      passErr.innerText = data.message || "Signup failed";
    }
  } catch (err) {
    console.error(err);
    passErr.innerText = "Could not connect to server. Is the backend running?";
  }
});