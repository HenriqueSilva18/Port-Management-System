#!/bin/bash
# ==============================================================================
# Google Authenticator Setup Script (US 3.5.5)
# Objetivo: Configurar MFA com Google Authenticator após falhas de login
# ==============================================================================

echo "=== Google Authenticator MFA Setup (US 3.5.5) ==="
echo ""

# Verificar se está a correr como root
if [ "$EUID" -ne 0 ]; then
   echo "ERRO: Este script deve ser executado como root"
   exit 1
fi

# 1. Instalar Google Authenticator PAM module
echo "[1/5] A instalar Google Authenticator PAM module..."
apt-get update
apt-get install -y libpam-google-authenticator

# 2. Configurar PAM para SSH
echo "[2/5] A configurar PAM para SSH..."

# Backup do ficheiro original
cp /etc/pam.d/sshd /etc/pam.d/sshd.backup.$(date +%Y%m%d)

# Adicionar Google Authenticator ao PAM (se ainda não existir)
if ! grep -q "pam_google_authenticator.so" /etc/pam.d/sshd; then
    # Adicionar no início do ficheiro (antes de @include common-auth)
    sed -i '/@include common-auth/i auth required pam_google_authenticator.so nullok' /etc/pam.d/sshd
    echo "✓ Google Authenticator adicionado ao PAM"
else
    echo "✓ Google Authenticator já está configurado no PAM"
fi

# 3. Configurar SSH para usar PAM e permitir keyboard-interactive
echo "[3/5] A configurar SSH daemon..."

# Backup do sshd_config
cp /etc/ssh/sshd_config /etc/ssh/sshd_config.backup.$(date +%Y%m%d)

# Ativar ChallengeResponseAuthentication
sed -i 's/^ChallengeResponseAuthentication no/ChallengeResponseAuthentication yes/' /etc/ssh/sshd_config
sed -i 's/^#ChallengeResponseAuthentication yes/ChallengeResponseAuthentication yes/' /etc/ssh/sshd_config

# Garantir que UsePAM está ativo
sed -i 's/^#UsePAM yes/UsePAM yes/' /etc/ssh/sshd_config
sed -i 's/^UsePAM no/UsePAM yes/' /etc/ssh/sshd_config

# Adicionar AuthenticationMethods para permitir password + MFA
if ! grep -q "AuthenticationMethods" /etc/ssh/sshd_config; then
    echo "" >> /etc/ssh/sshd_config
    echo "# US 3.5.5: Require password + MFA after failed attempts" >> /etc/ssh/sshd_config
    echo "AuthenticationMethods keyboard-interactive" >> /etc/ssh/sshd_config
fi

echo "✓ SSH configurado para usar MFA"

# 4. Reiniciar SSH service
echo "[4/5] A reiniciar SSH service..."
systemctl restart sshd
echo "✓ SSH service reiniciado"

# 5. Instruções para configurar por utilizador
echo ""
echo "[5/5] Configuração por utilizador"
echo "================================================"
echo "Cada utilizador deve executar o seguinte comando:"
echo ""
echo "  google-authenticator"
echo ""
echo "E responder às perguntas:"
echo "  - Do you want authentication tokens to be time-based? Y"
echo "  - Do you want me to update your ~/.google_authenticator file? Y"
echo "  - Do you want to disallow multiple uses of the same token? Y"
echo "  - By default, tokens are good for 30 seconds. Do you want to increase? N"
echo "  - Do you want to enable rate-limiting? Y"
echo ""
echo "Após configurar, o utilizador deve:"
echo "1. Escanear o QR code com a app Google Authenticator"
echo "2. Guardar os códigos de emergência num local seguro"
echo ""
echo "================================================"
echo "✓ Setup completo!"
echo ""
echo "NOTA: Teste o login em outra sessão antes de fechar esta!"
