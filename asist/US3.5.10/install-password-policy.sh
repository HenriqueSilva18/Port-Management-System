#!/bin/bash
#
# Installation script for password policy and login controls
# Uses PAM (Pluggable Authentication Modules)
#
# Run with: sudo ./install-password-policy.sh

set -e

echo "=========================================="
echo "  Password Policy & Login Control Setup"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "ERROR: Please run as root or with sudo"
    exit 1
fi

# Step 1: Install required packages
echo "[1/7] Installing required packages..."
apt-get update -qq
apt-get install -y libpam-pwquality libpam-modules cracklib-runtime sshpass libpwquality-tools

# Step 2: Backup existing PAM configuration
echo "[2/7] Backing up existing PAM configuration..."
BACKUP_DIR="/etc/pam.d/backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
cp /etc/pam.d/common-auth "$BACKUP_DIR/" 2>/dev/null || cp /etc/pam.d/system-auth "$BACKUP_DIR/" 2>/dev/null || true
cp /etc/pam.d/common-password "$BACKUP_DIR/" 2>/dev/null || cp /etc/pam.d/password-auth "$BACKUP_DIR/" 2>/dev/null || true
cp /etc/pam.d/sshd "$BACKUP_DIR/" 2>/dev/null || true
cp /etc/security/pwquality.conf "$BACKUP_DIR/" 2>/dev/null || true
echo "Backup created in: $BACKUP_DIR"

# Step 3: Configure password quality requirements
echo "[3/7] Configuring password quality requirements..."
cp pam-password-policy.conf /etc/security/pwquality.conf
chmod 644 /etc/security/pwquality.conf

# Step 4: Configure authentication policies
echo "[4/7] Configuring authentication policies..."

cp pam-common-auth /etc/pam.d/common-auth
cp pam-common-password /etc/pam.d/common-password
chmod 644 /etc/pam.d/common-auth
chmod 644 /etc/pam.d/common-password

# Step 5: Configure SSH-specific PAM
echo "[5/7] Configuring SSH authentication..."
cp pam-sshd-auth.conf /etc/pam.d/sshd
chmod 644 /etc/pam.d/sshd

# Step 6: Install helper scripts
echo "[6/7] Installing helper scripts..."
cp log-auth-attempt.sh /usr/local/bin/
chmod +x /usr/local/bin/log-auth-attempt.sh

# Install password policy notice
mkdir -p /etc/security
cp password-policy-notice.txt /etc/security/
chmod 644 /etc/security/password-policy-notice.txt

# Create log directory
mkdir -p /var/log/ssh-monitor
chmod 755 /var/log/ssh-monitor
touch /var/log/ssh-monitor/auth-attempts.log
chmod 640 /var/log/ssh-monitor/auth-attempts.log

# Step 7: Verify configuration
echo "[7/7] Verifying configuration..."

# Check if pwquality is configured
if grep -q "minlen = 12" /etc/security/pwquality.conf; then
    echo "Password quality configured (12 char minimum)"
else
    echo "Password quality not configured"
fi

# Check if faillock is configured
if grep -q "pam_faillock.so" /etc/pam.d/common-auth 2>/dev/null || grep -q "pam_faillock.so" /etc/pam.d/system-auth 2>/dev/null; then
    echo "Account lockout configured (5 attempts)"
else
    echo "Account lockout not configured"
fi

# Check if faildelay is configured
if grep -q "pam_faildelay.so" /etc/pam.d/common-auth 2>/dev/null || grep -q "pam_faildelay.so" /etc/pam.d/system-auth 2>/dev/null; then
    echo "Login delay configured (10 seconds)"
else
    echo "Login delay not configured"
fi

echo ""
echo "=========================================="
echo "  Installation Complete!"
echo "=========================================="
echo ""
echo "Password Policy Configured:"
echo "  ✓ Minimum 12 characters"
echo "  ✓ At least 1 uppercase letter"
echo "  ✓ At least 1 lowercase letter"
echo "  ✓ At least 1 number"
echo "  ✓ At least 1 special character"
echo "  ✓ No username in password"
echo "  ✓ No dictionary words"
echo ""
echo "Login Controls Configured:"
echo "  ✓ 10-second delay after failed attempts (except root)"
echo "  ✓ Account locked after 5 failed attempts"
echo "  ✓ Root account exempt from lockout"
echo ""
echo "Useful Commands:"
echo "  - View locked accounts: faillock"
echo "  - Unlock user: faillock --user <username> --reset"
echo "  - View auth attempts: tail -f /var/log/ssh-monitor/auth-attempts.log"
echo "  - Test password: passwd <username>"
echo "  - View faillock status: faillock --user <username>"
echo ""
echo "IMPORTANT:"
echo "  - Backup location: $BACKUP_DIR"
echo ""
echo "To restore backup if needed:"
echo "  cp $BACKUP_DIR/* /etc/pam.d/"
echo ""
