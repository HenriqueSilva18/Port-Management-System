#!/bin/bash
#
# SSH Aggregate Connection Monitor
# Monitors TOTAL SSH logins from ALL users in last 20 seconds
# Sends alert when threshold exceeded
#

# Configuration
THRESHOLD=5
TIME_WINDOW=20  # seconds
LOG_FILE="/var/log/ssh-monitor/ssh-connections.log"
ALERT_LOG="/var/log/ssh-monitor/alerts.log"
ADMIN_EMAIL="emailappsenderservice@gmail.com"
CHECK_INTERVAL=5  # Check every 5 seconds

# Create log directory if needed
mkdir -p /var/log/ssh-monitor
touch "$LOG_FILE" "$ALERT_LOG"

echo "Starting SSH aggregate monitor..."
echo "Threshold: $THRESHOLD logins in $TIME_WINDOW seconds"
echo "Checking every $CHECK_INTERVAL seconds"
echo ""

# Track last alert time to avoid spam
last_alert_time=0
alert_cooldown=60  # Don't send alerts more than once per minute

while true; do
    current_time=$(date +%s)
    cutoff_time=$((current_time - TIME_WINDOW))
    
    # Count successful SSH logins in the last TIME_WINDOW seconds
    # Use a simpler approach: count lines from auth.log with timestamps in range
    login_count=0
    
    # Get recent successful logins
    while IFS= read -r line; do
        # Extract timestamp from log line (format: Nov 23 15:44:03)
        log_month=$(echo "$line" | awk '{print $1}')
        log_day=$(echo "$line" | awk '{print $2}')
        log_time=$(echo "$line" | awk '{print $3}')
        
        # Convert to epoch time using proper date format
        current_year=$(date +%Y)
        log_timestamp=$(date -d "$log_month $log_day $current_year $log_time" +%s 2>/dev/null)
        
        # If conversion failed, skip this line
        if [ -z "$log_timestamp" ]; then
            continue
        fi
        
        # Check if within time window
        if [ "$log_timestamp" -ge "$cutoff_time" ]; then
            ((login_count++))
        fi
    done < <(grep -E "Accepted (password|publickey)" /var/log/auth.log 2>/dev/null | tail -n 100)
    
    # Log current count
    timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo "$timestamp | Logins in last ${TIME_WINDOW}s: $login_count" >> "$LOG_FILE"
    
    # Check if threshold exceeded
    if [ "$login_count" -ge "$THRESHOLD" ]; then
        # Check cooldown
        time_since_last_alert=$((current_time - last_alert_time))
        
        if [ "$time_since_last_alert" -ge "$alert_cooldown" ]; then
            echo "$timestamp | ALERT: $login_count SSH logins detected in last ${TIME_WINDOW} seconds (threshold: $THRESHOLD)" | tee -a "$ALERT_LOG"
            
            # Send wall message to all logged-in users
            echo "SECURITY ALERT: $login_count SSH logins detected in last ${TIME_WINDOW} seconds!" | wall
            
            # Send email alert
            {
                echo "Subject: SSH Connection Alert - Multiple Logins Detected"
                echo "From: root@$(hostname -f)"
                echo "To: $ADMIN_EMAIL"
                echo ""
                echo "SECURITY ALERT: High SSH Login Activity"
                echo ""
                echo "Total Logins: $login_count"
                echo "Time Window: $TIME_WINDOW seconds"
                echo "Threshold: $THRESHOLD logins"
                echo "Time: $timestamp"
                echo "Hostname: $(hostname -f)"
                echo ""
                echo "Recent login details:"
                grep "Accepted password\|Accepted publickey" /var/log/auth.log | tail -n "$login_count"
                echo ""
            } | /usr/sbin/sendmail -t
            
            last_alert_time=$current_time
            echo "Alert sent to admin and logged-in users"
        else
            echo "$timestamp | Alert suppressed (cooldown: ${alert_cooldown}s)" >> "$ALERT_LOG"
        fi
    fi
    
    sleep "$CHECK_INTERVAL"
done
