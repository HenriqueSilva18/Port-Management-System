#!/bin/bash
#
# Test script for password policy and login controls
# Validates PAM configuration and password requirements
#

echo "=========================================="
echo "  Password Policy & Login Control Tests"
echo "=========================================="
echo ""

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    echo "WARNING: Some tests require root privileges"
    echo "Run with: sudo $0"
    echo ""
fi

# Test 1: Check PAM modules installed
echo "[Test 1] Checking PAM modules..."
modules_ok=true
for module in pam_pwquality.so pam_faillock.so pam_faildelay.so pam_unix.so; do
    # Check multiple possible locations
    if [ -f "/lib/security/$module" ] || \
       [ -f "/lib64/security/$module" ] || \
       [ -f "/usr/lib/security/$module" ] || \
       [ -f "/usr/lib64/security/$module" ] || \
       [ -f "/lib/x86_64-linux-gnu/security/$module" ] || \
       find /lib* /usr/lib* -name "$module" 2>/dev/null | grep -q "$module"; then
        echo "$module installed"
    else
        echo "$module NOT found"
        modules_ok=false
    fi
done
echo ""

# Test 2: Check password quality configuration
echo "[Test 2] Checking password quality configuration..."
if [ -f /etc/security/pwquality.conf ]; then
    echo "pwquality.conf exists"
    
    # Check specific requirements
    grep -q "minlen = 12" /etc/security/pwquality.conf && echo "  Minimum length: 12" || echo "  Minimum length not set"
    grep -q "dcredit = -1" /etc/security/pwquality.conf && echo "  Digit required" || echo "  Digit not required"
    grep -q "ucredit = -1" /etc/security/pwquality.conf && echo "  Uppercase required" || echo "  Uppercase not required"
    grep -q "lcredit = -1" /etc/security/pwquality.conf && echo "  Lowercase required" || echo "  Lowercase not required"
    grep -q "ocredit = -1" /etc/security/pwquality.conf && echo "  Special char required" || echo "  Special char not required"
else
    echo "pwquality.conf NOT found"
fi
echo ""

# Test 3: Check faillock configuration
echo "[Test 3] Checking account lockout configuration..."
if grep -r "pam_faillock.so" /etc/pam.d/ 2>/dev/null | grep -q "deny=5"; then
    echo "Faillock configured (5 attempts)"
    grep -r "pam_faillock.so.*deny=5" /etc/pam.d/ 2>/dev/null | head -n 1
else
    echo "Faillock not properly configured"
fi
echo ""

# Test 4: Check faildelay configuration
echo "[Test 4] Checking login delay configuration..."
if grep -r "pam_faildelay.so" /etc/pam.d/ 2>/dev/null | grep -q "delay=10000000"; then
    echo "Faildelay configured (10 seconds)"
    grep -r "pam_faildelay.so.*delay" /etc/pam.d/ 2>/dev/null | head -n 1
else
    echo "Faildelay not properly configured"
fi
echo ""

# Test 5: Check for locked accounts
echo "[Test 5] Checking for locked accounts..."
if command -v faillock &> /dev/null; then
    echo "Current locked accounts:"
    faillock | grep -A 5 "^[a-zA-Z]" || echo "No accounts currently locked"
else
    echo "faillock command not available"
fi
echo ""

# Test 6: Test password strength (interactive)
echo "[Test 6] Password strength testing..."
echo "Testing various password patterns with pwscore:"
echo ""

test_passwords=(
    "weak:password"
    "weak:12345678"
    "weak:abcdefghijkl"
    "medium:Password123"
    "strong:MyP@ssw0rd2024!"
    "strong:Tr0ub4dor&3Ext"
)

if command -v pwscore &> /dev/null; then
    for test in "${test_passwords[@]}"; do
        strength="${test%%:*}"
        password="${test#*:}"
        score=$(echo "$password" | pwscore 2>/dev/null || echo "0")
        
        if [ "$score" -ge 60 ]; then
            status="PASS"
        else
            status="FAIL"
        fi
        
        printf "  %-20s Score: %3d  %s\n" "$password" "$score" "$status"
    done
else
    echo "pwscore not available, install libpwquality-tools"
fi
echo ""

# Test 7: Check authentication logs
echo "[Test 7] Recent authentication attempts..."
if [ -f /var/log/ssh-monitor/auth-attempts.log ]; then
    echo "Last 10 authentication attempts:"
    tail -n 10 /var/log/ssh-monitor/auth-attempts.log || echo "No attempts logged yet"
else
    echo "Auth attempts log not found"
fi
echo ""

# Test 8: Check PAM configuration files
echo "[Test 8] Checking PAM configuration files..."
pam_files=("/etc/pam.d/common-auth" "/etc/pam.d/common-password" "/etc/pam.d/sshd" "/etc/pam.d/system-auth" "/etc/pam.d/password-auth")
for file in "${pam_files[@]}"; do
    if [ -f "$file" ]; then
        echo "$file exists"
    fi
done
echo ""

# Test 9: Simulate failed login
echo "[Test 9] Simulate failed login test..."

# Use testuser as default test account
test_user="testuser"

# Create test user if it doesn't exist
if ! id "$test_user" &>/dev/null; then
    echo "Creating test user: $test_user"
    useradd -m "$test_user" 2>/dev/null || true
    echo "$test_user:testpassword123" | chpasswd 2>/dev/null || true
fi

# Check if password auth is enabled
if grep -q "^PasswordAuthentication no" /etc/ssh/sshd_config 2>/dev/null; then
    echo "WARNING: Password authentication disabled in SSH"
    echo "Skipping lockout test"
else
    echo ""
    echo "Testing lockout for user: $test_user"
    echo "Attempting 6 failed logins (should lock after 5)"
    echo ""
    
    for i in {1..6}; do
        echo "Attempt $i/6..."
        start_time=$(date +%s)
        
        # Attempt SSH with wrong password
        sshpass -p "wrongpassword" ssh -o ConnectTimeout=5 -o StrictHostKeyChecking=no -o PreferredAuthentications=password "$test_user@localhost" exit 2>&1 | head -n 1 || true
        
        end_time=$(date +%s)
        elapsed=$((end_time - start_time))
        
        if [ $i -gt 1 ] && [ $elapsed -ge 8 ]; then
            echo "  Delay enforced: ${elapsed}s"
        fi
        
        sleep 1
    done
    
    echo ""
    echo "Checking lockout status:"
    if faillock --user "$test_user" 2>/dev/null | grep -q "When"; then
        echo "SUCCESS: User $test_user is locked out"
        faillock --user "$test_user" | head -n 10
    else
        echo "WARNING: No lockout detected (may require different auth method)"
    fi
    
    echo ""
    echo "Unlocking test account..."
    faillock --user "$test_user" --reset 2>/dev/null
    echo "Test account unlocked"
fi
echo ""

# Display policy summary
echo "Policy Summary..."
echo ""
echo "Password Requirements:"
echo "  • Minimum length: 12 characters"
echo "  • Must contain: uppercase, lowercase, digit, special char"
echo "  • Cannot contain: username, dictionary words"
echo ""
echo "Login Controls:"
echo "  • Failed attempt delay: 10 seconds (except root)"
echo "  • Lockout threshold: 5 failed attempts"
echo "  • Lockout duration: Infinite (manual unlock required)"
echo "  • Root exemption: Yes"
echo ""

echo "=========================================="
echo "  Test Complete"
echo "=========================================="
echo ""
echo "Useful Commands:"
echo "  - View all locked accounts: faillock"
echo "  - View specific user: faillock --user <username>"
echo "  - Unlock account: faillock --user <username> --reset"
echo "  - Test password strength: echo 'password' | pwscore"
echo "  - View auth log: tail -f /var/log/auth.log"
echo "  - View custom log: tail -f /var/log/ssh-monitor/auth-attempts.log"
echo ""
