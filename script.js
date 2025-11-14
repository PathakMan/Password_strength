// DOM Elements
const passwordInput = document.getElementById("password");
const strengthFill = document.getElementById("strength-fill");
const feedback = document.getElementById("password-feedback");
const compositionFeedback = document.getElementById("composition-feedback");
const tipsList = document.getElementById("tips-list");
const generatePasswordBtn = document.getElementById("generate-password");
const generatedPasswordDiv = document.getElementById("generated-password");
const togglePasswordBtn = document.getElementById("toggle-password");
const copyPasswordBtn = document.getElementById("copy-password");
const infoButton = document.getElementById("info-button");
const infoModal = document.getElementById("info-modal");
const closeInfoBtn = document.getElementById("close-info");

// Toggle password visibility
togglePasswordBtn.addEventListener("click", () => {
  const isPasswordType = passwordInput.type === "password";
  passwordInput.type = isPasswordType ? "text" : "password";
  togglePasswordBtn.textContent = isPasswordType ? "🔒" : "🔓";
  passwordInput.focus();
});

// Copy password to clipboard
copyPasswordBtn.addEventListener("click", () => {
  if (passwordInput.value.length === 0) return;
  navigator.clipboard.writeText(passwordInput.value).then(() => {
    copyPasswordBtn.title = "Copied!";
    setTimeout(
      () => (copyPasswordBtn.title = "Copy password to clipboard"),
      2000
    );
  });
});

// Info modal open/close
infoButton.addEventListener("click", () => (infoModal.hidden = false));
closeInfoBtn.addEventListener("click", () => (infoModal.hidden = true));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !infoModal.hidden) infoModal.hidden = true;
});

// Password strength evaluation and UI update
passwordInput.addEventListener("input", () => {
  const password = passwordInput.value;
  const strengthScore = calculateStrength(password);
  updateUI(strengthScore, password);
});

// Strength calculation (0-6)
function calculateStrength(password) {
  let score = 0;
  const length = password.length;

  if (length >= 8) score += 1;
  if (length >= 12) score += 1;

  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  return score;
}

function updateUI(score, password) {
  let category, colorClass, width, tipsArray;

  if (score <= 1) {
    category = "Weak";
    colorClass = "weak";
    width = "25%";
    tipsArray = [
      "Use at least 8 characters.",
      "Include uppercase and lowercase letters.",
      "Add numbers and special characters.",
    ];
  } else if (score <= 3) {
    category = "Fair";
    colorClass = "fair";
    width = "50%";
    tipsArray = [
      "Aim for 12+ characters.",
      "Mix uppercase and lowercase letters.",
      "Include numbers.",
    ];
  } else if (score <= 5) {
    category = "Strong";
    colorClass = "strong";
    width = "75%";
    tipsArray = [
      "Add special characters for better security.",
      "Ensure good length.",
    ];
  } else {
    category = "Excellent";
    colorClass = "excellent";
    width = "100%";
    tipsArray = [
      "Your password is very strong!",
      "Consider using a password manager.",
    ];
  }

  // Update strength meter
  strengthFill.style.width = width;
  strengthFill.className = "strength-fill " + colorClass;

  // Update feedback text color
  feedback.textContent = `Strength: ${category}`;
  feedback.style.color = getColorForCategory(colorClass);

  // Update actionable tips
  tipsList.innerHTML = "";
  tipsArray.forEach((tip, index) => {
    const li = document.createElement("li");
    li.textContent = tip;
    li.style.animationDelay = `${index * 0.1}s`;
    tipsList.appendChild(li);
  });

  // Composition feedback about missing elements
  compositionFeedback.innerHTML = generateCompositionFeedback(password);
}

function generateCompositionFeedback(password) {
  const feedbacks = [];
  if (password.length < 8)
    feedbacks.push("Password should be at least 8 characters long.");
  if (!/[a-z]/.test(password)) feedbacks.push("Include lowercase letters.");
  if (!/[A-Z]/.test(password)) feedbacks.push("Include uppercase letters.");
  if (!/[0-9]/.test(password)) feedbacks.push("Add numbers.");
  if (!/[^a-zA-Z0-9]/.test(password)) feedbacks.push("Add special characters.");

  if (feedbacks.length === 0)
    return "<span style='color: #4caf50;'>Great! Your password meets all criteria.</span>";
  return feedbacks.map((fb) => `<div>• ${fb}</div>`).join("");
}

function getColorForCategory(colorClass) {
  const colors = {
    weak: "#ff4d4d",
    fair: "#ffa500",
    strong: "#ffff00",
    excellent: "#4caf50",
  };
  return colors[colorClass] || "#ffffff";
}

// Generate random strong password
generatePasswordBtn.addEventListener("click", () => {
  const password = generateStrongPassword(16);
  generatedPasswordDiv.textContent = password;
  passwordInput.value = password;
  passwordInput.dispatchEvent(new Event("input"));
});

// Strong password generator function
function generateStrongPassword(length) {
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const numbers = "0123456789";
  const symbols = "!@#$%^&*()-_=+[]{}|;:',.<>?";

  const all = lower + upper + numbers + symbols;

  let password = "";
  // Ensure at least one character from each set
  password += lower[Math.floor(Math.random() * lower.length)];
  password += upper[Math.floor(Math.random() * upper.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  for (let i = 4; i < length; i++) {
    password += all[Math.floor(Math.random() * all.length)];
  }

  // Shuffle password characters
  return password
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");
}

// Accessibility: allow copy on click of generated password div
generatedPasswordDiv.addEventListener("click", () => {
  const text = generatedPasswordDiv.textContent.trim();
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    generatedPasswordDiv.textContent = "Copied to clipboard!";
    setTimeout(() => (generatedPasswordDiv.textContent = text), 2000);
  });
});
