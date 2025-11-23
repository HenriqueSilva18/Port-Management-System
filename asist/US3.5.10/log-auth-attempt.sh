#!/bin/bash
#
# Log authentication attempts
# Place in: /usr/local/bin/log-auth-attempt.sh
# Called by PAM to log all authentication attempts
#

# Get details from PAM environment
USER="${PAM_USER:-unknown}"
RHOST="${PAM_RHOST:-local}"
SERVICE="${PAM_SERVICE:-unknown}"
TYPE="${PAM_TYPE:-unknown}"
TIMESTAMP=$(date '+%Y-%m-%d %H:%M:%S')

# Log file
LOG_FILE="/var/log/ssh-monitor/auth-attempts.log"

# Ensure log directory exists
mkdir -p "$(dirname "$LOG_FILE")"

# Determine status based on PAM_TYPE
if [ "$TYPE" = "auth" ]; then
    STATUS="ATTEMPT"
elif [ "$TYPE" = "open_session" ]; then
    STATUS="SUCCESS"
else
    STATUS="$TYPE"
fi

# Log the attempt
echo "${TIMESTAMP} | IP: ${RHOST} | User: ${USER} | Service: ${SERVICE} | Status: ${STATUS}" >> "$LOG_FILE"

exit 0
