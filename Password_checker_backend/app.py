from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from werkzeug.security import generate_password_hash
import re

app = Flask(__name__)

# During local dev, keep CORS wide open so the frontend (5500) can talk to this API without hassles.
# Lock this down (specific origins) before shipping anything public.
CORS(app, origins="*")

DB_PATH = "users.db"


def init_db() -> None:
    """Create the users table once if it does not exist.

    The schema is intentionally minimal: just enough to demo registration
    with unique email/phone and a hashed password.
    """
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name   TEXT NOT NULL,
                email  TEXT UNIQUE NOT NULL,
                phone  TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL
            )
            """
        )


init_db()


@app.route("/api/register", methods=["POST"])
def register():
    """Accept a JSON payload and persist a new user record.

    Expects:
      {
        "name": "...",
        "email": "...",
        "phone_country_code": "+91",
        "phone_number": "1234567890",
        "password": "plain-text-here"
      }

    This is a simple demo endpoint:
    - Basic 'all fields required' validation
    - Password is stored as a hash (no plaintext at rest)
    - Email and phone are enforced as unique at the DB level
    """
    data = request.get_json() or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    phone_cc = data.get("phone_country_code", "").strip()
    phone_number = data.get("phone_number", "").strip()
    password = data.get("password", "")

    phone = f"{phone_cc}{phone_number}"

    if not all([name, email, phone_cc, phone_number, password]):
        return jsonify(
            {"success": False, "message": "Please fill in all the fields."}
        ), 400

    # Hash once on write; verification would happen on login in a real app.
    password_hash = generate_password_hash(password)

    try:
        with sqlite3.connect(DB_PATH) as conn:
            conn.execute(
                "INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)",
                (name, email, phone, password_hash),
            )
        return jsonify({"success": True, "message": "Registration successful!"}), 201
    except sqlite3.IntegrityError:
        # Uniqueness constraints on email/phone bubble up here.
        return jsonify(
            {"success": False, "message": "Email or phone number already exists!"}
        ), 409


@app.route("/api/check-password", methods=["POST"])
def check_password():
    """Score a password and flag if it appears in a local leak list.

    This endpoint is intentionally lightweight:
    - 'score' is a simple heuristic based on length and character classes
    - leak checking is done against a flat file in the project directory
    """
    data = request.get_json() or {}
    password = data.get("password", "")

    def calculate_strength(pw: str) -> int:
        score = 0
        length = len(pw)

        if length >= 8:
            score += 1
        if length >= 12:
            score += 1
        if re.search(r"[a-z]", pw):
            score += 1
        if re.search(r"[A-Z]", pw):
            score += 1
        if re.search(r"[0-9]", pw):
            score += 1
        if re.search(r"[^a-zA-Z0-9]", pw):
            score += 1

        return score

    is_leaked = False
    try:
        # For demo purposes this is just a text file with one password per line.
        with open("leak_passwords.txt", encoding="utf-8") as fh:
            leaked_passwords = {line.strip().lower() for line in fh}
        is_leaked = password.lower() in leaked_passwords
    except FileNotFoundError:
        # If the leak file is missing, just skip this check instead of failing the request.
        is_leaked = False

    return jsonify(
        {
            "strength_score": calculate_strength(password),
            "is_leaked": is_leaked,
        }
    )


if __name__ == "__main__":
    # Local dev entrypoint. Frontend talks to http://127.0.0.1:5001.
    app.run(host="127.0.0.1", port=5001, debug=True)
