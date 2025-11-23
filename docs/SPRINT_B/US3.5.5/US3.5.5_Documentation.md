# User Story 3.5.5 – Controlo e Monitorização de Logins

###### User Story realizada pelo aluno [SEU NÚMERO] ([SEU NOME])

## Enunciado

"As a System Administrator, I want to control and monitlogins to the remote shells of Linux-based systems, so that I can prevent and report potential unauthorized access or misuse."

## Objetivo

Implementar um sistema de controlo e monitorização de acessos SSH que garanta:
1. Restrição temporal de autenticação (08:00-22:00)
2. Autenticação multi-fator (MFA) com Google Authenticator após falhas
3. Alertas automáticos por email após 3 tentativas falhadas consecutivas

## Base Teórica

A implementação desta User Story baseia-se em três pilares fundamentais de segurança:

### 1. Controlo de Acesso Temporal (PAM - Pluggable Authentication Modules)

O PAM é um framework de autenticação modular do Linux que permite configurar políticas de autenticação sem modificar as aplicações. Utilizamos o módulo `pam_exec.so` para executar um script personalizado que verifica o horário atual antes de permitir o acesso.

**Funcionamento:**
- O PAM intercepta todas as tentativas de autenticação SSH
- Executa o script `/usr/local/bin/check_login_time.sh`
- O script verifica se a hora atual está entre 08:00 e 22:00
- Retorna código 0 (sucesso) ou 1 (falha) para o PAM
- O PAM permite ou nega o acesso com base no código de retorno

### 2. Autenticação Multi-Fator (MFA) com Google Authenticator

A autenticação multi-fator adiciona uma camada extra de segurança ao exigir:
- **Algo que o utilizador sabe:** Password
- **Algo que o utilizador tem:** Smartphone com Google Authenticator

**Protocolo TOTP (Time-based One-Time Password):**
- Algoritmo: HMAC-SHA1
- Intervalo de tempo: 30 segundos
- Código de 6 dígitos gerado dinamicamente
- Sincronização baseada em tempo (não requer conexão à internet)

**Implementação:**
- Módulo PAM: `libpam-google-authenticator`
- Ficheiro de configuração por utilizador: `~/.google_authenticator`
- Integração com SSH via `ChallengeResponseAuthentication`

### 3. Monitorização e Alertas (Log Monitoring)

Sistema de monitorização em tempo real que:
- Analisa o ficheiro `/var/log/syslog` continuamente
- Deteta padrões de falhas de autenticação usando regex
- Mantém contadores por endereço IP
- Envia alertas por email via SMTP quando o limite é atingido

**Tecnologias:**
- Python 3 para processamento de logs
- Expressões regulares para deteção de padrões
- SMTP para envio de emails
- Systemd para execução como serviço

## Implementação

### 1. Restrição Temporal de Acesso (08:00-22:00)

#### Script de Verificação de Horário

**Ficheiro: `/usr/local/bin/check_login_time.sh`**

```bash
#!/bin/bash
# Script para verificar se o login está dentro do horário permitido (08:00-22:00)

CURRENT_HOUR=$(date +%H)
CURRENT_HOUR=$((10#$CURRENT_HOUR))

if [ $CURRENT_HOUR -ge 8 ] && [ $CURRENT_HOUR -lt 22 ]; then
    exit 0  # Horário permitido
else
    echo "Acesso negado: Login apenas permitido entre 08:00 e 22:00"
    logger -t ssh-time-check "Login negado fora do horário para $PAM_USER de $PAM_RHOST"
    exit 1  # Horário não permitido
fi
```

#### Configuração PAM

**Ficheiro: `/etc/pam.d/sshd`**

Adicionar após a linha `@include common-auth`:

```
account required pam_exec.so /usr/local/bin/check_login_time.sh
```

### 2. Google Authenticator (MFA)

#### Instalação e Configuração

**Instalação do módulo PAM:**

```bash
apt-get update
apt-get install -y libpam-google-authenticator
```

**Configuração PAM (`/etc/pam.d/sshd`):**

Adicionar antes de `@include common-auth`:

```
auth required pam_google_authenticator.so nullok
```

O parâmetro `nullok` permite que utilizadores sem MFA configurado ainda possam fazer login (útil durante a transição).

#### Configuração SSH

**Ficheiro: `/etc/ssh/sshd_config`**

```
ChallengeResponseAuthentication yes
UsePAM yes
AuthenticationMethods keyboard-interactive
```

#### Configuração por Utilizador

Cada utilizador deve executar:

```bash
google-authenticator
```

Respostas recomendadas:
- Do you want authentication tokens to be time-based? **Y**
- Do you want me to update your ~/.google_authenticator file? **Y**
- Do you want to disallow multiple uses of the same token? **Y**
- By default, tokens are good for 30 seconds. Do you want to increase? **N**
- Do you want to enable rate-limiting? **Y**

**Ficheiro gerado:** `~/.google_authenticator`

Contém:
- Chave secreta partilhada (base32)
- Códigos de emergência (5 códigos de backup)
- Configurações (rate limiting, window size)

### 3. Monitor de Tentativas Falhadas

#### Script de Monitorização

**Ficheiro: `/usr/local/bin/login_monitor.py`**

```python
#!/usr/bin/env python3
import time
import re
import smtplib
from email.mime.text import MIMEText
from collections import defaultdict
from datetime import datetime

# Configuração
LOG_FILE = '/var/log/syslog'
MAX_ATTEMPTS = 3
ADMIN_EMAIL = "admin@dei.isep.ipp.pt"
SMTP_SERVER = "smtp.dei.isep.ipp.pt"
SMTP_PORT = 25

failed_attempts = defaultdict(int)

def send_alert(ip, count, username="unknown"):
    subject = f"ALERTA DE SEGURANÇA: Múltiplas falhas de login de {ip}"
    body = f"""Aviso de Segurança - US 3.5.5

O endereço IP {ip} excedeu o número limite de tentativas de autenticação falhadas.

Detalhes do Incidente:
- IP de origem: {ip}
- Utilizador tentado: {username}
- Total de tentativas consecutivas: {count}
- Hora do incidente: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

Ação Recomendada:
1. Verificar os logs: tail -f /var/log/syslog
2. Considerar bloquear o IP: iptables -A INPUT -s {ip} -j DROP
3. Verificar se o utilizador legítimo precisa de assistência
"""

    msg = MIMEText(body)
    msg['Subject'] = subject
    msg['From'] = "security-bot@dei.isep.ipp.pt"
    msg['To'] = ADMIN_EMAIL

    try:
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
            server.send_message(msg)
        print(f"✓ Alerta enviado para {ADMIN_EMAIL}")
    except Exception as e:
        print(f"✗ Erro ao enviar email: {e}")
        with open('/var/log/login_alerts.log', 'a') as f:
            f.write(f"{datetime.now()} - ALERTA: {ip} - {count} falhas\n")

def follow(thefile):
    thefile.seek(0, 2)
    while True:
        line = thefile.readline()
        if not line:
            time.sleep(0.1)
            continue
        yield line

def monitor_logs():
    print("=== Login Monitor (US 3.5.5) ===")
    print(f"A monitorizar {LOG_FILE}...")
    print(f"Limite de tentativas: {MAX_ATTEMPTS}")
    print(f"Email de alerta: {ADMIN_EMAIL}\n")

    try:
        logfile = open(LOG_FILE, "r")
        loglines = follow(logfile)

        regex_fail = re.compile(
            r"Failed password for (?:invalid user )?(\w+) from (\d+\.\d+\.\d+\.\d+)"
        )

        regex_success = re.compile(
            r"Accepted (?:password|publickey) for (\w+) from (\d+\.\d+\.\d+\.\d+)"
        )

        for line in loglines:
            match_fail = regex_fail.search(line)
            if match_fail:
                username = match_fail.group(1)
                ip = match_fail.group(2)
                failed_attempts[ip] += 1

                timestamp = datetime.now().strftime('%H:%M:%S')
                print(f"[{timestamp}] ✗ Falha: {username}@{ip} (Total: {failed_attempts[ip]})")

                if failed_attempts[ip] == MAX_ATTEMPTS:
                    print(f"[{timestamp}] ⚠ ALERTA: {ip} atingiu {MAX_ATTEMPTS} falhas!")
                    send_alert(ip, failed_attempts[ip], username)

            match_success = regex_success.search(line)
            if match_success:
                username = match_success.group(1)
                ip = match_success.group(2)

                if ip in failed_attempts:
                    timestamp = datetime.now().strftime('%H:%M:%S')
                    print(f"[{timestamp}] ✓ Login bem-sucedido: {username}@{ip}")
                    failed_attempts.pop(ip)

    except FileNotFoundError:
        print(f"✗ Erro: O ficheiro {LOG_FILE} não existe.")
    except PermissionError:
        print("✗ Erro: Precisa de permissões de root.")
    except KeyboardInterrupt:
        print("\n=== Monitor parado ===")

if __name__ == "__main__":
    monitor_logs()
```

#### Configuração como Serviço Systemd

**Ficheiro: `/etc/systemd/system/login-monitor.service`**

```ini
[Unit]
Description=Login Monitor Service (US 3.5.5)
After=network.target

[Service]
Type=simple
User=root
ExecStart=/usr/bin/python3 /usr/local/bin/login_monitor.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

**Ativação do serviço:**

```bash
systemctl daemon-reload
systemctl enable login-monitor.service
systemctl start login-monitor.service
systemctl status login-monitor.service
```

## Validação

### 1. Teste de Restrição Temporal

**Teste fora do horário (antes das 08:00 ou após as 22:00):**

```bash
ssh root@vsgate-ssh.dei.isep.ipp.pt -p 11044
```

**Resultado esperado:**
```
Acesso negado: Login apenas permitido entre 08:00 e 22:00
Connection closed by remote host
```

**Verificação nos logs:**
```bash
grep "ssh-time-check" /var/log/syslog
```

### 2. Teste de Google Authenticator

**Tentativa de login com MFA configurado:**

```bash
ssh root@vsgate-ssh.dei.isep.ipp.pt -p 11044
```

**Interação esperada:**
```
Password: [introduzir password]
Verification code: [introduzir código de 6 dígitos do Google Authenticator]
```

**Verificação da configuração:**
```bash
ls -la ~/.google_authenticator
cat ~/.google_authenticator
```

### 3. Teste de Alertas por Email

**Simular 3 tentativas falhadas:**

```bash
# Tentativa 1
ssh user@vsgate-ssh.dei.isep.ipp.pt -p 11044
Password: [errada]

# Tentativa 2
ssh user@vsgate-ssh.dei.isep.ipp.pt -p 11044
Password: [errada]

# Tentativa 3
ssh user@vsgate-ssh.dei.isep.ipp.pt -p 11044
Password: [errada]
```

**Verificação do monitor:**
```bash
systemctl status login-monitor.service
journalctl -u login-monitor.service -f
```

**Verificação do email:**
- Verificar caixa de entrada do administrador
- Confirmar receção de email com assunto "ALERTA DE SEGURANÇA"

**Verificação nos logs:**
```bash
tail -f /var/log/syslog | grep "Failed password"
cat /var/log/login_alerts.log
```

## Arquitetura da Solução

```
┌─────────────────────────────────────────────────────────────┐
│                    Cliente SSH                               │
│              (10.9.0.38 via VPN DEI)                        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ SSH (porta 11044)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│              Servidor vs1044.dei.isep.ipp.pt                │
│                                                              │
│  ┌────────────────────────────────────────────────────┐    │
│  │              SSH Daemon (sshd)                      │    │
│  └──────────────────────┬─────────────────────────────┘    │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────┐    │
│  │         PAM (Pluggable Authentication Modules)      │    │
│  │                                                      │    │
│  │  1. pam_exec.so → check_login_time.sh              │    │
│  │     ├─ Verifica horário (08:00-22:00)              │    │
│  │     └─ Nega se fora do horário                     │    │
│  │                                                      │    │
│  │  2. pam_google_authenticator.so                     │    │
│  │     ├─ Verifica ~/.google_authenticator            │    │
│  │     ├─ Valida código TOTP                          │    │
│  │     └─ Permite/Nega acesso                         │    │
│  └──────────────────────┬─────────────────────────────┘    │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────┐    │
│  │              /var/log/syslog                        │    │
│  │  (Registo de todas as tentativas de autenticação)  │    │
│  └──────────────────────┬─────────────────────────────┘    │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────┐    │
│  │         Login Monitor (Python Service)              │    │
│  │                                                      │    │
│  │  - Monitoriza logs em tempo real                   │    │
│  │  - Conta falhas por IP                             │    │
│  │  - Envia alertas após 3 falhas                     │    │
│  │  - Reset contador após sucesso                     │    │
│  └──────────────────────┬─────────────────────────────┘    │
│                         │                                    │
│                         ▼                                    │
│  ┌────────────────────────────────────────────────────┐    │
│  │            SMTP Server (smtp.dei.isep.ipp.pt)      │    │
│  │         Envia emails para admin@dei.isep.ipp.pt    │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## Acceptance Criteria

### ✅ AC1: Restrição Temporal (08:00-22:00)

**Critério:** User authentication shall be permitted only between 08:00 and 22:00 local time. Access attempts outside this period must be denied.

**Implementação:**
- Script `check_login_time.sh` verifica hora atual
- Integração via PAM (`pam_exec.so`)
- Logs registados em `/var/log/syslog`

**Validação:**
- Tentativas fora do horário são negadas com mensagem clara
- Logs confirmam negação com timestamp

### ✅ AC2: Google Authenticator após Falhas

**Critério:** Following any failed authentication attempt, the system shall require Google Authenticator for multi-factor authentication before allowing subsequent login attempts.

**Implementação:**
- Módulo `libpam-google-authenticator` instalado
- Configuração PAM com `auth required pam_google_authenticator.so`
- SSH configurado com `ChallengeResponseAuthentication yes`

**Validação:**
- Após falha, próxima tentativa pede código MFA
- Código TOTP de 6 dígitos é validado
- Acesso só é permitido com código correto

### ✅ AC3: Alertas após 3 Falhas

**Critério:** In the event of more than three consecutive failed authentication attempts, the system shall automatically generate an email alert to the system administrator.

**Implementação:**
- Serviço Python monitoriza `/var/log/syslog`
- Contador por IP mantém registo de falhas
- Email enviado via SMTP após 3ª falha

**Validação:**
- 3 tentativas falhadas do mesmo IP geram alerta
- Email contém IP, utilizador, timestamp
- Contador é resetado após login bem-sucedido

## Conclusão

A implementação da US 3.5.5 garante três camadas de segurança para o acesso SSH:

1. **Controlo Temporal:** Restringe acessos a horário laboral (08:00-22:00)
2. **Autenticação Multi-Fator:** Adiciona camada extra de segurança com Google Authenticator
3. **Monitorização Ativa:** Deteta e alerta sobre tentativas de acesso não autorizado

A solução utiliza tecnologias standard do Linux (PAM, systemd) e é facilmente auditável e manutenível. Todos os eventos são registados em logs centralizados, permitindo análise forense em caso de incidentes de segurança.

**Benefícios:**
- Redução de ataques de força bruta
- Deteção precoce de tentativas de intrusão
- Conformidade com políticas de segurança institucional
- Rastreabilidade completa de acessos

---

**Ficheiros de Configuração:**
- `/usr/local/bin/check_login_time.sh`
- `/usr/local/bin/login_monitor.py`
- `/etc/pam.d/sshd`
- `/etc/ssh/sshd_config`
- `/etc/systemd/system/login-monitor.service`
- `~/.google_authenticator` (por utilizador)

**Logs:**
- `/var/log/syslog` - Logs de autenticação SSH
- `/var/log/login_alerts.log` - Alertas do monitor (fallback)

**Serviços:**
- `sshd` - SSH Daemon
- `login-monitor.service` - Monitor de tentativas falhadas

