#!/bin/bash
#
# PAM notification script for SSH logins
# Place in: /usr/local/bin/pam-ssh-notify.sh
# Called by PAM on successful SSH login
#
# This script logs successful SSH connections and can trigger additional actions

# Get connection details from PAM environment
USER="${PAM_USER:-unknown}"
RHOST="${PAM_RHOST:-unknown}"
SERVICE="${PAM_SERVICE:-unknown}"
TTY="${PAM_TTY:-unknown}"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

# Log file
LOG_FILE="/var/log/ssh-monitor/ssh-connections.log"

# Ensure log directory exists
mkdir -p "$(dirname "$LOG_FILE")"

# Log the successful connection
echo "${TIMESTAMP} | IP: ${RHOST} | User: ${USER} | Status: SUCCESS | Service: ${SERVICE} | TTY: ${TTY}" >> "$LOG_FILE"

# Optional: Send notification for root logins
if [ "$USER" = "root" ]; then
    echo "WARNING: Root login from ${RHOST} at ${TIMESTAMP}" | wall
    
    # Send email alert for root logins
    if command -v mail &> /dev/null; then
        echo "Root SSH login detected:
        
User: ${USER}
IP: ${RHOST}
Time: ${TIMESTAMP}
TTY: ${TTY}

This is an automated security notification." | mail -s "Root SSH Login Alert - $(hostname)" admin@piraeusport.local
    fi
fi

exit 0
