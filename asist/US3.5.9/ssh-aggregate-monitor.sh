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
    # Parse auth.log for successful logins
    login_count=$(grep "Accepted password\|Accepted publickey" /var/log/auth.log 2>/dev/null | \
        awk -v cutoff="$cutoff_time" '
        {
            # Parse timestamp from log line
            month_map["Jan"]=1; month_map["Feb"]=2; month_map["Mar"]=3;
            month_map["Apr"]=4; month_map["May"]=5; month_map["Jun"]=6;
            month_map["Jul"]=7; month_map["Aug"]=8; month_map["Sep"]=9;
            month_map["Oct"]=10; month_map["Nov"]=11; month_map["Dec"]=12;
            
            month = month_map[$1]
            day = $2
            split($3, time_parts, ":")
            hour = time_parts[1]
            minute = time_parts[2]
            second = time_parts[3]
            
            # Get current year
            cmd = "date +%Y"
            cmd | getline year
            close(cmd)
            
            # Convert to epoch
            timestamp_str = sprintf("%04d-%02d-%02d %02d:%02d:%02d", year, month, day, hour, minute, second)
            cmd2 = "date -d \"" timestamp_str "\" +%s 2>/dev/null"
            cmd2 | getline log_time
            close(cmd2)
            
            if (log_time >= cutoff) {
                print $0
            }
        }' | wc -l)
    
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
