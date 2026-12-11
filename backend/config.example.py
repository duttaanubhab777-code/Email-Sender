# Email Sender relay — sample secrets configuration.
# ---------------------------------------------------------------
# On PythonAnywhere, create a file named `config.py` beside `flask_app.py`, copy this file,
# and replace the values below with your own.
# ⚠ Never commit `config.py` to GitHub; it is already excluded in .gitignore.

# Gmail account used to send emails.
GMAIL_USER = ""

# Gmail App Password (16 characters; spaces are accepted). Do not use your regular Gmail password.
GMAIL_APP_PASSWORD = ""

# Must exactly match MAIL_RELAY_SECRET on Render. Use a long, random value with at least 24 English letters and digits.
RELAY_SECRET = ""

# --- Optional ---
# FROM_NAME = "Email Sender"  # Sender display name.
# SMTP_MODE = "auto"          # auto, 465 (SSL), or 587 (STARTTLS).              # auto = try 465 (SSL) first, else 587 (STARTTLS) | "465" | "587"
