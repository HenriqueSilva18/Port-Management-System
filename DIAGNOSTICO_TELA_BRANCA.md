# Diagnóstico de Tela Branca

## Passos para Diagnosticar

### 1. Verificar Console do Navegador
Abra o DevTools (F12) e verifique a aba **Console**:
- Procure por erros em vermelho
- Copie qualquer mensagem de erro que aparecer

### 2. Verificar Aba Network
Na aba **Network** do DevTools:
- Verifique se há requisições falhando (vermelho)
- Especialmente requisições para:
  - Keycloak (autenticação)
  - API backend (localhost:5005)

### 3. Verificar Variáveis de Ambiente
Certifique-se de que o arquivo `.env` existe e contém:
```
NG_APP_KEYCLOAK_AUTHORITY=https://vs-gate.dei.isep.ipp.pt:10479/realms/piraeus-port
NG_APP_KEYCLOAK_CLIENT_ID=piraeus-spa
NG_APP_KEYCLOAK_SCOPE=openid profile email
```

### 4. Verificar Backend
Certifique-se de que o backend está rodando:
- Backend deve estar em `http://localhost:5005`
- Verifique se o servidor está respondendo

### 5. Verificar Keycloak
O Keycloak precisa estar acessível:
- URL: `https://vs-gate.dei.isep.ipp.pt:10479/realms/piraeus-port`
- Se não conseguir acessar, pode ser problema de rede/VPN

## Problemas Comuns

### Problema 1: Variáveis de Ambiente Não Carregadas
**Sintoma**: Erro no console sobre `undefined` ou variáveis de ambiente
**Solução**: Verificar se `.env` existe e está correto

### Problema 2: Keycloak Inacessível
**Sintoma**: Erro de conexão com Keycloak no console
**Solução**: Verificar conexão de rede/VPN

### Problema 3: Backend Não Está Rodando
**Sintoma**: Erros 404 ou connection refused para `/api/*`
**Solução**: Iniciar o backend

### Problema 4: Erro de Compilação
**Sintoma**: Erros no console sobre módulos não encontrados
**Solução**: Verificar se `npm start` compilou sem erros

## Como Obter Mais Informações

1. Abra o DevTools (F12)
2. Vá para a aba **Console**
3. Procure por erros
4. Vá para a aba **Network**
5. Recarregue a página (F5)
6. Verifique quais requisições falharam

