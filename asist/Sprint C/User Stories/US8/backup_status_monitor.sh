#!/bin/bash
# ====================================================
# Database Backup Status Monito
# ====================================================

set -euo pipefail

# --- Variables ---
BACKUP_LOG="/var/log/db_backup.log"
ALERT_FLAG="/var/backups/backup_failure_alert"
TODAY=$(date +%Y-%m-%d)
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")

# --- Logging Function ---
log_to_syslog() {
    local level="$1"
    local message="$2"
    
    # Map levels to syslog priorities
    case "$level" in
        "CRITICAL") logger -p daemon.crit -t "backup_monitor" "$message" ;;
        "ERROR")    logger -p daemon.err -t "backup_monitor" "$message" ;;
        "INFO")     logger -p daemon.info -t "backup_monitor" "$message" ;;
        *)          logger -p daemon.notice -t "backup_monitor" "$message" ;;
    esac
}

# --- Main Logic ---
log_to_syslog "INFO" "Starting backup status check for $TODAY"

# Ensure alert directory exists
mkdir -p "$(dirname "$ALERT_FLAG")"

# Check if backup log exists
if [[ ! -f "$BACKUP_LOG" ]]; then
    log_to_syslog "ERROR" "Backup log file not found: $BACKUP_LOG"
    exit 1
fi

# Check if today's backup had any errors
if grep -q "\[$TODAY.*\] \[ERROR\]" "$BACKUP_LOG"; then
    # Critical failure detected - create alert flag
    {
        echo "BACKUP_FAILURE_DATE=$TODAY"
        echo "ALERT_CREATED=$TIMESTAMP"
        echo "FAILURE_DETAILS:"
        grep "\[$TODAY.*\] \[ERROR\]" "$BACKUP_LOG"
    } > "$ALERT_FLAG"
    
    # Set appropriate permissions (readable by administrators)
    chmod 644 "$ALERT_FLAG"
    
    # Count number of errors
    ERROR_COUNT=$(grep -c "\[$TODAY.*\] \[ERROR\]" "$BACKUP_LOG")
    
    # Log to syslog for system administrators
    log_to_syslog "CRITICAL" "Database backup failure detected on $TODAY ($ERROR_COUNT errors)"
    
    echo "CRITICAL: Backup failure detected. Alert flag created at $ALERT_FLAG"
    exit 1
else
    # Today's backup was successful - clear any existing alert
    if [[ -f "$ALERT_FLAG" ]]; then
        # Get the failure date from the alert flag before removing it
        FAILURE_DATE=$(grep "BACKUP_FAILURE_DATE=" "$ALERT_FLAG" | cut -d'=' -f2)
        
        rm -f "$ALERT_FLAG"
        log_to_syslog "INFO" "Backup failure alert cleared - successful backup on $TODAY (previous failure: $FAILURE_DATE)"
        
        echo "INFO: Previous backup failure alert cleared. Backup successful on $TODAY"
    else
        log_to_syslog "INFO" "Backup completed successfully on $TODAY - no alerts"
        echo "INFO: Backup completed successfully on $TODAY"
    fi
    
    exit 0
fi