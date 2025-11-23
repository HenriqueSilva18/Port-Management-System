#!/bin/bash
#
# Installation script for Linux-native SSH monitoring
# Uses standard Linux tools: rsyslog, auditd, PAM, and custom aggregate monitor
#
# Run with: sudo ./install-ssh-alert.sh
#

set -e

echo "=========================================="
echo "  SSH Alert System Installation"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "ERROR: Please run as root or with sudo"
    exit 1
fi

# Set admin email
admin_email="emailappsenderservice@gmail.com"

echo ""
echo "Installing SSH monitoring."
echo ""

# Step 1: Install required packages
echo "[1/7] Installing required packages..."
if command -v apt-get &> /dev/null; then
    apt-get update -qq
    apt-get install -y rsyslog auditd ssmtp mailutils
elif command -v yum &> /dev/null; then
    yum install -y rsyslog audit ssmtp mailx
else
    echo "ERROR: Unsupported package manager"
    exit 1
fi

# Step 2: Configure SMTP for email alerts
echo "[2/7] Configuring SMTP for email alerts..."
cat > /etc/ssmtp/ssmtp.conf << 'EOF'
root=emailappsenderservice@gmail.com
mailhub=smtp.gmail.com:587
hostname=$(hostname -f)
AuthUser=emailappsenderservice@gmail.com
AuthPass=nsab fpzn cfue qhwq
UseSTARTTLS=YES
UseTLS=YES
FromLineOverride=YES
EOF
chmod 640 /etc/ssmtp/ssmtp.conf

cat > /etc/ssmtp/revaliases << 'EOF'
root:emailappsenderservice@gmail.com:smtp.gmail.com:587
EOF

# Step 3: Create log directory
echo "[3/7] Creating log directories..."
mkdir -p /var/log/ssh-monitor
chmod 755 /var/log/ssh-monitor
touch /var/log/ssh-monitor/ssh-connections.log
touch /var/log/ssh-monitor/ssh-sessions.log
touch /var/log/ssh-monitor/alerts.log
chmod 640 /var/log/ssh-monitor/*.log
chown root:adm /var/log/ssh-monitor/*.log

# Step 4: Configure rsyslog
echo "[4/7] Configuring rsyslog..."
cp rsyslog-ssh.conf /etc/rsyslog.d/10-ssh-monitor.conf
chmod 644 /etc/rsyslog.d/10-ssh-monitor.conf
systemctl restart rsyslog

# Step 5: Configure auditd
echo "[5/7] Configuring auditd..."
cp auditd-ssh.rules /etc/audit/rules.d/ssh-monitor.rules
chmod 640 /etc/audit/rules.d/ssh-monitor.rules

# Try to load audit rules
if augenrules --load 2>/dev/null; then
    echo "Audit rules loaded successfully"
else
    echo "Attempting to restart auditd service..."
    # Try different restart methods
    if service auditd restart 2>/dev/null; then
        echo "Auditd restarted successfully"
        sleep 2
        augenrules --load 2>/dev/null && echo "Audit rules loaded"
    elif systemctl restart auditd 2>/dev/null; then
        echo "Auditd restarted successfully"
        sleep 2
        augenrules --load 2>/dev/null && echo "Audit rules loaded"
    else
        echo "Audit rules configured (will load on next system reboot)"
        echo ""
        echo "NOTE: Auditd requires a system reboot to start on some systems."
        echo "To enable audit logging immediately, run: sudo reboot"
    fi
fi

systemctl enable auditd 2>/dev/null || true

# Step 6: Configure PAM
echo "[6/7] Configuring PAM..."
cp pam-ssh-notify.sh /usr/local/bin/
chmod +x /usr/local/bin/pam-ssh-notify.sh

# Update admin email in PAM script
sed -i "s/admin@piraeusport.local/$admin_email/g" /usr/local/bin/pam-ssh-notify.sh

# Add PAM configuration if not already present
if ! grep -q "pam-ssh-notify.sh" /etc/pam.d/sshd; then
    echo "" >> /etc/pam.d/sshd
    echo "# SSH monitoring - added by install script" >> /etc/pam.d/sshd
    echo "session optional pam_exec.so seteuid /usr/local/bin/pam-ssh-notify.sh" >> /etc/pam.d/sshd
fi

# Step 7: Install aggregate monitor
echo "[7/7] Installing SSH aggregate monitor..."
cp ssh-aggregate-monitor.sh /usr/local/bin/
chmod +x /usr/local/bin/ssh-aggregate-monitor.sh

# Update admin email in monitor script
sed -i "s/emailappsenderservice@gmail.com/$admin_email/g" /usr/local/bin/ssh-aggregate-monitor.sh

# Install systemd service
cp ssh-aggregate-monitor.service /etc/systemd/system/
chmod 644 /etc/systemd/system/ssh-aggregate-monitor.service
systemctl daemon-reload
systemctl enable ssh-aggregate-monitor
systemctl start ssh-aggregate-monitor

echo "Aggregate monitor service started"

# Verify installation
echo ""
echo "Verifying installation..."

# Check services
services_ok=true
for service in rsyslog ssh-aggregate-monitor; do
    if systemctl is-active --quiet $service; then
        echo "$service is running"
    else
        echo "$service is NOT running"
        services_ok=false
    fi
done

# Check auditd separately (start if not running)
if systemctl is-active --quiet auditd; then
    echo "auditd is running"
else
    echo "auditd is NOT running, attempting to start..."
    systemctl start auditd && echo "auditd started" || echo "auditd not started"
fi

# Check log files
if [ -f /var/log/ssh-monitor/ssh-connections.log ]; then
    echo "Log files created"
else
    echo "Log files missing"
    services_ok=false
fi

echo ""
echo "=========================================="
echo "  Installation Complete!"
echo "=========================================="
echo ""
echo "Configuration:"
echo "  - Admin Email: $admin_email"
echo "  - Connection Log: /var/log/ssh-monitor/ssh-connections.log"
echo "  - Alert Log: /var/log/ssh-monitor/alerts.log"
echo "  - Threshold: 5 logins from ALL users in 20 seconds"
echo ""
echo "Components Installed:"
echo "  - RSyslog: SSH event logging"
echo "  - Auditd: System-level SSH monitoring"
echo "  - PAM: Authentication event hooks"
echo "  - Aggregate Monitor: Total login counting (all users)"
echo ""
echo "Useful Commands:"
echo "  - View connections: tail -f /var/log/ssh-monitor/ssh-connections.log"
echo "  - View alerts: tail -f /var/log/ssh-monitor/alerts.log"
echo "  - Monitor status: systemctl status ssh-aggregate-monitor"
echo "  - Monitor logs: journalctl -u ssh-aggregate-monitor -f"
echo "  - Audit logs: ausearch -k ssh_daemon"
echo ""

if [ "$services_ok" = true ]; then
    echo "All critical services running correctly"
    exit 0
else
    echo "Some critical services need attention"
    exit 1
fi
