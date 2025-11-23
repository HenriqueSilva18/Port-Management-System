#!/bin/bash
#
# Quick test of the aggregate monitor logic
#

echo "Testing aggregate monitor login counting logic..."
echo ""

TIME_WINDOW=20
current_time=$(date +%s)
cutoff_time=$((current_time - TIME_WINDOW))

echo "Current time: $(date)"
echo "Cutoff time: $(date -d @$cutoff_time)"
echo "Time window: $TIME_WINDOW seconds"
echo ""

login_count=0

# Get recent successful logins
echo "Checking auth.log for recent logins..."
while IFS= read -r line; do
    # Extract timestamp from log line (format: Nov 23 15:44:03)
    log_month=$(echo "$line" | awk '{print $1}')
    log_day=$(echo "$line" | awk '{print $2}')
    log_time=$(echo "$line" | awk '{print $3}')
    
    # Convert to epoch time
    current_year=$(date +%Y)
    log_timestamp=$(date -d "$current_year-$log_month-$log_day $log_time" +%s 2>/dev/null)
    
    # If conversion failed, skip this line
    if [ -z "$log_timestamp" ]; then
        continue
    fi
    
    # Check if within time window
    if [ "$log_timestamp" -ge "$cutoff_time" ]; then
        ((login_count++))
        echo "  ✓ Login at $(date -d @$log_timestamp '+%Y-%m-%d %H:%M:%S')"
    fi
done < <(grep -E "Accepted (password|publickey)" /var/log/auth.log 2>/dev/null | tail -n 50)

echo ""
echo "Total logins in last $TIME_WINDOW seconds: $login_count"
echo ""

if [ "$login_count" -ge 5 ]; then
    echo "⚠ ALERT: Threshold exceeded ($login_count >= 5)"
else
    echo "✓ No alert (threshold: 5)"
fi
