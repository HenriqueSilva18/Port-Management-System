#!/bin/bash
# ==============================================================================
# Time-Based Access Control Script (US 3.5.5)
# Objetivo: Permitir login apenas entre 08:00 e 22:00
# ==============================================================================

echo "=== Time-Based Access Control Setup (US 3.5.5) ==="
echo ""

# Verificar se está a correr como root
if [ "$EUID" -ne 0 ]; then
   echo "ERRO: Este script deve ser executado como root"
   exit 1
fi

# 1. Criar script de verificação de horário
echo "[1/3] A criar script de verificação de horário..."

cat > /usr/local/bin/check_login_time.sh << 'EOF'
#!/bin/bash
# Script para verificar se o login está dentro do horário permitido (08:00-22:00)

CURRENT_HOUR=$(date +%H)

# Converter para número inteiro
CURRENT_HOUR=$((10#$CURRENT_HOUR))

# Verificar se está entre 08:00 e 22:00
if [ $CURRENT_HOUR -ge 8 ] && [ $CURRENT_HOUR -lt 22 ]; then
    # Horário permitido
    exit 0
else
    # Horário não permitido
    echo "Acesso negado: Login apenas permitido entre 08:00 e 22:00"
    logger -t ssh-time-check "Login negado fora do horário permitido para $PAM_USER de $PAM_RHOST"
    exit 1
fi
EOF

chmod +x /usr/local/bin/check_login_time.sh
echo "✓ Script de verificação criado em /usr/local/bin/check_login_time.sh"

# 2. Configurar PAM para usar o script
echo "[2/3] A configurar PAM..."

# Backup do ficheiro original
cp /etc/pam.d/sshd /etc/pam.d/sshd.backup.time.$(date +%Y%m%d)

# Adicionar verificação de horário ao PAM (se ainda não existir)
if ! grep -q "check_login_time.sh" /etc/pam.d/sshd; then
    # Adicionar após a linha @include common-auth
    sed -i '/@include common-auth/a account required pam_exec.so /usr/local/bin/check_login_time.sh' /etc/pam.d/sshd
    echo "✓ Verificação de horário adicionada ao PAM"
else
    echo "✓ Verificação de horário já está configurada no PAM"
fi

# 3. Reiniciar SSH service
echo "[3/3] A reiniciar SSH service..."
systemctl restart sshd
echo "✓ SSH service reiniciado"

echo ""
echo "================================================"
echo "✓ Time-Based Access Control configurado!"
echo ""
echo "Horário permitido: 08:00 - 22:00"
echo "Tentativas fora deste horário serão negadas."
echo ""
echo "Para testar:"
echo "  - Dentro do horário: ssh user@server"
echo "  - Fora do horário: Verá mensagem de acesso negado"
echo ""
echo "Logs em: /var/log/auth.log"
echo "================================================"
