#!/bin/bash
# ====================================================
# US8 Installation Script
# Installs backup monitoring and alert system
# ====================================================

set -euo pipefail

echo "=========================================="
echo "Installing US8 Backup Alert System"
echo "=========================================="

# Check if running as root
if [[ $EUID -ne 0 ]]; then
   echo "This script must be run as root" 
   exit 1
fi

# 1. Copy backup status monitor script
echo "Installing backup status monitor..."
cp backup_status_monitor.sh /usr/local/bin/check_backup_status.sh
chmod 755 /usr/local/bin/check_backup_status.sh
chown root:root /usr/local/bin/check_backup_status.sh

# 2. Install login alert script
echo "Installing login alert system..."
cp backup_alert_profile.sh /etc/profile.d/backup_alert.sh
chmod 644 /etc/profile.d/backup_alert.sh
chown root:root /etc/profile.d/backup_alert.sh

# 3. Create backup directories
echo "Creating backup directories..."
mkdir -p /var/backups
chmod 755 /var/backups

# 4. Update existing backup script (if it exists)
if [[ -f "/usr/local/bin/backup_databases.sh" ]]; then
    echo "Backing up existing backup script..."
    cp /usr/local/bin/backup_databases.sh /usr/local/bin/backup_databases.sh.backup.$(date +%Y%m%d)
    
    echo "Installing enhanced backup script..."
    cp enhanced_backup_databases.sh /usr/local/bin/backup_databases.sh
    chmod 755 /usr/local/bin/backup_databases.sh
    chown root:root /usr/local/bin/backup_databases.sh
else
    echo "Warning: Original backup script not found at /usr/local/bin/backup_databases.sh"
    echo "Please manually integrate the enhanced version or copy it to the correct location."
fi

# 5. Update cron jobs
echo "Updating cron schedule..."

# Remove any existing backup cron jobs to avoid duplicates
crontab -l 2>/dev/null | grep -v "backup_databases.sh" | grep -v "cleanup_backups.sh" | grep -v "check_backup_status.sh" > /tmp/new_crontab || true

# Add updated cron jobs
cat >> /tmp/new_crontab << 'EOF'

# Database Backup System (US6 + US8)
0 3 * * * /usr/local/bin/backup_databases.sh
0 4 * * * /usr/local/bin/cleanup_backups.sh
30 4 * * * /usr/local/bin/check_backup_status.sh

EOF

# Install new crontab
crontab /tmp/new_crontab
rm /tmp/new_crontab

echo ""
echo "=========================================="
echo "US8 Installation Complete!"
echo "=========================================="
echo ""