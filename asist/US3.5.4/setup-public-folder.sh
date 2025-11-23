#!/bin/bash
#
# Setup Public Shared Folder
# Creates a shared directory accessible to all VM users
# with read-only access, writable only by root
#

if [ "$EUID" -ne 0 ]; then 
    echo "ERROR: This script must be run as root"
    exit 1
fi

echo "=========================================="
echo "  Public Folder Setup"
echo "=========================================="
echo ""

# Configuration
PUBLIC_FOLDER="/srv/piraeusport/public"

# Step 1: Create directory structure
echo "[1/4] Creating directory structure..."
mkdir -p "$PUBLIC_FOLDER"/{regulations,reports,statistics}

# Step 2: Set ownership and permissions
echo "[2/4] Setting permissions..."
# Folder owned by root
chown -R root:root "$PUBLIC_FOLDER"

# Root: read, write, execute
# All users: read, execute
# Permissions: 755 (rwxr-xr-x)
chmod 755 "$PUBLIC_FOLDER"
chmod 755 "$PUBLIC_FOLDER"/*

# Step 3: Configure auditd to monitor access
echo "[3/4] Configuring audit rules..."
cat > /etc/audit/rules.d/public-folder.rules << EOF
# Audit public folder access
-w $PUBLIC_FOLDER -p r -k public_folder_read
-w $PUBLIC_FOLDER -p w -k public_folder_write
-w $PUBLIC_FOLDER -p a -k public_folder_attr
EOF

# Try to load rules
if augenrules --load 2>/dev/null; then
    echo "Audit rules loaded successfully"
else
    echo "Attempting to restart auditd service..."
    # Try different restart methods
    if service auditd restart 2>/dev/null; then
        echo "Auditd restarted successfully"
        sleep 2
        augenrules --load 2>/dev/null && echo "Audit rules loaded"
    elif systemctl restart auditd 2>/dev/null; then
        echo "Auditd restarted successfully"
        sleep 2
        augenrules --load 2>/dev/null && echo "Audit rules loaded"
    else
        echo "Audit rules configured (will load on next system reboot)"
    fi
fi

# Step 4: Create README
echo "[4/4] Creating documentation..."
cat > "$PUBLIC_FOLDER/README.txt" << EOF
========================================
  PiraeusPort Public Shared Folder
========================================

Location: $PUBLIC_FOLDER

Purpose:
This folder contains shared resources accessible to all VM users:
- regulations/  : Port regulations and policies
- reports/      : Public reports and documentation
- statistics/   : Port statistics and analytics

Access Permissions:
- All VM users: READ access
- Root only: WRITE access

To add content (as root):
  sudo cp document.pdf $PUBLIC_FOLDER/regulations/

To view content (any user):
  ls $PUBLIC_FOLDER/regulations/
  cat $PUBLIC_FOLDER/regulations/document.pdf

Audit:
All access to this folder is logged via auditd.
View access logs: sudo ausearch -k public_folder_read
View write logs: sudo ausearch -k public_folder_write

Last Updated: $(date)
========================================
EOF

chmod 644 "$PUBLIC_FOLDER/README.txt"

echo ""
echo "=========================================="
echo "  Setup Complete!"
echo "=========================================="
echo ""
echo "Public Folder: $PUBLIC_FOLDER"
echo ""
echo "Directory Structure:"
echo "  $PUBLIC_FOLDER/"
echo "  ├── regulations/  (port regulations)"
echo "  ├── reports/      (public reports)"
echo "  ├── statistics/   (port statistics)"
echo "  └── README.txt    (documentation)"
echo ""
echo "Permissions:"
echo "  - All VM users can READ"
echo "  - Only root can WRITE"
echo ""
echo "Next Steps:"
echo "  1. Add content to folders:"
echo "     sudo cp document.pdf $PUBLIC_FOLDER/regulations/"
echo ""
echo "  2. View access logs:"
echo "     sudo ausearch -k public_folder_read"
echo "     sudo ausearch -k public_folder_write"
echo ""
