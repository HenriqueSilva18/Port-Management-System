#!/bin/bash
#
# Installation script for Linux-native SSH monitoring
# Uses standard Linux tools: rsyslog, fail2ban, auditd, PAM
#
# Run with: sudo ./install-linux-native.sh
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
echo "[1/9] Installing required packages..."
if command -v apt-get &> /dev/null; then
    apt-get update -qq
    apt-get install -y rsyslog fail2ban auditd ssmtp mailutils
elif command -v yum &> /dev/null; then
    yum install -y rsyslog fail2ban audit ssmtp mailx
else
    echo "ERROR: Unsupported package manager"
    exit 1
fi

# Step 2: Configure SMTP for email alerts
echo "[2/9] Configuring SMTP for email alerts..."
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
echo "[3/9] Creating log directories..."
mkdir -p /var/log/ssh-monitor
chmod 755 /var/log/ssh-monitor
touch /var/log/ssh-monitor/ssh-connections.log
touch /var/log/ssh-monitor/ssh-sessions.log
touch /var/log/ssh-monitor/alerts.log
chmod 640 /var/log/ssh-monitor/*.log
chown root:adm /var/log/ssh-monitor/*.log

# Step 4: Configure rsyslog
echo "[4/9] Configuring rsyslog..."
cp rsyslog-ssh.conf /etc/rsyslog.d/10-ssh-monitor.conf
chmod 644 /etc/rsyslog.d/10-ssh-monitor.conf
systemctl restart rsyslog

# Step 5: Configure fail2ban
echo "[5/9] Configuring fail2ban..."
cp fail2ban-ssh.conf /etc/fail2ban/jail.d/ssh-monitor.conf
cp fail2ban-sshd-all-filter.conf /etc/fail2ban/filter.d/sshd-all.conf
cp fail2ban-email-action.conf /etc/fail2ban/action.d/email-alert.conf

# Update admin email in fail2ban config
sed -i "s/admin@piraeusport.local/$admin_email/g" /etc/fail2ban/action.d/email-alert.conf

chmod 644 /etc/fail2ban/jail.d/ssh-monitor.conf
chmod 644 /etc/fail2ban/filter.d/sshd-all.conf
chmod 644 /etc/fail2ban/action.d/email-alert.conf

# Create wall-alert action
cat > /etc/fail2ban/action.d/wall-alert.conf << 'EOF'
[Definition]
actionstart = 
actionstop = 
actioncheck = 
actionban = echo "SECURITY ALERT: <ip> made <failures> SSH connection attempts!" | wall
            echo "$(date '+%%Y-%%m-%%d %%H:%%M:%%S') | ALERT: <failures> attempts from <ip>" >> /var/log/ssh-monitor/alerts.log
actionunban = 

[Init]
name = wall-alert
EOF

systemctl enable fail2ban

# Test fail2ban configuration before restarting
if fail2ban-client -t &> /dev/null; then
    echo "Fail2ban configuration valid"
    systemctl restart fail2ban
    sleep 2
else
    echo "Fail2ban configuration error, checking..."
    fail2ban-client -t
fi

# Step 6: Configure auditd
echo "[6/9] Configuring auditd..."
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

# Step 7: Configure PAM
echo "[7/9] Configuring PAM..."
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

# Step 8: Configure logrotate
echo "[8/9] Configuring log rotation..."
cp logrotate-ssh-monitor.conf /etc/logrotate.d/ssh-monitor
chmod 644 /etc/logrotate.d/ssh-monitor

# Step 9: Verify installation
echo "[9/9] Verifying installation..."

# Check services
services_ok=true
for service in rsyslog fail2ban; do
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

# Check fail2ban jail
if fail2ban-client status sshd &> /dev/null; then
    echo "Fail2ban SSH jail active"
else
    echo "Fail2ban SSH jail not active"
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
echo "  - Threshold: 5 attempts in 20 seconds"
echo ""
echo "Components Installed:"
echo "  - RSyslog: SSH event logging"
echo "  - Fail2ban: Brute force detection and alerting"
echo "  - Auditd: System-level SSH monitoring"
echo "  - PAM: Authentication event hooks"
echo ""
echo "Useful Commands:"
echo "  - View connections: tail -f /var/log/ssh-monitor/ssh-connections.log"
echo "  - View alerts: tail -f /var/log/ssh-monitor/alerts.log"
echo "  - Fail2ban status: fail2ban-client status sshd"
echo "  - Audit logs: ausearch -k ssh_daemon"
echo "  - Unban IP: fail2ban-client set sshd unbanip <IP>"
echo ""

if [ "$services_ok" = true ]; then
    echo "All critical services running correctly"
    exit 0
else
    echo "Some critical services need attention"
    exit 1
fi
