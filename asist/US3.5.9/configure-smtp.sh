#!/bin/bash
#
# Configure system SMTP to use Gmail
# This allows the aggregate monitor and other tools to send emails
#

if [ "$EUID" -ne 0 ]; then 
    echo "ERROR: This script must be run as root"
    exit 1
fi

echo "=========================================="
echo "  Configure SMTP for Email Alerts"
echo "=========================================="
echo ""

# Gmail SMTP settings
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="emailappsenderservice@gmail.com"
SMTP_PASSWORD="nsab fpzn cfue qhwq"
FROM_EMAIL="emailappsenderservice@gmail.com"

echo "Installing required packages..."
if command -v apt-get &> /dev/null; then
    apt-get update -qq
    apt-get install -y ssmtp mailutils
elif command -v yum &> /dev/null; then
    yum install -y ssmtp mailx
fi

echo "Configuring SSMTP..."

# Backup existing config
if [ -f /etc/ssmtp/ssmtp.conf ]; then
    cp /etc/ssmtp/ssmtp.conf /etc/ssmtp/ssmtp.conf.backup
fi

# Create SSMTP configuration
cat > /etc/ssmtp/ssmtp.conf << EOF
# SSMTP Configuration for Gmail
root=$FROM_EMAIL
mailhub=$SMTP_HOST:$SMTP_PORT
hostname=$(hostname -f)
AuthUser=$SMTP_USER
AuthPass=$SMTP_PASSWORD
UseSTARTTLS=YES
UseTLS=YES
FromLineOverride=YES
EOF

chmod 640 /etc/ssmtp/ssmtp.conf

# Configure reverse aliases
cat > /etc/ssmtp/revaliases << EOF
root:$FROM_EMAIL:$SMTP_HOST:$SMTP_PORT
EOF

echo ""
echo "Testing email configuration..."
echo "Test email from $(hostname)" | mail -s "SMTP Configuration Test" "$FROM_EMAIL"

if [ $? -eq 0 ]; then
    echo "✓ Email sent successfully!"
    echo "✓ Check $FROM_EMAIL for test message"
else
    echo "✗ Email sending failed"
    echo "Check configuration and Gmail app password"
fi

echo ""
echo "=========================================="
echo "  SMTP Configuration Complete"
echo "=========================================="
echo ""
echo "Configuration:"
echo "  SMTP Host: $SMTP_HOST"
echo "  SMTP Port: $SMTP_PORT"
echo "  From Email: $FROM_EMAIL"
echo ""
echo "Test sending email:"
echo "  echo 'Test message' | mail -s 'Test' $FROM_EMAIL"
echo ""
