#!/usr/bin/env bash
# Configures the contact form on the server: Gmail sending, where messages are
# delivered, and an optional phone push (ntfy). Run it ON the server, interactively:
#
#   ssh -t -i <key.pem> ubuntu@<host> "sudo -u portfolioapp -H bash /var/www/portfolio/scripts/setup-contact.sh"
#
# The Gmail app password is typed here, hidden, and written only to
# /var/www/portfolio/.env.local (owner-only, git-ignored). It never goes through
# chat, git, or a command line argument.
set -euo pipefail
cd /var/www/portfolio
ENV_FILE=.env.local

echo "Contact form setup"
echo "------------------"
echo "You need a Gmail APP PASSWORD (not your normal password):"
echo "  1. Turn on 2-Step Verification: https://myaccount.google.com/security"
echo "  2. Create one at https://myaccount.google.com/apppasswords  (name it e.g. 'portfolio')"
echo "  3. Google shows 16 letters, with or without spaces. Paste that below."
echo

read -r -p "Gmail account that SENDS the mail [krutiagrawal85@gmail.com]: " GMAIL_USER
GMAIL_USER=${GMAIL_USER:-krutiagrawal85@gmail.com}

read -r -p "Address that RECEIVES messages [$GMAIL_USER]: " CONTACT_TO
CONTACT_TO=${CONTACT_TO:-$GMAIL_USER}

read -r -s -p "Gmail app password (hidden): " GMAIL_APP_PASSWORD
echo
GMAIL_APP_PASSWORD=${GMAIL_APP_PASSWORD// /}
if [ ${#GMAIL_APP_PASSWORD} -ne 16 ]; then
  echo "That is ${#GMAIL_APP_PASSWORD} characters; a Gmail app password is 16. Nothing was changed." >&2
  exit 1
fi

echo
echo "Phone push (optional): a free ntfy.sh topic that buzzes the ntfy app on your phone."
echo "Leave blank to get a random private topic, or type 'none' to skip."
read -r -p "ntfy topic: " NTFY_TOPIC
if [ "${NTFY_TOPIC:-}" = "none" ]; then
  NTFY_TOPIC=""
elif [ -z "${NTFY_TOPIC:-}" ]; then
  NTFY_TOPIC="kruti-portfolio-$(head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n')"
fi

# --- test BEFORE saving anything, so a typo can't break the live form ----------
echo
echo "Sending a test email..."
if ! U="$GMAIL_USER" P="$GMAIL_APP_PASSWORD" TO="$CONTACT_TO" node -e "
const n = require('nodemailer');
n.createTransport({ service: 'gmail', auth: { user: process.env.U, pass: process.env.P } })
  .sendMail({ from: process.env.U, to: process.env.TO, subject: 'Portfolio contact form: setup test',
              text: 'If you can read this, the contact form can send email.' })
  .then(() => console.log('  email sent'))
  .catch((e) => { console.error('  FAILED: ' + e.message); process.exit(1); });
"; then
  echo "Gmail rejected the login or the send. Nothing was changed. Check the app password and try again." >&2
  exit 1
fi

if [ -n "$NTFY_TOPIC" ]; then
  echo "Sending a test push..."
  curl -fsS -m 10 -H 'Content-Type: application/json' \
    -d "{\"topic\":\"$NTFY_TOPIC\",\"title\":\"Contact form setup\",\"message\":\"Push notifications work.\",\"priority\":4}" \
    https://ntfy.sh/ >/dev/null && echo "  push sent" || echo "  (push failed; email will still work)"
fi

# --- save -----------------------------------------------------------------------
umask 077
{
  echo "# Written by scripts/setup-contact.sh. Not in git. Contact form settings."
  echo "GMAIL_USER=$GMAIL_USER"
  echo "GMAIL_APP_PASSWORD=$GMAIL_APP_PASSWORD"
  echo "CONTACT_TO=$CONTACT_TO"
  [ -n "$NTFY_TOPIC" ] && echo "NTFY_TOPIC=$NTFY_TOPIC"
} > "$ENV_FILE"
chmod 600 "$ENV_FILE"

pm2 restart kruti-portfolio --update-env >/dev/null
sleep 3
code=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3000/simple)

echo
echo "Done. Site responded $code after restart."
echo
echo "Check your inbox ($CONTACT_TO) for 'Portfolio contact form: setup test'."
if [ -n "$NTFY_TOPIC" ]; then
  echo
  echo "To get phone notifications:"
  echo "  1. Install the free 'ntfy' app (Play Store / App Store)."
  echo "  2. Tap +  ->  Subscribe to topic  ->  enter exactly:"
  echo "        $NTFY_TOPIC"
  echo "  (Anyone who knows that topic name could post to it, so keep it private.)"
fi
