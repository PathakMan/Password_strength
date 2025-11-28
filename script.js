// Wait until the DOM is ready before wiring anything up
document.addEventListener("DOMContentLoaded", () => {
  // Core elements for password UI + feedback
  const passwordInput = document.getElementById("password");
  const togglePasswordBtn = document.getElementById("toggle-password");
  const copyPasswordBtn = document.getElementById("copy-password");
  const strengthFill = document.getElementById("strength-fill");
  const passwordFeedback = document.getElementById("password-feedback");
  const compositionFeedback = document.getElementById("composition-feedback");
  const generatePasswordBtn = document.getElementById("generate-password");
  const generatedPasswordDiv = document.getElementById("generated-password");

  // Info modal bits
  const infoButton = document.getElementById("info-button");
  const infoModal = document.getElementById("info-modal");
  const closeInfoBtn = document.getElementById("close-info");

  // Registration + validation pieces
  const registrationForm = document.getElementById("registration-form");
  const registrationMessage = document.getElementById("registration-message");
  const phoneInput = document.getElementById("phone_number");
  const phoneErrorDiv = document.getElementById("phone-error");

  // --- small helpers for per-field errors ---

  function setFieldError(field, message) {
    // Reuse the same small error div right after each field
    let errorEl = field.nextElementSibling;
    if (!errorEl || !errorEl.classList.contains("field-error")) {
      errorEl = document.createElement("div");
      errorEl.className = "field-error";
      errorEl.style.color = "#ff6961";
      errorEl.style.fontSize = "0.9rem";
      errorEl.style.marginTop = "0.2rem";
      field.insertAdjacentElement("afterend", errorEl);
    }
    errorEl.textContent = message;
  }

  function clearFieldError(field) {
    const errorEl = field.nextElementSibling;
    if (errorEl && errorEl.classList.contains("field-error")) {
      errorEl.textContent = "";
    }
  }

  // --- toggle password visibility ---

  togglePasswordBtn.addEventListener("click", () => {
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    togglePasswordBtn.textContent = isHidden ? "🔓" : "🔒";
  });

  // --- copy current password to clipboard ---

  copyPasswordBtn.addEventListener("click", () => {
    const pwd = passwordInput.value;
    if (!pwd) return;

    navigator.clipboard.writeText(pwd).then(() => {
      copyPasswordBtn.textContent = "✅";
      setTimeout(() => {
        copyPasswordBtn.textContent = "📋";
      }, 2000);
    });
  });

  // --- hit backend to evaluate strength ---

  async function checkPasswordStrength(pwd) {
    if (!pwd) {
      strengthFill.style.width = "0%";
      passwordFeedback.textContent = "Strength: ";
      compositionFeedback.textContent = "";
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:5001/api/check-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pwd }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const score = data.strength_score;
      const isLeaked = data.is_leaked;

      let strengthText = "Weak";
      let fillPercent = (score / 6) * 100;
      let strengthClass = "weak";
      let compositionMsg = "";

      if (isLeaked) {
        // If the password is known-leaked, that overrides any score
        compositionMsg = "This password has been exposed in a data breach!";
        strengthText = "Leaked!";
        fillPercent = 100;
        strengthClass = "weak";
      } else {
        switch (score) {
          case 1:
          case 2:
            strengthText = "Weak";
            strengthClass = "weak";
            break;
          case 3:
          case 4:
            strengthText = "Fair";
            strengthClass = "fair";
            break;
          case 5:
            strengthText = "Strong";
            strengthClass = "strong";
            break;
          case 6:
            strengthText = "Excellent";
            strengthClass = "excellent";
            break;
          default:
            strengthText = "Weak";
        }

        // Quick, human-readable hints for “what to fix next”
        if (pwd.length < 8) {
          compositionMsg = "Add more characters (8+ recommended).";
        } else if (!/[A-Z]/.test(pwd)) {
          compositionMsg = "Add uppercase letters.";
        } else if (!/[a-z]/.test(pwd)) {
          compositionMsg = "Add lowercase letters.";
        } else if (!/[0-9]/.test(pwd)) {
          compositionMsg = "Add numbers.";
        } else if (!/[^a-zA-Z0-9]/.test(pwd)) {
          compositionMsg = "Add special characters.";
        } else {
          compositionMsg = "Good password composition.";
        }
      }

      strengthFill.style.width = `${fillPercent}%`;
      strengthFill.className = `strength-fill ${strengthClass}`;
      passwordFeedback.textContent = `Strength: ${strengthText}`;
      compositionFeedback.textContent = compositionMsg;
    } catch (err) {
      console.error("Error checking password strength:", err);
      strengthFill.style.width = "0%";
      passwordFeedback.textContent = "Strength: Error";
      compositionFeedback.textContent =
        "Unable to contact strength checker. Is backend running?";
    }
  }

  passwordInput.addEventListener("input", (e) => {
    checkPasswordStrength(e.target.value);
  });

  // --- generate a reasonably strong random password ---

  function generateStrongPassword() {
    const length = 16;
    const charset =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+[]{}|;:,.<>?";
    let out = "";
    for (let i = 0, n = charset.length; i < length; ++i) {
      out += charset.charAt(Math.floor(Math.random() * n));
    }
    return out;
  }

  generatePasswordBtn.addEventListener("click", () => {
    const pwd = generateStrongPassword();
    generatedPasswordDiv.textContent = pwd;
    passwordInput.value = pwd;
    checkPasswordStrength(pwd);
  });

  // --- simple info modal for basic password tips ---

  infoButton.addEventListener("click", () => {
    infoModal.hidden = false;
  });

  closeInfoBtn.addEventListener("click", () => {
    infoModal.hidden = true;
  });

  window.addEventListener("click", (event) => {
    if (event.target === infoModal) {
      infoModal.hidden = true;
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      infoModal.hidden = true;
    }
  });

  // --- phone field: keep it numeric only and show a small hint if user types letters ---

  phoneInput.addEventListener("input", () => {
    const sanitized = phoneInput.value.replace(/\D/g, "");
    if (phoneInput.value !== sanitized) {
      phoneInput.value = sanitized;
      phoneErrorDiv.textContent = "Only numeric digits are allowed.";
    } else {
      phoneErrorDiv.textContent = "";
    }
  });

  // --- registration flow: validate on client, then send JSON to backend ---

  registrationForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    let valid = true;
    registrationMessage.textContent = "";
    registrationMessage.style.color = "";

    const fields = [
      { field: registrationForm.name, name: "Full Name" },
      { field: registrationForm.email, name: "Email Address" },
      { field: registrationForm.phone_country_code, name: "Country Code" },
      { field: registrationForm.phone_number, name: "Phone Number" },
      { field: registrationForm.password, name: "Password" },
    ];

    // Clear any old messages first
    fields.forEach(({ field }) => clearFieldError(field));

    for (const { field, name } of fields) {
      if (!field.value.trim()) {
        setFieldError(field, `${name} is required.`);
        valid = false;
      } else {
        clearFieldError(field);

        // Basic email sanity check
        if (field.type === "email") {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(field.value.trim())) {
            setFieldError(field, "Please enter a valid email address.");
            valid = false;
          }
        }

        // Phone length bounds; exact rules can be tweaked later
        if (field === registrationForm.phone_number) {
          const len = field.value.trim().length;
          if (len < 7 || len > 15) {
            setFieldError(
              field,
              "Phone number must be between 7 and 15 digits."
            );
            valid = false;
          }
        }
      }
    }

    if (!valid) {
      registrationMessage.textContent =
        "Please correct the highlighted fields.";
      registrationMessage.style.color = "#ff6961";
      return;
    }

    const payload = {
      name: registrationForm.name.value.trim(),
      email: registrationForm.email.value.trim(),
      phone_country_code: registrationForm.phone_country_code.value,
      phone_number: registrationForm.phone_number.value.trim(),
      password: registrationForm.password.value,
    };

    try {
      const res = await fetch("http://127.0.0.1:5001/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        registrationMessage.textContent =
          data.message || "Registration failed.";
        registrationMessage.style.color = "#ff6961";
        return;
      }

      registrationMessage.textContent =
        data.message || "Registration successful.";
      registrationMessage.style.color = "#4caf50";

      // Reset UI back to a clean state for the next user
      registrationForm.reset();
      strengthFill.style.width = "0%";
      passwordFeedback.textContent = "Strength: Weak";
      compositionFeedback.textContent = "";
      generatedPasswordDiv.textContent = "";
      phoneErrorDiv.textContent = "";
    } catch (err) {
      console.error("Registration error:", err);
      registrationMessage.textContent =
        "Could not reach server. Is backend running?";
      registrationMessage.style.color = "#ff6961";
    }
  });
});
