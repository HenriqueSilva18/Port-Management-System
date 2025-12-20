# Access Control Lists (ACLs) Configuration
## Sub-issue #576 - Port Logistics Management System

**Date:** December 5, 2025  
**Status:** ⏳ Pending Implementation  
**Environment:** Staging

---

## 🎯 Objective

Configure and validate Access Control Lists (ACLs) for all user roles in the staging environment to enforce least-privilege access and prevent unauthorized access.

---

## 📋 Role-Based Access Control (RBAC) Matrix

### User Roles Defined

| Role ID | Role Name | Description | Access Level |
|---------|-----------|-------------|--------------|
| **R1** | Port Authority | Approves/rejects vessel visits | High |
| **R2** | Logistics Operator | Submits vessel visit notifications | Medium |
| **R3** | Warehouse Manager | Manages cargo and manifests | Medium |
| **R4** | System Administrator | System configuration and management | Full (Audited) |
| **R5** | Auditor | Reviews logs and generates reports | Read-only |
| **R6** | Guest/Public | Views public information | Minimal |

---

## 🔒 Access Control Matrix

### Vessel Visit Notifications (VVN)

| Action | Port Authority | Logistics Operator | Warehouse Manager | Sys Admin | Auditor | Guest |
|--------|---------------|-------------------|-------------------|-----------|---------|-------|
| **Create VVN** | ✅ Yes | ✅ Yes | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **View Own VVN** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No |
| **View All VVNs** | ✅ Yes | ❌ No | ❌ No | ✅ Yes | ✅ Yes | ❌ No |
| **Approve VVN** | ✅ Yes | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **Reject VVN** | ✅ Yes | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **Edit VVN** | ✅ Yes | ✅ Own only | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **Delete VVN** | ✅ Yes | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |

### Cargo Manifests

| Action | Port Authority | Logistics Operator | Warehouse Manager | Sys Admin | Auditor | Guest |
|--------|---------------|-------------------|-------------------|-----------|---------|-------|
| **Create Manifest** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No | ❌ No |
| **View Own Manifest** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No |
| **View All Manifests** | ✅ Yes | ❌ No | ✅ Warehouse only | ✅ Yes | ✅ Yes | ❌ No |
| **Edit Manifest** | ✅ Yes | ✅ Own only | ✅ Own only | ✅ Yes | ❌ No | ❌ No |
| **Delete Manifest** | ✅ Yes | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |

### Dock Management

| Action | Port Authority | Logistics Operator | Warehouse Manager | Sys Admin | Auditor | Guest |
|--------|---------------|-------------------|-------------------|-----------|---------|-------|
| **View Docks** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |
| **Assign Dock** | ✅ Yes | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **Modify Dock** | ✅ Yes | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **View Dock Schedule** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Limited |

### User Management

| Action | Port Authority | Logistics Operator | Warehouse Manager | Sys Admin | Auditor | Guest |
|--------|---------------|-------------------|-------------------|-----------|---------|-------|
| **View Users** | ✅ Own org | ❌ No | ❌ No | ✅ Yes | ✅ Yes | ❌ No |
| **Create User** | ❌ No | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **Edit User** | ❌ No | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **Delete User** | ❌ No | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |
| **Assign Roles** | ❌ No | ❌ No | ❌ No | ✅ Yes | ❌ No | ❌ No |

### Audit Logs

| Action | Port Authority | Logistics Operator | Warehouse Manager | Sys Admin | Auditor | Guest |
|--------|---------------|-------------------|-------------------|-----------|---------|-------|
| **View Own Logs** | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes | ❌ No |
| **View All Logs** | ❌ No | ❌ No | ❌ No | ✅ Yes | ✅ Yes | ❌ No |
| **Export Logs** | ❌ No | ❌ No | ❌ No | ✅ Yes | ✅ Yes | ❌ No |
| **Delete Logs** | ❌ No | ❌ No | ❌ No | ❌ No | ❌ No | ❌ No |

---

## 🔧 ACL Configuration (Staging Environment)

### Configuration Files

```yaml
# acl-config.yaml - Access Control Configuration

roles:
  port_authority:
    id: R1
    permissions:
      - vvn:create
      - vvn:read:all
      - vvn:update:all
      - vvn:delete:all
      - vvn:approve
      - vvn:reject
      - manifest:read:all
      - manifest:update:all
      - manifest:delete:all
      - dock:read
      - dock:assign
      - dock:update
      - user:read:own_org
      - logs:read:own

  logistics_operator:
    id: R2
    permissions:
      - vvn:create
      - vvn:read:own
      - vvn:update:own
      - manifest:create
      - manifest:read:own
      - manifest:update:own
      - dock:read
      - logs:read:own

  warehouse_manager:
    id: R3
    permissions:
      - vvn:read:own
      - manifest:create
      - manifest:read:warehouse
      - manifest:update:own
      - dock:read
      - logs:read:own

  system_administrator:
    id: R4
    permissions:
      - "*:*"  # Full access (audited)
    audit_required: true

  auditor:
    id: R5
    permissions:
      - vvn:read:all
      - manifest:read:all
      - dock:read
      - user:read:all
      - logs:read:all
      - logs:export

  guest:
    id: R6
    permissions:
      - dock:read:public
      - vessel:read:public
```

### Database ACL Implementation

```sql
-- PostgreSQL Row-Level Security (RLS) Policies

-- Enable RLS on tables
ALTER TABLE vessel_visit_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE cargo_manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- VVN Access Policies
CREATE POLICY vvn_port_authority_all
  ON vessel_visit_notifications
  FOR ALL
  TO port_authority_role
  USING (true);

CREATE POLICY vvn_logistics_own
  ON vessel_visit_notifications
  FOR ALL
  TO logistics_operator_role
  USING (created_by = current_user);

CREATE POLICY vvn_warehouse_read
  ON vessel_visit_notifications
  FOR SELECT
  TO warehouse_manager_role
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations WHERE user_id = current_user
  ));

-- Cargo Manifest Policies
CREATE POLICY manifest_port_authority_all
  ON cargo_manifests
  FOR ALL
  TO port_authority_role
  USING (true);

CREATE POLICY manifest_logistics_own
  ON cargo_manifests
  FOR ALL
  TO logistics_operator_role
  USING (created_by = current_user);

CREATE POLICY manifest_warehouse_own
  ON cargo_manifests
  FOR ALL
  TO warehouse_manager_role
  USING (warehouse_id IN (
    SELECT warehouse_id FROM user_warehouses WHERE user_id = current_user
  ));

-- Audit Logs Policies
CREATE POLICY logs_own
  ON audit_logs
  FOR SELECT
  TO authenticated_users
  USING (user_id = current_user);

CREATE POLICY logs_all
  ON audit_logs
  FOR SELECT
  TO auditor_role, system_administrator_role
  USING (true);
```

### Application-Level ACL (Middleware)

```javascript
// acl-middleware.js - Express.js ACL Middleware

const acl = require('express-acl');

acl.config({
  baseUrl: '/',
  filename: 'acl-config.yaml',
  defaultRole: 'guest'
});

// Role-based route protection
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    const userRole = req.user.role;
    const userId = req.user.id;
    
    // Check if user has permission
    if (!hasPermission(userRole, resource, action)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to perform this action'
      });
    }
    
    // Check ownership for 'own' permissions
    if (action.includes(':own')) {
      if (!isOwner(userId, req.params.id)) {
        return res.status(403).json({
          error: 'Forbidden',
          message: 'You can only access your own resources'
        });
      }
    }
    
    next();
  };
};

// Example usage
app.post('/api/vvn', 
  authenticate,
  checkPermission('vvn', 'create'),
  createVVN
);

app.get('/api/vvn/:id',
  authenticate,
  checkPermission('vvn', 'read'),
  getVVN
);

app.put('/api/vvn/:id',
  authenticate,
  checkPermission('vvn', 'update'),
  updateVVN
);
```

---

## 🧪 Testing Plan

### Test Cases

#### TC1: Port Authority Access
```
Test: Port Authority can approve VVN
Given: User with Port Authority role
When: Attempts to approve a VVN
Then: Action succeeds and is logged
```

#### TC2: Logistics Operator Restrictions
```
Test: Logistics Operator cannot approve VVN
Given: User with Logistics Operator role
When: Attempts to approve a VVN
Then: Action is denied with 403 Forbidden
```

#### TC3: Own Resource Access
```
Test: Logistics Operator can only edit own VVN
Given: User with Logistics Operator role
When: Attempts to edit another user's VVN
Then: Action is denied with 403 Forbidden
```

#### TC4: Auditor Read-Only Access
```
Test: Auditor can view but not modify
Given: User with Auditor role
When: Attempts to view all VVNs
Then: Action succeeds
When: Attempts to modify a VVN
Then: Action is denied with 403 Forbidden
```

#### TC5: Guest Minimal Access
```
Test: Guest can only view public information
Given: Unauthenticated user
When: Attempts to view public dock information
Then: Action succeeds
When: Attempts to view VVNs
Then: Action is denied with 401 Unauthorized
```

### Test Execution Script

```bash
#!/bin/bash
# test-acl.sh - ACL Testing Script

echo "=== Testing Access Control Lists ==="

# Test 1: Port Authority
echo "Test 1: Port Authority can approve VVN"
curl -X POST http://staging.example.com/api/vvn/123/approve \
  -H "Authorization: Bearer $PORT_AUTHORITY_TOKEN" \
  -H "Content-Type: application/json"
# Expected: 200 OK

# Test 2: Logistics Operator cannot approve
echo "Test 2: Logistics Operator cannot approve VVN"
curl -X POST http://staging.example.com/api/vvn/123/approve \
  -H "Authorization: Bearer $LOGISTICS_TOKEN" \
  -H "Content-Type: application/json"
# Expected: 403 Forbidden

# Test 3: Own resource access
echo "Test 3: Logistics Operator can edit own VVN"
curl -X PUT http://staging.example.com/api/vvn/456 \
  -H "Authorization: Bearer $LOGISTICS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"vessel_name": "Updated Name"}'
# Expected: 200 OK (if owner), 403 Forbidden (if not owner)

# Test 4: Auditor read-only
echo "Test 4: Auditor can view all VVNs"
curl -X GET http://staging.example.com/api/vvn \
  -H "Authorization: Bearer $AUDITOR_TOKEN"
# Expected: 200 OK

echo "Test 5: Auditor cannot modify VVN"
curl -X PUT http://staging.example.com/api/vvn/123 \
  -H "Authorization: Bearer $AUDITOR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status": "approved"}'
# Expected: 403 Forbidden

# Test 6: Guest minimal access
echo "Test 6: Guest can view public docks"
curl -X GET http://staging.example.com/api/docks/public
# Expected: 200 OK

echo "Test 7: Guest cannot view VVNs"
curl -X GET http://staging.example.com/api/vvn
# Expected: 401 Unauthorized

echo "=== ACL Tests Complete ==="
```

---

## 📊 Test Results Template

| Test ID | Description | Role | Expected | Actual | Status |
|---------|-------------|------|----------|--------|--------|
| TC1 | Port Authority approve VVN | Port Authority | 200 OK | | ⏳ |
| TC2 | Logistics cannot approve | Logistics Operator | 403 Forbidden | | ⏳ |
| TC3 | Own resource access | Logistics Operator | 200/403 | | ⏳ |
| TC4 | Auditor read-only | Auditor | 200 OK | | ⏳ |
| TC5 | Auditor cannot modify | Auditor | 403 Forbidden | | ⏳ |
| TC6 | Guest public access | Guest | 200 OK | | ⏳ |
| TC7 | Guest restricted access | Guest | 401 Unauthorized | | ⏳ |

---

## ✅ Validation Checklist

- [ ] All roles defined in configuration
- [ ] RBAC matrix documented
- [ ] Database RLS policies created
- [ ] Application middleware implemented
- [ ] ACLs deployed to staging
- [ ] All test cases executed
- [ ] Test results documented
- [ ] Access violations logged
- [ ] Least privilege principle enforced
- [ ] Configuration reviewed by security team

---

## 📝 Notes

- All ACL changes must be tested in staging before production
- System Administrator access is fully audited
- Regular access reviews should be conducted quarterly
- ACL configuration is version controlled

---

**Status:** ⏳ Pending Implementation  
**Last Updated:** December 5, 2025  
**Owner:** System Administrator Team
