#!/bin/bash
# ====================================================
# Database Backup Script
# ====================================================

set -x

# 1. Load Configuration
CONFIG_FILE="/root/.db_backup_config"
if [ -f "$CONFIG_FILE" ]; then
    source "$CONFIG_FILE"
else
    echo "Config file not found!"
    logger -p daemon.err -t "db_backup" "Configuration file not found: $CONFIG_FILE"
    exit 1
fi

# 2. Setup Variables
DATE=$(date +%Y%m%d)
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")
LOG_FILE="/var/log/db_backup.log"

# Ensure local backup directory exists
mkdir -p "$LOCAL_BACKUP_DIR"

# Helper function for logging
log_message() {
    local STATUS=$1
    local MESSAGE=$2
    
    # Log to file
    echo "[$TIMESTAMP] [$STATUS] $MESSAGE" >> "$LOG_FILE"
    
    # Log to syslog
    case "$STATUS" in
        "ERROR")   logger -p daemon.err -t "db_backup" "$MESSAGE" ;;
        "SUCCESS") logger -p daemon.info -t "db_backup" "$MESSAGE" ;;
        "INFO")    logger -p daemon.info -t "db_backup" "$MESSAGE" ;;
        *)         logger -p daemon.notice -t "db_backup" "$MESSAGE" ;;
    esac
}

# Track overall backup success
BACKUP_SUCCESS=true

log_message "INFO" "Starting database backup process"

# --- MYSQL BACKUP ---
log_message "INFO" "Starting MySQL backup"

# Define filename: dbname_yyyymmdd.sql
MYSQL_FILENAME="${MYSQL_DB_NAME}_$DATE.sql"
MYSQL_FULL_PATH="$LOCAL_BACKUP_DIR/$MYSQL_FILENAME"

# Execute MySQL Dump
mysqldump -h "$MYSQL_HOST" -P "$MYSQL_PORT" -u "$MYSQL_USER" -p"$MYSQL_PASS" $MYSQL_DB_NAME > "$MYSQL_FULL_PATH" 2>/dev/null

if [ $? -eq 0 ]; then
    log_message "SUCCESS" "MySQL backup created: $MYSQL_FILENAME"

    # Transfer to Second VM
    scp -q "$MYSQL_FULL_PATH" "$REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"
    if [ $? -eq 0 ]; then
        log_message "SUCCESS" "MySQL backup transferred to $REMOTE_HOST"
    else
        log_message "ERROR" "Failed to transfer MySQL backup to $REMOTE_HOST"
        BACKUP_SUCCESS=false
    fi
else
    log_message "ERROR" "MySQL backup failed"
    BACKUP_SUCCESS=false
fi

# --- MONGODB BACKUP ---
log_message "INFO" "Starting MongoDB backup"

MONGO_FILENAME="${MONGO_DB_NAME}_$DATE.gz"
MONGO_FULL_PATH="$LOCAL_BACKUP_DIR/$MONGO_FILENAME"

# Execute Mongo Dump
mongodump --uri="mongodb://$MONGO_USER:$MONGO_PASS@$MONGO_HOST:$MONGO_PORT/$MONGO_DB_NAME?authSource=$MONGO_AUTH_DB" --archive="$MONGO_FULL_PATH" --gzip

if [ $? -eq 0 ]; then
    log_message "SUCCESS" "MongoDB backup created: $MONGO_FILENAME"

    # Transfer to Second VM
    scp -q "$MONGO_FULL_PATH" "$REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"
    if [ $? -eq 0 ]; then
        log_message "SUCCESS" "MongoDB backup transferred to $REMOTE_HOST"
    else
        log_message "ERROR" "Failed to transfer MongoDB backup to $REMOTE_HOST"
        BACKUP_SUCCESS=false
    fi
else
    log_message "ERROR" "MongoDB backup failed"
    BACKUP_SUCCESS=false
fi

log_message "INFO" "Running backup status check and alert management"

if /usr/local/bin/check_backup_status.sh; then
    log_message "INFO" "Backup status check completed - no failures detected"
else
    log_message "ERROR" "Backup status check detected failures - alert system activated"
fi

if [ "$BACKUP_SUCCESS" = true ]; then
    log_message "INFO" "Database backup process completed successfully"
    # Clear any existing alert flag
    rm -f /var/backups/backup_failure_alert || true
    exit 0
else
    log_message "ERROR" "Database backup process completed with failures"
    # Create alert flag for login alert
    if [ ! -f /var/backups/backup_failure_alert ]; then
      echo "BACKUP_FAILURE_DATE=$(date +%Y-%m-%d)" > /var/backups/backup_failure_alert
      echo "ALERT_CREATED=$(date '+%Y-%m-%d %H:%M:%S')" >> /var/backups/backup_failure_alert
    fi
    exit 1
fi