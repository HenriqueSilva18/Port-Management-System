#!/bin/bash
# ====================================================
# US8 Testing and Validation Script
# Tests backup monitoring and alert system functionality
# ====================================================

set -euo pipefail

echo "=========================================="
echo "US8 Backup Alert System - Testing Suite"
echo "=========================================="

# Test configuration
TEST_LOG="/var/log/db_backup.log"
ALERT_FLAG="/var/backups/backup_failure_alert"
TODAY=$(date +%Y-%m-%d)
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_test() {
    echo -e "${BLUE}[TEST]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[PASS]${NC} $1"
}

print_error() {
    echo -e "${RED}[FAIL]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

run_test() {
    local test_name="$1"
    local test_command="$2"
    
    print_test "Running: $test_name"
    
    if eval "$test_command"; then
        print_success "$test_name"
        ((TESTS_PASSED++))
        return 0
    else
        print_error "$test_name"
        ((TESTS_FAILED++))
        return 1
    fi
}

# ==========================================
# Test 1: Check if required files exist
# ==========================================
echo ""
echo "1. INSTALLATION VERIFICATION"
echo "----------------------------------------"

run_test "Backup status monitor exists" "[[ -f '/usr/local/bin/check_backup_status.sh' ]]"
run_test "Login alert script exists" "[[ -f '/etc/profile.d/backup_alert.sh' ]]"
run_test "Enhanced backup script exists" "[[ -f '/usr/local/bin/backup_databases.sh' ]]"
run_test "Backup log directory exists" "[[ -d '/var/log' ]]"
run_test "Alert flag directory exists" "[[ -d '/var/backups' ]]"

# ==========================================
# Test 2: Script permissions and ownership
# ==========================================
echo ""
echo "2. PERMISSIONS VERIFICATION"
echo "----------------------------------------"

run_test "Status monitor is executable" "[[ -x '/usr/local/bin/check_backup_status.sh' ]]"
run_test "Login alert has correct permissions" "[[ \$(stat -c '%a' '/etc/profile.d/backup_alert.sh') == '644' ]]"
run_test "Backup script is executable" "[[ -x '/usr/local/bin/backup_databases.sh' ]]"

# ==========================================
# Test 3: Simulate backup failure scenario
# ==========================================
echo ""
echo "3. FAILURE DETECTION TESTING"
echo "----------------------------------------"

print_test "Creating simulated backup failure..."

# Backup existing log if it exists
if [[ -f "$TEST_LOG" ]]; then
    cp "$TEST_LOG" "${TEST_LOG}.backup.$(date +%Y%m%d_%H%M%S)"
fi

# Create test log with failure entries
mkdir -p "$(dirname "$TEST_LOG")"
cat > "$TEST_LOG" << EOF
[$TODAY 03:00:15] [INFO] Starting database backup process
[$TODAY 03:00:20] [INFO] Starting MySQL backup
[$TODAY 03:00:25] [ERROR] MySQL backup failed
[$TODAY 03:00:30] [INFO] Starting MongoDB backup
[$TODAY 03:00:35] [ERROR] Failed to transfer MongoDB backup to 10.9.10.46
[$TODAY 03:00:40] [ERROR] Database backup process completed with failures
EOF

print_test "Running status monitor with simulated failures..."
if /usr/local/bin/check_backup_status.sh; then
    print_error "Status monitor should have detected failures"
    ((TESTS_FAILED++))
else
    print_success "Status monitor correctly detected failures"
    ((TESTS_PASSED++))
fi

run_test "Alert flag was created" "[[ -f '$ALERT_FLAG' ]]"

if [[ -f "$ALERT_FLAG" ]]; then
    run_test "Alert flag contains failure date" "grep -q 'BACKUP_FAILURE_DATE=$TODAY' '$ALERT_FLAG'"
    run_test "Alert flag contains error details" "grep -q 'FAILURE_DETAILS:' '$ALERT_FLAG'"
fi

# ==========================================
# Test 4: Test alert display
# ==========================================
echo ""
echo "4. ALERT DISPLAY TESTING"
echo "----------------------------------------"

print_test "Testing alert display for root user..."

# Simulate root login environment
export USER="root"
export EUID=0

# Capture alert output
ALERT_OUTPUT=$(bash /etc/profile.d/backup_alert.sh 2>/dev/null || true)

if [[ -n "$ALERT_OUTPUT" ]]; then
    print_success "Alert displayed for administrator"
    if echo "$ALERT_OUTPUT" | grep -q "CRITICAL ALERT"; then
        print_success "Alert contains critical warning"
        ((TESTS_PASSED++))
    else
        print_error "Alert missing critical warning"
        ((TESTS_FAILED++))
    fi
    
    if echo "$ALERT_OUTPUT" | grep -q "$TODAY"; then
        print_success "Alert shows correct failure date"
        ((TESTS_PASSED++))
    else
        print_error "Alert missing failure date"
        ((TESTS_FAILED++))
    fi
else
    print_error "No alert displayed for administrator"
    ((TESTS_FAILED++))
fi

# ==========================================
# Test 5: Test alert clearing
# ==========================================
echo ""
echo "5. ALERT CLEARING TESTING"
echo "----------------------------------------"

print_test "Creating simulated successful backup..."

# Create successful backup log
cat > "$TEST_LOG" << EOF
[$TODAY 03:00:15] [INFO] Starting database backup process
[$TODAY 03:00:20] [INFO] Starting MySQL backup
[$TODAY 03:00:25] [SUCCESS] MySQL backup created: piraeusport_$TODAY.sql
[$TODAY 03:00:30] [SUCCESS] MySQL backup transferred to 10.9.10.46
[$TODAY 03:00:35] [INFO] Starting MongoDB backup
[$TODAY 03:00:40] [SUCCESS] MongoDB backup created: oem-db_$TODAY.gz
[$TODAY 03:00:45] [SUCCESS] MongoDB backup transferred to 10.9.10.46
[$TODAY 03:00:50] [INFO] Database backup process completed successfully
EOF

print_test "Running status monitor with successful backup..."
if /usr/local/bin/check_backup_status.sh; then
    print_success "Status monitor detected successful backup"
    ((TESTS_PASSED++))
else
    print_error "Status monitor should have succeeded"
    ((TESTS_FAILED++))
fi

run_test "Alert flag was removed" "[[ ! -f '$ALERT_FLAG' ]]"

# Test that no alert is displayed after clearing
ALERT_OUTPUT_CLEARED=$(bash /etc/profile.d/backup_alert.sh 2>/dev/null || true)
if [[ -z "$ALERT_OUTPUT_CLEARED" ]]; then
    print_success "No alert displayed after successful backup"
    ((TESTS_PASSED++))
else
    print_error "Alert still displayed after successful backup"
    ((TESTS_FAILED++))
fi

# ==========================================
# Test 6: Syslog integration
# ==========================================
echo ""
echo "6. SYSLOG INTEGRATION TESTING"
echo "----------------------------------------"

print_test "Checking syslog entries..."

# Check if logger command works
if command -v logger >/dev/null 2>&1; then
    print_success "Logger command available"
    ((TESTS_PASSED++))
    
    # Test syslog entry
    logger -p daemon.info -t "backup_test" "US8 test message"
    
    # Check if journalctl is available to verify logs
    if command -v journalctl >/dev/null 2>&1; then
        if journalctl -t backup_test --since "1 minute ago" | grep -q "US8 test message"; then
            print_success "Syslog integration working"
            ((TESTS_PASSED++))
        else
            print_warning "Could not verify syslog entry (may still be working)"
        fi
    else
        print_warning "journalctl not available - cannot verify syslog entries"
    fi
else
    print_error "Logger command not available"
    ((TESTS_FAILED++))
fi

# ==========================================
# Test 7: Cron integration
# ==========================================
echo ""
echo "7. CRON INTEGRATION TESTING"
echo "----------------------------------------"

print_test "Checking cron configuration..."

if crontab -l 2>/dev/null | grep -q "backup_databases.sh"; then
    print_success "Backup script scheduled in cron"
    ((TESTS_PASSED++))
else
    print_error "Backup script not found in cron"
    ((TESTS_FAILED++))
fi

if crontab -l 2>/dev/null | grep -q "check_backup_status.sh"; then
    print_success "Status monitor scheduled in cron"
    ((TESTS_PASSED++))
else
    print_error "Status monitor not found in cron"
    ((TESTS_FAILED++))
fi

# ==========================================
# Cleanup and Results
# ==========================================
echo ""
echo "8. CLEANUP"
echo "----------------------------------------"

print_test "Cleaning up test files..."

# Restore original log if it existed
if [[ -f "${TEST_LOG}.backup."* ]]; then
    BACKUP_FILE=$(ls -t "${TEST_LOG}.backup."* | head -n1)
    mv "$BACKUP_FILE" "$TEST_LOG"
    print_success "Original backup log restored"
else
    rm -f "$TEST_LOG"
    print_success "Test log removed"
fi

# Remove any remaining alert flags
rm -f "$ALERT_FLAG"

echo ""
echo "=========================================="
echo "TEST RESULTS SUMMARY"
echo "=========================================="
echo -e "Tests Passed: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Tests Failed: ${RED}$TESTS_FAILED${NC}"
echo -e "Total Tests: $((TESTS_PASSED + TESTS_FAILED))"

if [[ $TESTS_FAILED -eq 0 ]]; then
    echo ""
    echo -e "${GREEN}ALL TESTS PASSED!${NC}"
    echo "US8 Backup Alert System is working correctly."
    echo ""
    exit 0
else
    echo ""
    echo -e "${RED}SOME TESTS FAILED${NC}"
    exit 1
fi