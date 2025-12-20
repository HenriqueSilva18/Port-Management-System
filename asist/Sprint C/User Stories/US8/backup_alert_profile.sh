#!/bin/bash
# ====================================================
# Database Backup Login Alert - US8
# Shows critical backup failure alerts during administrator login
# Location: /etc/profile.d/backup_alert.sh
# ====================================================

# Only show alerts to administrators (root and sudo users)
if [[ "$EUID" -eq 0 ]] || groups "$USER" 2>/dev/null | grep -q sudo; then
    
    ALERT_FLAG="/var/backups/backup_failure_alert"
    
    if [[ -f "$ALERT_FLAG" ]]; then
        echo ""
        echo "==============================================="
        echo "           CRITICAL ALERT"
        echo "       DATABASE BACKUP FAILURE"
        echo "==============================================="
        
        # Read failure details from flag file
        if source "$ALERT_FLAG" 2>/dev/null; then
            echo "Failure Date: ${BACKUP_FAILURE_DATE:-Unknown}"
            echo "Alert Created: ${ALERT_CREATED:-Unknown}"
        else
            echo "Alert file corrupted - check manually"
        fi
        
        echo ""
        echo "Immediate Actions Required:"
        echo "• Check backup logs: tail -20 /var/log/db_backup.log"
        echo "• View system logs: journalctl -t backup_monitor -n 10"
        echo "• Check disk space: df -h /var/backups"
        echo "• Verify database connectivity to vsgate-s1.dei.isep.ipp.pt"
        echo ""
        echo "This alert will clear automatically after the next"
        echo "successful backup (scheduled daily at 03:00)"
        echo ""
        echo "Contact: System Administrator"
        echo "==============================================="
        echo ""
        
        # Log the alert display for audit purposes
        logger -p daemon.notice -t "backup_alert" "Critical backup failure alert displayed to user: $USER"
    fi
fi