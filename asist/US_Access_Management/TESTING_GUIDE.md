# Testing Guide - Access Management
## Port Logistics Management System

**Quick guide for testing the Access Management implementation**

---

## 🚀 Quick Start

### Prerequisites

1. **Backend Running**
   ```bash
   cd oem_backend
   npm install
   npm run dev
   ```
   Backend should be running on `http://localhost:3000`

2. **Get Test Tokens**
   You need JWT tokens for different roles:
   - ADMIN token
   - AUDITOR token
   - PLANNER token
   - OPERATOR token

---

## 🧪 Running Tests

### Windows (PowerShell)

```powershell
cd asist/US_Access_Management

.\test-acl-and-logging.ps1 `
  -ApiUrl "http://localhost:3000/api" `
  -AdminToken "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..." `
  -AuditorToken "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..." `
  -PlannerToken "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..." `
  -OperatorToken "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Linux/Mac (Bash)

```bash
cd asist/US_Access_Management
chmod +x test-acl-and-logging.sh

export API_URL="http://localhost:3000/api"
export ADMIN_TOKEN="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
export AUDITOR_TOKEN="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
export PLANNER_TOKEN="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."
export OPERATOR_TOKEN="eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9..."

./test-acl-and-logging.sh
```

---

## 📊 Expected Results

### Successful Test Output

```
=== Testing Access Control and Audit Logging ===
Start Time: 2025-12-05 14:30:00

=== Phase 1: Authentication Tests ===

Test 1: Access without token... PASS (HTTP 401)
Test 2: Access with invalid token... PASS (HTTP 401)

=== Phase 2: RBAC Tests ===

Test 3: PLANNER can access own logs... PASS (HTTP 200)
Test 4: PLANNER cannot access all logs... PASS (HTTP 403)
Test 5: PLANNER cannot access statistics... PASS (HTTP 403)
Test 6: OPERATOR can access own logs... PASS (HTTP 200)
Test 7: OPERATOR cannot access all logs... PASS (HTTP 403)

=== Phase 3: AUDITOR Access Tests ===

Test 8: AUDITOR can access own logs... PASS (HTTP 200)
Test 9: AUDITOR can access all logs... PASS (HTTP 200)
Test 10: AUDITOR can access failed attempts... PASS (HTTP 200)
Test 11: AUDITOR can access statistics... PASS (HTTP 200)

=== Phase 4: ADMIN Access Tests ===

Test 12: ADMIN can access own logs... PASS (HTTP 200)
Test 13: ADMIN can access all logs... PASS (HTTP 200)
Test 14: ADMIN can access failed attempts... PASS (HTTP 200)
Test 15: ADMIN can access statistics... PASS (HTTP 200)
Test 16: ADMIN can access logs by user... PASS (HTTP 200)

=== Test Summary ===
Tests Run: 16
Tests Passed: 16
Tests Failed: 0

✓ All tests passed!

=== MBCO Compliance Check ===
✓ Access Control: RBAC implemented and tested
✓ Audit Logging: All access attempts logged
✓ Role Separation: Different roles have different permissions
✓ Least Privilege: Users can only access what they need
```

---

## 🔍 Manual Testing

### Test 1: Get Own Audit Logs

```bash
curl -X GET http://localhost:3000/api/audit-logs/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected:** 200 OK with your audit logs

### Test 2: Get All Audit Logs (ADMIN/AUDITOR only)

```bash
curl -X GET http://localhost:3000/api/audit-logs \
  -H "Authorization: Bearer ADMIN_OR_AUDITOR_TOKEN"
```

**Expected:** 200 OK with all audit logs

### Test 3: Get Failed Attempts (ADMIN/AUDITOR only)

```bash
curl -X GET "http://localhost:3000/api/audit-logs/failed?hours=24" \
  -H "Authorization: Bearer ADMIN_OR_AUDITOR_TOKEN"
```

**Expected:** 200 OK with failed access attempts

### Test 4: Get Statistics (ADMIN/AUDITOR only)

```bash
curl -X GET "http://localhost:3000/api/audit-logs/statistics?hours=24" \
  -H "Authorization: Bearer ADMIN_OR_AUDITOR_TOKEN"
```

**Expected:** 200 OK with statistics

### Test 5: Access Denied (Wrong Role)

```bash
curl -X GET http://localhost:3000/api/audit-logs \
  -H "Authorization: Bearer PLANNER_TOKEN"
```

**Expected:** 403 Forbidden

---

## 📋 Test Checklist

### Authentication Tests
- [ ] Access without token returns 401
- [ ] Access with invalid token returns 401
- [ ] Access with valid token succeeds

### RBAC Tests
- [ ] PLANNER can access own logs
- [ ] PLANNER cannot access all logs (403)
- [ ] OPERATOR can access own logs
- [ ] OPERATOR cannot access all logs (403)
- [ ] AUDITOR can access all logs
- [ ] AUDITOR can access statistics
- [ ] ADMIN can access everything

### Audit Logging Tests
- [ ] Successful access is logged
- [ ] Failed access is logged
- [ ] Logs contain user information
- [ ] Logs contain timestamp
- [ ] Logs contain resource information
- [ ] Logs contain action and result

### GDPR Compliance Tests
- [ ] Users can access their own logs
- [ ] Logs are retained for 365 days
- [ ] Logs contain required metadata
- [ ] Access to logs is restricted by role

---

## 🐛 Troubleshooting

### Problem: "Connection refused"

**Solution:** Make sure the backend is running:
```bash
cd oem_backend
npm run dev
```

### Problem: "401 Unauthorized"

**Solution:** Check your JWT token:
- Is it valid?
- Has it expired?
- Is it properly formatted?

### Problem: "403 Forbidden"

**Solution:** Check your role:
- Does your token have the required role?
- Are you trying to access an endpoint restricted to ADMIN/AUDITOR?

### Problem: "No audit logs found"

**Solution:** Generate some activity first:
- Make some API requests
- Try to access protected endpoints
- Wait a few seconds for logs to be written

---

## 📊 Verifying Audit Logs in Database

### Connect to MongoDB

```bash
mongo
use oem_backend
```

### Query Audit Logs

```javascript
// Get recent logs
db.audit_logs.find().sort({timestamp: -1}).limit(10).pretty()

// Count logs by event type
db.audit_logs.aggregate([
  { $group: { _id: "$eventType", count: { $sum: 1 } } }
])

// Find failed attempts
db.audit_logs.find({ result: "failure" }).pretty()

// Find logs for specific user
db.audit_logs.find({ userId: "user_123" }).pretty()
```

---

## ✅ Success Criteria

The implementation is successful if:

1. ✅ All automated tests pass
2. ✅ Different roles have different permissions
3. ✅ All access attempts are logged
4. ✅ Failed attempts are logged with reasons
5. ✅ Logs contain required metadata
6. ✅ ADMIN and AUDITOR can query logs
7. ✅ Regular users can only see their own logs
8. ✅ No errors in application logs

---

## 📝 Documenting Results

After running tests, document the results in:
- `docs/Security_Review_Report.md`

Include:
- Test execution date
- Number of tests passed/failed
- Any issues found
- Screenshots of successful tests
- Compliance validation

---

**Happy Testing!** 🚀

If you encounter any issues, check the backend logs for detailed error messages.
