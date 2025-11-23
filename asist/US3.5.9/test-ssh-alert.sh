#!/bin/bash
#
# Test script for Linux-native SSH monitoring
# Validates rsyslog, auditd, PAM, and aggregate monitor configuration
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

# Check SMTP configuration
if [ -f /etc/ssmtp/ssmtp.conf ] || [ -f /etc/postfix/main.cf ]; then
    echo "SMTP: Configured"
else
    echo "SMTP: NOT configured (emails will not be sent)"
    echo "Run configure-smtp.sh to set up email delivery"
fi

# Test 1: Check services
echo "[Test 1] Checking services..."
for service in rsyslog auditd ssh-aggregate-monitor; do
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

# Test 4: Check auditd rules
echo "[Test 4] Checking auditd rules..."
if auditctl -l | grep -q ssh; then
    echo "Auditd SSH rules loaded"
    auditctl -l | grep ssh
else
    echo "Auditd SSH rules not loaded"
fi
echo ""

# Test 5: Check PAM configuration
echo "[Test 5] Checking PAM configuration..."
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

# Test 6: View recent SSH connections
echo "[Test 6] Recent SSH connections (last 10):"
if [ -f /var/log/ssh-monitor/ssh-connections.log ]; then
    tail -n 10 /var/log/ssh-monitor/ssh-connections.log || echo "No connections logged yet"
else
    echo "Log file not found"
fi
echo ""

# Test 7: View recent alerts
echo "[Test 7] Recent alerts:"
if [ -f /var/log/ssh-monitor/alerts.log ]; then
    tail -n 5 /var/log/ssh-monitor/alerts.log || echo "No alerts yet"
else
    echo "Alert log not found"
fi
echo ""

# Test 8: Audit log search
echo "[Test 8] Recent SSH audit events:"
if command -v ausearch &> /dev/null; then
    ausearch -k ssh_daemon -ts recent 2>/dev/null | head -n 20 || echo "No recent audit events"
else
    echo "Auditd not available"
fi
echo ""

# Test 9: Simulate SSH logins
echo "[Test 9] Simulating SSH login activity..."
echo "Threshold: 5 logins in 20 seconds triggers alert"
echo ""

# Check if sshpass is installed
if ! command -v sshpass &> /dev/null; then
    echo "Installing sshpass..."
    apt-get update -qq && apt-get install -y sshpass 2>/dev/null || echo "Failed to install sshpass"
fi

# Create test user if needed
if ! id testuser &>/dev/null; then
    useradd -m testuser 2>/dev/null || true
    echo "testuser:TestPass123!" | chpasswd 2>/dev/null || true
    echo "Created testuser"
fi

# Enable password authentication if needed
if grep -q "^PasswordAuthentication no" /etc/ssh/sshd_config 2>/dev/null; then
    echo "Enabling password authentication..."
    sed -i 's/^PasswordAuthentication no/PasswordAuthentication yes/' /etc/ssh/sshd_config
    systemctl reload sshd 2>/dev/null || service ssh reload 2>/dev/null
    sleep 2
fi

# Get current timestamp in syslog format
current_month=$(date '+%b')
current_day=$(date '+%e')
current_time=$(date '+%H:%M:%S')
hostname=$(hostname)

echo "Injecting 6 fake SSH logins into auth.log to trigger alert..."
echo ""

# Inject 6 fake successful SSH login entries into auth.log
for i in {1..6}; do
    echo "$current_month $current_day $current_time $hostname sshd[99999]: Accepted password for testuser from 192.168.1.$i port 5555$i ssh2" >> /var/log/auth.log
    echo "Injected login $i/6"
done

echo ""
echo "6 fake logins injected at $current_time"
echo "Waiting 15 seconds for aggregate monitor to detect and send alert email..."
sleep 15

echo ""
echo "Recent alerts:"
tail -n 10 /var/log/ssh-monitor/alerts.log 2>/dev/null || echo "No alerts logged yet"

echo ""
echo "Expected: Alert should be logged and email sent to emailappsenderservice@gmail.com"

echo ""
echo "=========================================="
echo "  Test 10: Monitor Logic Verification"
echo "=========================================="
echo ""

# Test the monitor counting logic
TIME_WINDOW=20
current_time=$(date +%s)
cutoff_time=$((current_time - TIME_WINDOW))

echo "Testing login counting logic..."
echo "Time window: $TIME_WINDOW seconds"
echo ""

login_count=0

# Get recent successful logins
while IFS= read -r line; do
    log_month=$(echo "$line" | awk '{print $1}')
    log_day=$(echo "$line" | awk '{print $2}')
    log_time=$(echo "$line" | awk '{print $3}')
    
    current_year=$(date +%Y)
    log_timestamp=$(date -d "$current_year-$log_month-$log_day $log_time" +%s 2>/dev/null)
    
    if [ -z "$log_timestamp" ]; then
        continue
    fi
    
    if [ "$log_timestamp" -ge "$cutoff_time" ]; then
        ((login_count++))
    fi
done < <(grep -E "Accepted (password|publickey)" /var/log/auth.log 2>/dev/null | tail -n 50)

echo "Logins counted in last $TIME_WINDOW seconds: $login_count"

if [ "$login_count" -ge 5 ]; then
    echo "[ALERT] Threshold exceeded ($login_count >= 5)"
else
    echo "[OK] Below threshold (threshold: 5)"
fi

echo ""
echo "=========================================="
echo "  Test 11: Aggregate Monitor Status"
echo "=========================================="
echo ""

# Check if aggregate monitor is running
if systemctl is-active --quiet ssh-aggregate-monitor 2>/dev/null; then
    echo "Aggregate monitor: RUNNING"
    echo ""
    echo "Recent monitor logs:"
    journalctl -u ssh-aggregate-monitor -n 15 --no-pager
else
    echo "Aggregate monitor: NOT RUNNING"
    echo "Install with: sudo ./install-ssh-alert.sh"
fi

echo ""
echo "=========================================="
echo "  Test Complete"
echo "=========================================="
echo ""
echo "Monitor logs in real-time:"
echo "  sudo tail -f /var/log/ssh-monitor/ssh-connections.log"
echo "  sudo tail -f /var/log/ssh-monitor/alerts.log"
echo "  sudo journalctl -u ssh-aggregate-monitor -f"
echo ""
echo "Audit commands:"
echo "  sudo ausearch -k ssh_daemon"
echo "  sudo aureport --auth"
echo ""
