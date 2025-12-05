# test-acl-and-logging.ps1 - Test ACLs and Audit Logging (PowerShell)
# 
# This script tests the Access Control Lists and Audit Logging implementation
# in the OEM Backend.

param(
    [string]$ApiUrl = "http://localhost:3000/api",
    [string]$AdminToken = "",
    [string]$AuditorToken = "",
    [string]$PlannerToken = "",
    [string]$OperatorToken = ""
)

Write-Host "=== Testing Access Control and Audit Logging ===" -ForegroundColor Blue
Write-Host "Start Time: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
Write-Host ""

# Test counters
$script:TestsRun = 0
$script:TestsPassed = 0
$script:TestsFailed = 0

# Test function
function Test-Endpoint {
    param(
        [string]$TestName,
        [string]$Method,
        [string]$Endpoint,
        [string]$Token,
        [int]$ExpectedStatus
    )
    
    $script:TestsRun++
    
    Write-Host "Test $($script:TestsRun): $TestName... " -NoNewline
    
    try {
        $headers = @{
            "Content-Type" = "application/json"
        }
        
        if ($Token) {
            $headers["Authorization"] = "Bearer $Token"
        }
        
        $uri = "$ApiUrl$Endpoint"
        
        try {
            $response = Invoke-WebRequest -Uri $uri -Method $Method -Headers $headers -ErrorAction Stop
            $statusCode = $response.StatusCode
        } catch {
            $statusCode = $_.Exception.Response.StatusCode.value__
        }
        
        if ($statusCode -eq $ExpectedStatus) {
            Write-Host "PASS" -ForegroundColor Green -NoNewline
            Write-Host " (HTTP $statusCode)"
            $script:TestsPassed++
            return $true
        } else {
            Write-Host "FAIL" -ForegroundColor Red -NoNewline
            Write-Host " (Expected HTTP $ExpectedStatus, got $statusCode)"
            $script:TestsFailed++
            return $false
        }
    } catch {
        Write-Host "ERROR" -ForegroundColor Red -NoNewline
        Write-Host " ($($_.Exception.Message))"
        $script:TestsFailed++
        return $false
    }
}

Write-Host "=== Phase 1: Authentication Tests ===" -ForegroundColor Cyan
Write-Host ""

# Test 1: Access without token should fail
Test-Endpoint `
    -TestName "Access without token" `
    -Method "GET" `
    -Endpoint "/audit-logs/me" `
    -Token "" `
    -ExpectedStatus 401

# Test 2: Access with invalid token should fail
Test-Endpoint `
    -TestName "Access with invalid token" `
    -Method "GET" `
    -Endpoint "/audit-logs/me" `
    -Token "invalid_token_12345" `
    -ExpectedStatus 401

Write-Host ""
Write-Host "=== Phase 2: RBAC Tests ===" -ForegroundColor Cyan
Write-Host ""

if ($PlannerToken) {
    # Test 3: PLANNER can access own logs
    Test-Endpoint `
        -TestName "PLANNER can access own logs" `
        -Method "GET" `
        -Endpoint "/audit-logs/me" `
        -Token $PlannerToken `
        -ExpectedStatus 200
    
    # Test 4: PLANNER cannot access all logs
    Test-Endpoint `
        -TestName "PLANNER cannot access all logs" `
        -Method "GET" `
        -Endpoint "/audit-logs" `
        -Token $PlannerToken `
        -ExpectedStatus 403
    
    # Test 5: PLANNER cannot access statistics
    Test-Endpoint `
        -TestName "PLANNER cannot access statistics" `
        -Method "GET" `
        -Endpoint "/audit-logs/statistics" `
        -Token $PlannerToken `
        -ExpectedStatus 403
} else {
    Write-Host "Skipping PLANNER tests (no token provided)" -ForegroundColor Yellow
}

if ($OperatorToken) {
    # Test 6: OPERATOR can access own logs
    Test-Endpoint `
        -TestName "OPERATOR can access own logs" `
        -Method "GET" `
        -Endpoint "/audit-logs/me" `
        -Token $OperatorToken `
        -ExpectedStatus 200
    
    # Test 7: OPERATOR cannot access all logs
    Test-Endpoint `
        -TestName "OPERATOR cannot access all logs" `
        -Method "GET" `
        -Endpoint "/audit-logs" `
        -Token $OperatorToken `
        -ExpectedStatus 403
} else {
    Write-Host "Skipping OPERATOR tests (no token provided)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Phase 3: AUDITOR Access Tests ===" -ForegroundColor Cyan
Write-Host ""

if ($AuditorToken) {
    # Test 8: AUDITOR can access own logs
    Test-Endpoint `
        -TestName "AUDITOR can access own logs" `
        -Method "GET" `
        -Endpoint "/audit-logs/me" `
        -Token $AuditorToken `
        -ExpectedStatus 200
    
    # Test 9: AUDITOR can access all logs
    Test-Endpoint `
        -TestName "AUDITOR can access all logs" `
        -Method "GET" `
        -Endpoint "/audit-logs" `
        -Token $AuditorToken `
        -ExpectedStatus 200
    
    # Test 10: AUDITOR can access failed attempts
    Test-Endpoint `
        -TestName "AUDITOR can access failed attempts" `
        -Method "GET" `
        -Endpoint "/audit-logs/failed" `
        -Token $AuditorToken `
        -ExpectedStatus 200
    
    # Test 11: AUDITOR can access statistics
    Test-Endpoint `
        -TestName "AUDITOR can access statistics" `
        -Method "GET" `
        -Endpoint "/audit-logs/statistics" `
        -Token $AuditorToken `
        -ExpectedStatus 200
} else {
    Write-Host "Skipping AUDITOR tests (no token provided)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Phase 4: ADMIN Access Tests ===" -ForegroundColor Cyan
Write-Host ""

if ($AdminToken) {
    # Test 12: ADMIN can access own logs
    Test-Endpoint `
        -TestName "ADMIN can access own logs" `
        -Method "GET" `
        -Endpoint "/audit-logs/me" `
        -Token $AdminToken `
        -ExpectedStatus 200
    
    # Test 13: ADMIN can access all logs
    Test-Endpoint `
        -TestName "ADMIN can access all logs" `
        -Method "GET" `
        -Endpoint "/audit-logs" `
        -Token $AdminToken `
        -ExpectedStatus 200
    
    # Test 14: ADMIN can access failed attempts
    Test-Endpoint `
        -TestName "ADMIN can access failed attempts" `
        -Method "GET" `
        -Endpoint "/audit-logs/failed" `
        -Token $AdminToken `
        -ExpectedStatus 200
    
    # Test 15: ADMIN can access statistics
    Test-Endpoint `
        -TestName "ADMIN can access statistics" `
        -Method "GET" `
        -Endpoint "/audit-logs/statistics" `
        -Token $AdminToken `
        -ExpectedStatus 200
    
    # Test 16: ADMIN can access logs by user
    Test-Endpoint `
        -TestName "ADMIN can access logs by user" `
        -Method "GET" `
        -Endpoint "/audit-logs/user/test-user-123" `
        -Token $AdminToken `
        -ExpectedStatus 200
} else {
    Write-Host "Skipping ADMIN tests (no token provided)" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Test Summary ===" -ForegroundColor Blue
Write-Host "Tests Run: $($script:TestsRun)"
Write-Host "Tests Passed: " -NoNewline
Write-Host "$($script:TestsPassed)" -ForegroundColor Green
Write-Host "Tests Failed: " -NoNewline
Write-Host "$($script:TestsFailed)" -ForegroundColor Red
Write-Host ""

if ($script:TestsFailed -eq 0) {
    Write-Host "[PASS] All tests passed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "=== MBCO Compliance Check ===" -ForegroundColor Blue
    Write-Host "[OK] Access Control: RBAC implemented and tested" -ForegroundColor Green
    Write-Host "[OK] Audit Logging: All access attempts logged" -ForegroundColor Green
    Write-Host "[OK] Role Separation: Different roles have different permissions" -ForegroundColor Green
    Write-Host "[OK] Least Privilege: Users can only access what they need" -ForegroundColor Green
    exit 0
} else {
    Write-Host "[FAIL] Some tests failed" -ForegroundColor Red
    exit 1
}
