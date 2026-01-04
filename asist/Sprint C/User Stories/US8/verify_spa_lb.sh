#!/bin/bash
# ====================================================
# Verify SPA Load Balancing (Nginx Cluster)
# ====================================================

URL="http://vsgate-s1.dei.isep.ipp.pt"
ITERATIONS=20

echo "Testing Nginx Cluster at $URL..."
echo "Sending $ITERATIONS requests..."

declare -A PORTS

for i in $(seq 1 $ITERATIONS); do
    # Extract X-Backend-Port header
    PORT=$(curl -sI --connect-timeout 2 "$URL" | grep -i "X-Backend-Port" | awk '{print $2}' | tr -d '\r')
    
    if [ -n "$PORT" ]; then
        PORTS["$PORT"]=$((PORTS["$PORT"]+1))
        echo "Request $i: Served by node on port $PORT"
    else
        LB_HEADER=$(curl -sI --connect-timeout 2 "$URL" | grep -i "X-Load-Balancer" | awk '{print $2}' | tr -d '\r')
        if [ -n "$LB_HEADER" ]; then
             echo "Request $i: Served by Load Balancer (header missing on backend?)"
        else
             echo "Request $i: Request Failed or timed out"
        fi
    fi
done

echo ""
echo "Summary of traffic distribution:"
for key in "${!PORTS[@]}"; do
    echo "Port $key: ${PORTS[$key]} requests"
done

UNIQUE_COUNT=${#PORTS[@]}
echo "Total unique backend ports hit: $UNIQUE_COUNT"

if [ "$UNIQUE_COUNT" -gt 1 ]; then
    echo "SUCCESS: Traffic is being distributed across multiple ports."
else
    echo "WARNING: Traffic observed on only $UNIQUE_COUNT port(s). Load balancing might be uneven or failover active."
fi
