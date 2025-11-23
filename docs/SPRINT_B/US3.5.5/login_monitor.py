#!/usr/bin/env python3
# ==============================================================================
# Login Monitor Script (US 3.5.5)
# Objetivo: Monitorizar tentativas de login e enviar alertas após 3 falhas
# ==============================================================================

import time
import subprocess
import re
import smtplib
from email.mimmport MIMEText
from collections import defaultdict
from datetime import datetime

# --- CONFIGURAÇÃO ---
LOG_FILE = '/var/log/auth.log'  # Em sistemas RHEL/CentOS: /var/log/secure
MAX_ATTEMPTS = 3
ADMIN_EMAIL = "admin@dei.uc.pt"
SMTP_SERVER = "smtp.dei.uc.pt"
SMTP_PORT = 25  # Ajustar conforme necessário

# Dicionário para guardar tentativas falhadas: {ip: contagem}
failed_attempts = defaultdict(int)

def send_alert(ip, count, username="unknown"):
    """Envia email para o administrador após N falhas"""
    subject = f"ALERTA DE SEGURANÇA: Múltiplas falhas de login de {ip}"
    body = f"""Aviso de Segurança - US 3.5.5

O endereço IP {ip} excedeu o número limite de tentativas de autenticação falhadas.

Detalhes do Incidente:
- IP de origem: {ip}
- Utilizador tentado: {username}
- Total de tentativas consecutivas: {count}
- Hora do incidente: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

Ação Recomendada:
1. Verificar os logs do sistema: tail -f /var/log/auth.log
2. Considerar bloquear o IP se for ataque: iptables -A INPUT -s {ip} -j DROP
3. Verificar se o utilizador legítimo precisa de assistência

Este é um alerta automático do sistema de monitorização de login.
"""

    msg = MIMEText(body)
    msg['Subject'] = subject
    msg['From'] = "security-bot@dei.uc.pt"
    msg['To'] = ADMIN_EMAIL

    try:
        # Nota: Em produção, configurar autenticação SMTP se necessário
        with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
            server.send_message(msg)
        print(f"✓ Alerta enviado para {ADMIN_EMAIL} sobre o IP {ip}")
    except Exception as e:
        print(f"✗ Erro ao enviar email: {e}")
        # Log para ficheiro como fallback
        with open('/var/log/login_alerts.log', 'a') as f:
            f.write(f"{datetime.now()} - ALERTA: {ip} - {count} falhas\n")

def follow(thefile):
    """Gera linhas do ficheiro de log à medida que são escritas (como tail -f)"""
    thefile.seek(0, 2)  # Ir para o fim do ficheiro
    while True:
        line = thefile.readline()
        if not line:
            time.sleep(0.1)
            continue
        yield line

def monitor_logs():
    """Monitoriza o ficheiro de log em tempo real"""
    print(f"=== Login Monitor (US 3.5.5) ===")
    print(f"A monitorizar {LOG_FILE}...")
    print(f"Limite de tentativas: {MAX_ATTEMPTS}")
    print(f"Email de alerta: {ADMIN_EMAIL}")
    print("Pressione Ctrl+C para parar\n")

    try:
        logfile = open(LOG_FILE, "r")
        loglines = follow(logfile)

        # Regex para detetar falhas de SSH
        # Exemplo: "Failed password for invalid user admin from 192.168.1.50"
        regex_fail = re.compile(
            r"Failed password for (?:invalid user )?(\w+) from (\d+\.\d+\.\d+\.\d+)"
        )

        # Regex para detetar sucesso (para limpar o contador do IP)
        regex_success = re.compile(
            r"Accepted (?:password|publickey) for (\w+) from (\d+\.\d+\.\d+\.\d+)"
        )

        for line in loglines:
            # Verifica falha
            match_fail = regex_fail.search(line)
            if match_fail:
                username = match_fail.group(1)
                ip = match_fail.group(2)
                failed_attempts[ip] += 1

                timestamp = datetime.now().strftime('%H:%M:%S')
                print(f"[{timestamp}] ✗ Falha detetada: {username}@{ip} "
                      f"(Total: {failed_attempts[ip]})")

                if failed_attempts[ip] == MAX_ATTEMPTS:
                    print(f"[{timestamp}] ⚠ ALERTA: {ip} atingiu {MAX_ATTEMPTS} falhas!")
                    send_alert(ip, failed_attempts[ip], username)

                    # Opcional: Bloquear IP automaticamente via iptables
                    # subprocess.run(["iptables", "-A", "INPUT", "-s", ip, "-j", "DROP"])

            # Verifica sucesso (reset ao contador)
            match_success = regex_success.search(line)
            if match_success:
                username = match_success.group(1)
                ip = match_success.group(2)

                if ip in failed_attempts:
                    timestamp = datetime.now().strftime('%H:%M:%S')
                    print(f"[{timestamp}] ✓ Login bem-sucedido: {username}@{ip} "
                          f"(Contador resetado)")
                    failed_attempts.pop(ip)

    except FileNotFoundError:
        print(f"✗ Erro: O ficheiro {LOG_FILE} não existe. Verifique o caminho.")
    except PermissionError:
        print("✗ Erro: Precisa de permissões de root para ler auth.log")
        print("Execute: sudo python3 login_monitor.py")
    except KeyboardInterrupt:
        print("\n\n=== Monitor parado pelo utilizador ===")
        print(f"Total de IPs monitorizados: {len(failed_attempts)}")
        if failed_attempts:
            print("\nIPs com falhas pendentes:")
            for ip, count in failed_attempts.items():
                print(f"  - {ip}: {count} falhas")

if __name__ == "__main__":
    monitor_logs()

