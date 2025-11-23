#!/bin/bash
#
# Test script for Linux-native SSH monitoring
# Validates rsyslog, fail2ban, auditd, and PAM configuration
#

echo "=========================================="
echo "  SSH Alert System Test Suite"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "WARNING: Some tests require root privileges"
fi

echo ""
echo "=========================================="
echo "  Email Alert Configuration"
echo "=========================================="
echo ""

# Check if sendmail/mail is installed
if command -v sendmail &> /dev/null; then
    echo "Sendmail: Installed"
else
    echo "Sendmail: NOT installed (required for email alerts)"
fi

if command -v mail &> /dev/null; then
    echo "Mail command: Installed"
else
    echo "Mail command: NOT installed"
fi

# Check email action configuration
if [ -f /etc/fail2ban/action.d/email-alert.conf ]; then
    echo "Email action: Configured"
    echo "Destination: $(grep "^dest = " /etc/fail2ban/action.d/email-alert.conf | cut -d= -f2 | xargs)"
else
    echo "Email action: NOT configured"
fi

# Check SMTP configuration
if [ -f /etc/ssmtp/ssmtp.conf ] || [ -f /etc/postfix/main.cf ]; then
    echo "SMTP: Configured"
else
    echo "SMTP: NOT configured (emails will not be sent)"
    echo "Run configure-smtp.sh to set up email delivery"
fi

# Test 1: Check services
echo "[Test 1] Checking services..."
for service in rsyslog fail2ban auditd; do
    if systemctl is-active --quiet $service; then
        echo "$service is running"
    else
        echo "$service is NOT running"
    fi
done
echo ""

# Test 2: Check log files
echo "[Test 2] Checking log files..."
for log in ssh-connections.log ssh-sessions.log alerts.log; do
    if [ -f /var/log/ssh-monitor/$log ]; then
        echo "$log exists"
        ls -lh /var/log/ssh-monitor/$log
    else
        echo "$log missing"
    fi
done
echo ""

# Test 3: Check rsyslog configuration
echo "[Test 3] Checking rsyslog configuration..."
if [ -f /etc/rsyslog.d/10-ssh-monitor.conf ]; then
    echo "RSyslog SSH config exists"
    rsyslogd -N1 &> /dev/null && echo "RSyslog config valid" || echo "RSyslog config invalid"
else
    echo "RSyslog SSH config missing"
fi
echo ""

# Test 4: Check fail2ban configuration
echo "[Test 4] Checking fail2ban configuration..."
if fail2ban-client status sshd &> /dev/null; then
    echo "Fail2ban SSH jail active"
    fail2ban-client status sshd
else
    echo "Fail2ban SSH jail not active"
fi
echo ""

# Test 5: Check auditd rules
echo "[Test 5] Checking auditd rules..."
if auditctl -l | grep -q ssh; then
    echo "Auditd SSH rules loaded"
    auditctl -l | grep ssh
else
    echo "Auditd SSH rules not loaded"
fi
echo ""

# Test 6: Check PAM configuration
echo "[Test 6] Checking PAM configuration..."
if grep -q "pam-ssh-notify.sh" /etc/pam.d/sshd; then
    echo "PAM SSH notification configured"
else
    echo "PAM SSH notification not configured"
fi

if [ -x /usr/local/bin/pam-ssh-notify.sh ]; then
    echo "PAM notification script executable"
else
    echo "PAM notification script missing or not executable"
fi
echo ""

# Test 7: View recent SSH connections
echo "[Test 7] Recent SSH connections (last 10):"
if [ -f /var/log/ssh-monitor/ssh-connections.log ]; then
    tail -n 10 /var/log/ssh-monitor/ssh-connections.log || echo "No connections logged yet"
else
    echo "Log file not found"
fi
echo ""

# Test 8: View recent alerts
echo "[Test 8] Recent alerts:"
if [ -f /var/log/ssh-monitor/alerts.log ]; then
    tail -n 5 /var/log/ssh-monitor/alerts.log || echo "No alerts yet"
else
    echo "Alert log not found"
fi
echo ""

# Test 9: Check fail2ban banned IPs
echo "[Test 9] Currently banned IPs:"
if command -v fail2ban-client &> /dev/null; then
    banned=$(fail2ban-client status sshd | grep "Banned IP list:" | cut -d: -f2)
    if [ -z "$banned" ]; then
        echo "No IPs currently banned"
    else
        echo "Banned IPs: $banned"
    fi
else
    echo "Fail2ban not available"
fi
echo ""

# Test 10: Audit log search
echo "[Test 10] Recent SSH audit events:"
if command -v ausearch &> /dev/null; then
    ausearch -k ssh_daemon -ts recent 2>/dev/null | head -n 20 || echo "No recent audit events"
else
    echo "Auditd not available"
fi
echo ""

# Test 11: Simulate brute force
echo ""
echo "Simulating 6 failed SSH attempts..."
echo ""

# Ensure sshpass is installed
if ! command -v sshpass &> /dev/null; then
    echo "Installing sshpass for testing..."
    apt-get update -qq && apt-get install -y sshpass 2>/dev/null || echo "Failed to install sshpass"
fi

# Ensure testuser exists with a password
if ! id testuser &>/dev/null; then
    useradd -m testuser 2>/dev/null || true
    echo "testuser:TestPass123!" | chpasswd 2>/dev/null || true
    echo "Created testuser"
fi

# Reset any existing locks on testuser
faillock --user testuser --reset 2>/dev/null || true

# Check if password authentication is enabled
if grep -q "^PasswordAuthentication no" /etc/ssh/sshd_config 2>/dev/null; then
    echo "WARNING: Password authentication is disabled in SSH config"
    echo "Enabling password authentication temporarily..."
    sed -i 's/^PasswordAuthentication no/PasswordAuthentication yes/' /etc/ssh/sshd_config
    systemctl reload sshd 2>/dev/null || service ssh reload 2>/dev/null
    sleep 2
fi

echo "Testing SSH connection monitoring..."
echo "Threshold: 5 connections in 20 seconds triggers alert and ban"
echo ""

# Create 6 test users
echo "Creating 6 test users..."
for i in {1..6}; do
    username="testuser$i"
    if ! id "$username" &>/dev/null; then
        useradd -m "$username" 2>/dev/null || true
        echo "$username:TestPass$i!" | chpasswd 2>/dev/null || true
    fi
    # Reset any locks
    faillock --user "$username" --reset 2>/dev/null || true
done
echo ""

echo "Simulating 6 successful logins from 6 different users in 20 seconds..."
echo "All connections from same IP (127.0.0.1)"
echo ""

# Record start time
start_time=$(date +%s)

# 6 successful logins from different users
for i in {1..6}; do
    username="testuser$i"
    password="TestPass$i!"
    echo "Connection $i/6: Login as $username..."
    timeout 5 sshpass -p "$password" ssh -o ConnectTimeout=2 -o StrictHostKeyChecking=no "$username@127.0.0.1" "echo test" 2>/dev/null || true
done

# Record end time
end_time=$(date +%s)
elapsed=$((end_time - start_time))

echo ""
echo "All 6 connections completed in $elapsed seconds"
echo ""
echo "Waiting for fail2ban to process (15 seconds)..."
sleep 15

echo ""
echo "Checking fail2ban status:"
fail2ban-client status sshd 2>/dev/null || echo "Jail not active"

echo ""
echo "Recent SSH attempts from auth log:"
grep -E "Accepted (password|publickey)" /var/log/auth.log 2>/dev/null | grep "testuser" | tail -n 6 || echo "No attempts logged"

echo ""
echo "Recent SSH connection logs:"
tail -n 10 /var/log/ssh-monitor/ssh-connections.log 2>/dev/null || echo "No logs"

echo ""
echo "Recent alerts:"
tail -n 5 /var/log/ssh-monitor/alerts.log 2>/dev/null || echo "No alerts yet"

echo ""
echo "---"
echo "Summary:"
echo "- Made 6 successful SSH logins from 6 different users"
echo "- All from same IP (127.0.0.1) in $elapsed seconds"
echo "- Threshold: 5 connections in 20 seconds"
echo "- Expected: IP banned after 5th connection, email alert sent"



echo ""
echo "=========================================="
echo "  Test Complete"
echo "=========================================="
echo ""
echo "Monitor logs in real-time:"
echo "  sudo tail -f /var/log/ssh-monitor/ssh-connections.log"
echo "  sudo tail -f /var/log/ssh-monitor/alerts.log"
echo ""
echo "Fail2ban commands:"
echo "  sudo fail2ban-client status sshd"
echo "  sudo fail2ban-client set sshd unbanip <IP>"
echo ""
echo "Audit commands:"
echo "  sudo ausearch -k ssh_daemon"
echo "  sudo aureport --auth"
echo ""
