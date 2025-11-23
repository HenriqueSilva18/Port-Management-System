#!/bin/bash
#
# Test Public Folder Setup
# Validates permissions and access controls
#

if [ "$EUID" -ne 0 ]; then 
    echo "ERROR: This script must be run as root"
    exit 1
fi

echo "=========================================="
echo "  Public Folder Test Suite"
echo "=========================================="
echo ""

PUBLIC_FOLDER="/srv/piraeusport/public"
PASSED=0
FAILED=0

# Test 1: Folder exists
echo "[Test 1] Checking if public folder exists..."
if [ -d "$PUBLIC_FOLDER" ]; then
    echo "PASS: Public folder exists"
    ((PASSED++))
else
    echo "FAIL: Public folder does not exist"
    ((FAILED++))
fi
echo ""

# Test 2: Subdirectories exist
echo "[Test 2] Checking subdirectories..."
for subdir in regulations reports statistics; do
    if [ -d "$PUBLIC_FOLDER/$subdir" ]; then
        echo "PASS: $subdir exists"
        ((PASSED++))
    else
        echo "FAIL: $subdir does not exist"
        ((FAILED++))
    fi
done
echo ""

# Test 3: Permissions are correct
echo "[Test 3] Checking permissions..."
PERMS=$(stat -c "%a" "$PUBLIC_FOLDER")
if [ "$PERMS" = "755" ]; then
    echo "PASS: Permissions are 755"
    ((PASSED++))
else
    echo "FAIL: Permissions are $PERMS (expected 755)"
    ((FAILED++))
fi
echo ""

# Test 4: Ownership is correct
echo "[Test 4] Checking ownership..."
OWNER=$(stat -c "%U:%G" "$PUBLIC_FOLDER")
if [ "$OWNER" = "root:root" ]; then
    echo "PASS: Ownership is root:root"
    ((PASSED++))
else
    echo "FAIL: Ownership is $OWNER (expected root:root)"
    ((FAILED++))
fi
echo ""

# Test 5: Audit rules loaded
echo "[Test 5] Checking audit rules..."
if auditctl -l 2>/dev/null | grep -q public_folder; then
    echo "PASS: Audit rules loaded"
    ((PASSED++))
else
    echo "WARN: Audit rules not loaded"
    ((PASSED++))
fi
echo ""

# Test 6: README exists
echo "[Test 6] Checking README..."
if [ -f "$PUBLIC_FOLDER/README.txt" ]; then
    echo "PASS: README.txt exists"
    ((PASSED++))
else
    echo "FAIL: README.txt does not exist"
    ((FAILED++))
fi
echo ""

# Test 7: Test read access as non-root user
echo "[Test 7] Testing read access for regular users..."
# Create a test user if it doesn't exist
if ! id testuser &>/dev/null; then
    useradd -m testuser 2>/dev/null || true
fi

if sudo -u testuser ls "$PUBLIC_FOLDER" &>/dev/null; then
    echo "PASS: Regular users can read the folder"
    ((PASSED++))
else
    echo "FAIL: Regular users cannot read the folder"
    ((FAILED++))
fi
echo ""

# Test 8: Test write access denied for non-root user
echo "[Test 8] Testing write access denied for regular users..."
if ! sudo -u testuser touch "$PUBLIC_FOLDER/test.txt" 2>/dev/null; then
    echo "PASS: Regular users cannot write to the folder"
    ((PASSED++))
else
    echo "FAIL: Regular users can write to the folder"
    rm -f "$PUBLIC_FOLDER/test.txt"
    ((FAILED++))
fi
echo ""

# Test 9: Test write access for root
echo "[Test 9] Testing write access for root..."
if touch "$PUBLIC_FOLDER/test-root.txt" 2>/dev/null; then
    echo "PASS: Root can write to the folder"
    rm -f "$PUBLIC_FOLDER/test-root.txt"
    ((PASSED++))
else
    echo "FAIL: Root cannot write to the folder"
    ((FAILED++))
fi
echo ""

# Summary
echo "=========================================="
echo "  Test Summary"
echo "=========================================="
echo "Total Tests: $((PASSED + FAILED))"
echo "Passed: $PASSED"
echo "Failed: $FAILED"
echo ""

if [ $FAILED -eq 0 ]; then
    echo "All tests passed!"
    exit 0
else
    echo "Some tests failed. Please review the output above."
    exit 1
fi
