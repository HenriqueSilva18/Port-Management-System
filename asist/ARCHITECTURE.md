# SSH Monitor - System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         DEI Infrastructure                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ┌──────────────────────────┐    ┌──────────────────────────┐      │
│  │   vs926 (Backend API)    │    │   vs479 (IARTI Module)   │      │
│  │   Port: 10926            │    │   Port: 10479            │      │
│  ├──────────────────────────┤    ├──────────────────────────┤      │
│  │                          │    │                          │      │
│  │  ┌────────────────────┐  │    │  ┌────────────────────┐  │      │
│  │  │  SSH Monitor       │  │    │  │  SSH Monitor       │  │      │
│  │  │  Service           │  │    │  │  Service           │  │      │
│  │  └────────────────────┘  │    │  └────────────────────┘  │      │
│  │           │              │    │           │              │      │
│  │           ▼              │    │           ▼              │      │
│  │  ┌────────────────────┐  │    │  ┌────────────────────┐  │      │
│  │  │  Connection Logs   │  │    │  │  Connection Logs   │  │      │
│  │  │  Alert Logs        │  │    │  │  Alert Logs        │  │      │
│  │  └────────────────────┘  │    │  └────────────────────┘  │      │
│  │                          │    │                          │      │
│  └──────────────────────────┘    └──────────────────────────┘      │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                │ GitHub Actions
                                │ CI/CD Pipeline
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         GitHub Repository                            │
│                    LEI-SEM5-PI-2025-26-3DH-04                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  security/                    .github/workflows/                     │
│  ├── ssh-monitor.sh           └── deploy-ssh-monitor.yml            │
│  ├── ssh-monitor.service                                            │
│  ├── install-ssh-monitor.sh                                         │
│  └── test-ssh-monitor.sh                                            │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
```

## Component Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      SSH Monitor Components                          │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────────┐
│   SSH Server     │  OpenSSH daemon accepting connections
│   (sshd)         │
└────────┬─────────┘
         │
         │ Authentication events
         ▼
┌──────────────────┐
│   rsyslog        │  System logging daemon
│   /var/log/      │
│   auth.log       │
└────────┬─────────┘
         │
         │ tail -F
         ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     ssh-monitor.sh (Main Script)                     │
├──────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Event Parser                                                │    │
│  │  - Extracts timestamp, IP, username, status                 │    │
│  │  - Filters SSH-related events                               │    │
│  └────────────────────┬────────────────────────────────────────┘    │
│                       │                                               │
│                       ▼                                               │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Connection Logger                                           │    │
│  │  - Writes to /var/log/ssh-monitor/ssh-connections.log      │    │
│  │  - Format: timestamp | IP | user | status                   │    │
│  └────────────────────┬────────────────────────────────────────┘    │
│                       │                                               │
│                       ▼                                               │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Brute Force Detector                                        │    │
│  │  - Tracks attempts per IP in /tmp/ssh-monitor/              │    │
│  │  - Counts attempts within time window                        │    │
│  │  - Triggers alert at threshold (5 in 20 seconds)            │    │
│  └────────────────────┬────────────────────────────────────────┘    │
│                       │                                               │
│                       ▼                                               │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │  Alert Manager                                               │    │
│  │  - Sends wall message to logged-in users                    │    │
│  │  - Sends email to admin                                     │    │
│  │  - Logs to /var/log/ssh-monitor/alerts.log                 │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
         │
         │ Managed by
         ▼
┌──────────────────┐
│   systemd        │  Service manager
│   ssh-monitor    │  - Auto-start on boot
│   .service       │  - Auto-restart on failure
└──────────────────┘
```

## Data Flow

```
1. SSH Connection Attempt
   │
   ├─→ OpenSSH processes authentication
   │
   └─→ rsyslog writes to /var/log/auth.log
       │
       └─→ ssh-monitor.sh tails auth.log
           │
           ├─→ Parse event (timestamp, IP, user, status)
           │   │
           │   └─→ Log to ssh-connections.log
           │
           └─→ Check if FAILED attempt
               │
               └─→ Update attempt counter for IP
                   │
                   ├─→ If < 5 attempts in 20s: Continue monitoring
                   │
                   └─→ If ≥ 5 attempts in 20s: TRIGGER ALERT
                       │
                       ├─→ Send wall message
                       ├─→ Send email to admin
                       ├─→ Log to alerts.log
                       └─→ Reset counter
```

## Deployment Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                      CI/CD Deployment Flow                           │
└─────────────────────────────────────────────────────────────────────┘

Developer pushes to main branch
         │
         ▼
GitHub Actions triggered
         │
         ├─→ Validate shell scripts (bash -n)
         │
         ├─→ Deploy to vs926
         │   │
         │   ├─→ Copy security/ directory via SCP
         │   ├─→ SSH to server
         │   ├─→ Run install-ssh-monitor.sh
         │   ├─→ Restart service
         │   └─→ Verify installation
         │
         ├─→ Deploy to vs479
         │   │
         │   ├─→ Copy security/ directory via SCP
         │   ├─→ SSH to server
         │   ├─→ Run install-ssh-monitor.sh
         │   ├─→ Restart service
         │   └─→ Verify installation
         │
         ├─→ Run validation tests
         │   │
         │   ├─→ Check service running
         │   ├─→ Check log files exist
         │   └─→ Check script installed
         │
         └─→ Archive deployment logs
             │
             └─→ Upload artifacts (30-day retention)
```

## File System Layout

```
/usr/local/bin/
└── ssh-monitor.sh                    # Main monitoring script

/etc/systemd/system/
└── ssh-monitor.service               # Service configuration

/etc/logrotate.d/
└── ssh-monitor                       # Log rotation config

/var/log/ssh-monitor/
├── ssh-connections.log               # Connection log
├── ssh-connections.log.1.gz          # Rotated logs
├── alerts.log                        # Alert log
└── alerts.log.1.gz                   # Rotated alerts

/tmp/ssh-monitor/
├── 192.168.1.100.count              # Attempt counter per IP
├── 192.168.1.100.time               # First attempt timestamp
└── ...                               # One file pair per IP
```

## Security Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Security Layers                               │
└─────────────────────────────────────────────────────────────────────┘

Layer 1: Service Isolation
├── PrivateTmp=yes              # Isolated /tmp
├── NoNewPrivileges=true        # No privilege escalation
├── ProtectSystem=strict        # Read-only system directories
└── ProtectHome=yes             # No access to home directories

Layer 2: File Permissions
├── /usr/local/bin/ssh-monitor.sh    # 755 (root:root)
├── /var/log/ssh-monitor/            # 755 (root:root)
└── /var/log/ssh-monitor/*.log       # 644 (root:root)

Layer 3: Log Protection
├── Logs contain sensitive data (IPs, usernames)
├── Only root can write
├── Rotation prevents disk exhaustion
└── 30-day retention policy

Layer 4: Email Security
├── TLS for email transport (if configured)
├── No passwords in logs
└── Dedicated security email address
```

## Integration Points

```
┌─────────────────────────────────────────────────────────────────────┐
│              Integration with Existing Infrastructure                │
└─────────────────────────────────────────────────────────────────────┘

1. DEI Servers
   ├── vs926: Backend API + SSH Monitor
   └── vs479: IARTI Module + SSH Monitor

2. GitHub Actions
   ├── Uses same SSH credentials (DEI_SSH_PASSWORD)
   ├── Same deployment pattern as deploy.yml
   └── Same artifact archival strategy

3. Systemd Services
   ├── piraeusport.service (Backend API)
   ├── iarti-prolog (Docker container)
   └── ssh-monitor.service (Security monitoring)

4. Logging Infrastructure
   ├── rsyslog (system logs)
   ├── journald (service logs)
   └── ssh-monitor logs (security logs)
```

## Scalability Considerations

```
Current Implementation:
- Single server monitoring
- Local log storage
- Email alerts

Future Enhancements:
┌─────────────────────────────────────────────────────────────────────┐
│                                                                       │
│  Multiple Servers                                                    │
│  ├── vs926 ──┐                                                       │
│  ├── vs479 ──┼──→ Central Log Aggregation                          │
│  └── vsXXX ──┘    (e.g., ELK Stack, Splunk)                        │
│                            │                                          │
│                            ▼                                          │
│                   Security Dashboard                                 │
│                   ├── Real-time monitoring                           │
│                   ├── Alert correlation                              │
│                   ├── Threat intelligence                            │
│                   └── Automated response                             │
│                                                                       │
└─────────────────────────────────────────────────────────────────────┘
```

## Monitoring and Observability

```
Metrics Available:
├── Connection attempts per hour
├── Failed login rate
├── Unique IPs attempting access
├── Alert frequency
├── Most targeted accounts
└── Geographic distribution (with GeoIP)

Logs Available:
├── Connection log (all attempts)
├── Alert log (security incidents)
├── Service log (systemd journal)
└── Deployment log (GitHub Actions)

Health Checks:
├── Service status (systemctl)
├── Log file existence
├── Disk space usage
└── Email delivery status
```

## Disaster Recovery

```
Backup Strategy:
├── Logs rotated daily
├── 30-day retention
├── Compressed after 1 day
└── Can be backed up to remote storage

Recovery Procedure:
1. Reinstall from GitHub repository
2. Run install-ssh-monitor.sh
3. Restore logs from backup (if needed)
4. Verify service running

RTO (Recovery Time Objective): < 5 minutes
RPO (Recovery Point Objective): < 1 day (log rotation)
```

## Performance Characteristics

```
Resource Usage:
├── CPU: < 1% (idle), < 5% (under load)
├── Memory: ~10-20 MB
├── Disk I/O: Minimal (append-only logs)
└── Network: Minimal (email alerts only)

Scalability:
├── Can handle 1000+ connections/hour
├── Log files grow ~1 MB per 10,000 connections
├── Alert processing: < 1 second
└── Email delivery: 1-5 seconds
```
