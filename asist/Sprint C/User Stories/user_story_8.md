# User Story 8 – Database Backup Logging and Alert System

#### User Story realizada pelo aluno Simão Lopes (1220779)

### Enunciado

"As a System Administrator, I want the database backup process to log all events in the Linux system logs and trigger an alert message upon administrator login if a critical backup failure occurs, so that issues can be promptly detected and resolved."

**Acceptance Criteria:**
* Backup script must log with appropriate severity levels (e.g., INFO, ERROR).
* If a backup fails, an alert message must appear at next terminal login.
* The alert mechanism must clear automatically after the next successful backup.

### Objetivo

Implementar um sistema de monitorização e alerta proativo que garanta que falhas críticas nos backups de base de dados sejam imediatamente comunicadas aos administradores do sistema. O objetivo é reduzir o tempo de deteção de falhas (MTTD - Mean Time To Detection) e acelerar a resposta a incidentes críticos, garantindo a continuidade operacional e a integridade dos dados.

### Base Teórica

A solução baseia-se em princípios de administração de sistemas:

-   **Logging Estruturado:** Utilização do syslog nativo do Linux com níveis de severidade (INFO, ERROR, CRITICAL) para integrar com as ferramentas de monitorização existentes.
-   **Deteção Automática de Falhas:** Script de monitorização que analisa logs de backup e cria flags de alerta quando deteta erros, eliminando a necessidade de verificação manual.
-   **Notificação no Login:** Utilização do mecanismo `/etc/profile.d/` para exibir alertas automaticamente quando administradores fazem login no sistema.
-   **Auto-resolução:** Sistema remove automaticamente os alertas após o próximo backup bem-sucedido, garantindo que apenas falhas ativas são notificadas.

---
### Implementação

#### 1. «Backup Script com Syslog Integration (AC: Logging with severity levels)

Extensão do script de backup existente (US6) para incluir logging syslog com níveis de severidade apropriados.

**Ficheiro:** `/usr/local/bin/backup_databases.sh`

```bash
# logging function with syslog integration (US8)
log_message() {
    local STATUS=$1
    local MESSAGE=$2
    
    # Log to file (existing functionality)
    echo "[$TIMESTAMP] [$STATUS] $MESSAGE" >> "$LOG_FILE"
    
    # Log to syslog (US8 requirement)
    case "$STATUS" in
        "ERROR")   logger -p daemon.err -t "db_backup" "$MESSAGE" ;;
        "SUCCESS") logger -p daemon.info -t "db_backup" "$MESSAGE" ;;
        "INFO")    logger -p daemon.info -t "db_backup" "$MESSAGE" ;;
        *)         logger -p daemon.notice -t "db_backup" "$MESSAGE" ;;
    esac
}
```

**Integração com Status Monitor:**
```bash
# --- US8 INTEGRATION: Status Check and Alert Management ---
log_message "INFO" "Running backup status check and alert management"

# Call the backup status monitor (US8)
if /usr/local/bin/check_backup_status.sh; then
    log_message "INFO" "Backup status check completed - no failures detected"
else
    log_message "ERROR" "Backup status check detected failures - alert system activated"
fi
```

#### 2. Backup Status Monitor (AC: Alert on failure)

**Ficheiro:** `/usr/local/bin/check_backup_status.sh`

```bash
#!/bin/bash
# Monitors backup logs and manages failure alerts

BACKUP_LOG="/var/log/db_backup.log"
ALERT_FLAG="/var/backups/backup_failure_alert"
TODAY=$(date +%Y-%m-%d)

# Check if today's backup had any errors
if grep -q "\[$TODAY.*\] \[ERROR\]" "$BACKUP_LOG"; then
    # Critical failure detected - create alert flag
    {
        echo "BACKUP_FAILURE_DATE=$TODAY"
        echo "ALERT_CREATED=$TIMESTAMP"
        echo "FAILURE_DETAILS:"
        grep "\[$TODAY.*\] \[ERROR\]" "$BACKUP_LOG"
    } > "$ALERT_FLAG"
    
    # Log to syslog for system administrators
    logger -p daemon.crit -t "backup_monitor" "Database backup failure detected on $TODAY"
    exit 1
else
    # Today's backup was successful - clear any existing alert
    if [[ -f "$ALERT_FLAG" ]]; then
        rm -f "$ALERT_FLAG"
        logger -p daemon.info -t "backup_monitor" "Backup failure alert cleared - successful backup on $TODAY"
    fi
    exit 0
fi
```

#### 3. Login Alert System (AC: Alert on login)

Script que exibe alertas de falha de backup durante o login de administradores.

**Ficheiro:** `/etc/profile.d/backup_alert.sh`
**Permissões:** `644` (rw-r--r--)

```bash
#!/bin/bash
# Only show alerts to administrators (root and sudo users)
if [[ "$EUID" -eq 0 ]] || groups "$USER" 2>/dev/null | grep -q sudo; then
    
    ALERT_FLAG="/var/backups/backup_failure_alert"
    
    if [[ -f "$ALERT_FLAG" ]]; then
        echo ""
        echo "==============================================="
        echo "           CRITICAL ALERT"
        echo "       DATABASE BACKUP FAILURE"
        echo "==============================================="
        
        # Read failure details from flag file
        if source "$ALERT_FLAG" 2>/dev/null; then
            echo "Failure Date: ${BACKUP_FAILURE_DATE:-Unknown}"
            echo "Alert Created: ${ALERT_CREATED:-Unknown}"
        fi
        
        echo ""
        echo "Immediate Actions Required:"
        echo "• Check backup logs: tail -20 /var/log/db_backup.log"
        echo "• View system logs: journalctl -t backup_monitor -n 10"
        echo "• Check disk space: df -h /var/backups"
        echo "• Verify database connectivity to vsgate-s1.dei.isep.ipp.pt"
        echo ""
        echo "This alert will clear automatically after the next"
        echo "successful backup (scheduled daily at 03:00)"
        echo ""
        echo "Contact: System Administrator"
        echo "==============================================="
        
        # Log the alert display for audit purposes
        logger -p daemon.notice -t "backup_alert" "Critical backup failure alert displayed to user: $USER"
    fi
fi
```

#### 4. Agendamento Atualizado (AC: Automatic clearing)

**Cron Configuration:**
```bash
# Database Backup System (US6 + US8)
0 3 * * * /usr/local/bin/backup_databases.sh
0 4 * * * /usr/local/bin/cleanup_backups.sh
30 4 * * * /usr/local/bin/check_backup_status.sh
```

---
### Validação e Testes

A implementação foi validada através da execução de testes automatizados e manuais, verificando-se o correto funcionamento de todos os componentes.

* #### Teste A: Teste de Deteção de Falhas

Simulou-se uma falha de backup adicionando entradas ERROR ao log e verificou-se que o monitor de status detetou corretamente a falha e criou o flag de alerta.

**Comando:** `echo "[$(date +%Y-%m-%d) 03:15:23] [ERROR] MySQL backup failed" >> /var/log/db_backup.log`

* #### Teste B: Teste de Exibição de Alertas

Verificou-se que o alerta é exibido corretamente durante o login de administradores, mostrando as informações de falha e instruções de resolução.

**Resultado:** Alerta exibido com formatação correta e informações detalhadas da falha.

* #### Teste C: Teste de Limpeza Automática

Confirmou-se que após um backup bem-sucedido, o sistema remove automaticamente o flag de alerta e regista a resolução no syslog.

**Resultado:** Flag de alerta removido e entrada de sucesso registada nos logs do sistema.

---

### Validação

**Logs:**

Comando: `tail -20 /var/log/db_backup.log`
TODO: add prt sc

**Alertas:**

Comando: `journalctl -t backup_monitor -n 10`
TODO: add prt sc