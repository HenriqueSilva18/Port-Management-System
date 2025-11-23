# User Story 3.5.6 – Avaliação e Mitigação de Riscos

###### User Story realizada pelo aluno [SEU NÚMERO] ([SEU NOME])

## Enunciado

"As a System Administrator, I want to identify and quantify the risks associated with the developed solution, so that mitigation measures can be proposed to ensure operational resilience."

## Objetivo

Realizar uma avaliação abrangente de riscos do Sistema de Gestão Portuária (Pirort Management System), identificando, quantificando e propondo estratégias de mitigação para garantir a resiliência operacional do sistema.

## Base Teórica

A avaliação de riscos baseia-se em metodologias reconhecidas internacionalmente:

### 1. Metodologia de Avaliação de Riscos

#### Escala de Probabilidade (Likelihood)
- **Muito Baixa (1)**: < 10% de probabilidade
- **Baixa (2)**: 10-30% de probabilidade
- **Média (3)**: 30-50% de probabilidade
- **Alta (4)**: 50-70% de probabilidade
- **Muito Alta (5)**: > 70% de probabilidade

#### Escala de Impacto (Impact)
- **Muito Baixo (1)**: Impacto mínimo, sem interrupção de serviço
- **Baixo (2)**: Inconveniente menor, < 1 hora de downtime
- **Médio (3)**: Impacto moderado, 1-4 horas de downtime
- **Alto (4)**: Impacto significativo, 4-24 horas de downtime
- **Muito Alto (5)**: Impacto crítico, > 24 horas de downtime ou perda de dados

#### Cálculo do Risco
```
Risk Score = Likelihood × Impact
```

#### Classificação do Nível de Risco
- **Risco Baixo**: Score 1-6
- **Risco Médio**: Score 7-12
- **Risco Alto**: Score 13-20
- **Risco Crítico**: Score 21-25

### 2. Categorias de Risco

Os riscos foram categorizados em cinco áreas principais:

1. **Riscos Técnicos**: Infraestrutura, base de dados, APIs
2. **Riscos Operacionais**: Processos, deployment, qualidade de dados
3. **Riscos de Segurança**: Acesso não autorizado, vulnerabilidades, ataques
4. **Riscos de Compliance**: GDPR, auditoria, regulamentação
5. **Riscos de Continuidade de Negócio**: Downtime, perda de dados, pessoal

### 3. Stack Tecnológica Analisada

**Backend:**
- ASP.NET Core 8.0 (C#)
- Entity Framework Core 8.0
- MySQL Database

**Frontend:**
- Angular 20
- Three.js (visualização 3D)

**Autenticação:**
- Keycloak OAuth2/OpenID Connect
- JWT Bearer tokens

**Infraestrutura:**
- DEI network (vs-gate.dei.isep.ipp.pt)
- VPN access

## Matriz de Riscos Identificados

| ID | Categoria | Risco | Probabilidade | Impacto | Nível | Estratégia de Mitigação |
|----|-----------|-------|---------------|---------|-------|-------------------------|
| R01 | Segurança | Acesso SSH/VPN não autorizado | 3 | 5 | Alto (15) | VPN obrigatória, restrição horária (US 3.5.5), fail2ban |
| R02 | Operacional | Falha no deployment automático | 2 | 4 | Médio (8) | Rollback automático no pipeline CI/CD (US 3.5.1) |
| R03 | Técnico | Perda de dados por falha de disco | 2 | 5 | Alto (10) | Backups incrementais diários e completos semanais (US 3.5.8) |
| R04 | Compliance | Acesso a dados fora da rede DEI | 4 | 3 | Alto (12) | Whitelist de IPs e verificação de sub-rede (US 3.5.2) |
| R05 | Segurança | Falha do serviço Keycloak | 3 | 5 | Alto (15) | Alta disponibilidade, procedimentos de bypass de emergência |
| R06 | Segurança | Comprometimento de tokens JWT | 2 | 5 | Alto (10) | Validação de tokens, HTTPS obrigatório, tempo de vida curto |
| R07 | Operacional | Problemas de qualidade de dados | 4 | 4 | Alto (16) | Validação de input, campos obrigatórios, audit trails |
| R08 | Técnico | Corrupção da base de dados MySQL | 2 | 5 | Alto (10) | Replicação, backups automatizados, testes mensais de restauro |
| R09 | Segurança | Vulnerabilidades de segurança na API | 3 | 4 | Alto (12) | Sanitização de input, rate limiting, configuração CORS |
| R10 | Compliance | Não conformidade com GDPR | 2 | 5 | Alto (10) | Minimização de dados, procedimentos de notificação de breach, audit logs |

## Análise Detalhada dos Riscos

### RISCO R01: Acesso SSH/VPN Não Autorizado

**Categoria**: Segurança - Controlo de Acesso

**Descrição**: Utilizadores não autorizados tentam obter acesso SSH ou VPN à infraestrutura do sistema.

**Probabilidade**: Média (3)
**Impacto**: Muito Alto (5)
**Risk Score**: 15 (Alto)

**Estratégias de Mitigação**:
1. **Implementação de VPN**: Acesso VPN obrigatório para todas as conexões remotas
2. **Restrições Temporais**: Restringir login às 08:00-22:00 (conforme US 3.5.5)
3. **Fail2ban**: Bloqueio automático de IP após tentativas falhadas
4. **Restrição de Rede**: Acesso apenas via rede DEI/VPN (conforme US 3.5.2)
5. **MFA**: Autenticação multi-fator para acesso administrativo
6. **Audit Logging**: Registo abrangente de todas as tentativas de acesso

**Risco Residual**:
- Probabilidade: Baixa (2)
- Impacto: Médio (3)
- Score Residual: 6 (Risco Baixo)

---

### RISCO R02: Falha no Deployment Automático

**Categoria**: Operacional - Deployment

**Descrição**: Pipeline CI/CD falha durante deployment automatizado, causando interrupção de serviço.

**Probabilidade**: Baixa (2)
**Impacto**: Alto (4)
**Risk Score**: 8 (Médio)

**Estratégias de Mitigação**:
1. **Rollback Automático**: Implementar rollback automático em caso de falha (conforme US 3.5.1)
2. **Testes Unitários**: Executar testes abrangentes antes do deployment
3. **Ambiente de Staging**: Testar deployments em staging antes de produção
4. **Health Checks**: Verificar saúde da aplicação após deployment
5. **Plano de Rollback**: Manter versão anterior funcional para rollback rápido
6. **Monitorização**: Monitorização em tempo real do processo de deployment

**Risco Residual**:
- Probabilidade: Muito Baixa (1)
- Impacto: Baixo (2)
- Score Residual: 2 (Risco Baixo)

---

### RISCO R03: Perda de Dados por Falha de Disco

**Categoria**: Técnico - Armazenamento de Dados

**Descrição**: Falha ou corrupção de disco causa perda permanente de dados operacionais críticos.

**Probabilidade**: Baixa (2)
**Impacto**: Muito Alto (5)
**Risk Score**: 10 (Médio)

**Estratégias de Mitigação**:
1. **Backups Incrementais Diários**: Backups incrementais automatizados diariamente (conforme US 3.5.8)
2. **Backups Completos Semanais**: Backup completo da base de dados semanalmente
3. **Armazenamento Off-site**: Armazenar backups em localização separada
4. **Encriptação**: Encriptar transmissão e armazenamento de backups
5. **Testes**: Testes mensais de restauro de backups
6. **RPO/WRT**: Recovery Point Objective 15 min, Work Recovery Time 2 horas
7. **Replicação**: Replicação em tempo real da base de dados MySQL

**Risco Residual**:
- Probabilidade: Muito Baixa (1)
- Impacto: Baixo (2)
- Score Residual: 2 (Risco Baixo)

---

### RISCO R04: Acesso a Dados Fora da Rede DEI

**Categoria**: Compliance - Controlo de Acesso

**Descrição**: Acesso não autorizado a dados a partir de fora da rede DEI viola políticas de segurança.

**Probabilidade**: Alta (4)
**Impacto**: Médio (3)
**Risk Score**: 12 (Alto)

**Estratégias de Mitigação**:
1. **Whitelist de IPs**: Implementar whitelist de IPs para acesso permitido (conforme US 3.5.2)
2. **Verificação de Sub-rede**: Verificar que pedidos originam da sub-rede DEI
3. **Requisito de VPN**: VPN obrigatória para todo o acesso externo
4. **Monitorização de Rede**: Monitorização em tempo real de tentativas de acesso
5. **Regras de Firewall**: Configurar firewall para bloquear tráfego não-DEI
6. **Audit Logging**: Registar todas as tentativas de acesso com IP de origem

**Risco Residual**:
- Probabilidade: Baixa (2)
- Impacto: Baixo (2)
- Score Residual: 4 (Risco Baixo)

---

### RISCO R07: Problemas de Qualidade de Dados

**Categoria**: Operacional - Gestão de Dados

**Descrição**: Entrada de dados imprecisa ou incompleta leva a agendamento e planeamento incorretos.

**Probabilidade**: Alta (4)
**Impacto**: Alto (4)
**Risk Score**: 16 (Alto)

**Estratégias de Mitigação**:
1. **Validação de Input**: Validação abrangente em formulários Angular e controllers ASP.NET Core
2. **Campos Obrigatórios**: Impor campos obrigatórios ao nível do formulário
3. **Validação IMO**: Impor validação de formato de número IMO (7 dígitos + dígito de verificação)
4. **Audit Trail**: Registar todas as alterações de dados com identificação de utilizador e timestamps
5. **Relatórios de Qualidade**: Auditorias regulares de qualidade de dados
6. **Formação**: Formação específica sobre padrões de entrada de dados
7. **Regras de Negócio**: Implementar domain-driven design com value objects

**Risco Residual**:
- Probabilidade: Média (3)
- Impacto: Médio (3)
- Score Residual: 9 (Risco Médio)

## Sumário de Riscos

### Distribuição de Riscos por Categoria

| Categoria | Alto | Médio | Baixo | Total |
|-----------|------|-------|-------|-------|
| Segurança | 4 | 0 | 0 | 4 |
| Operacional | 1 | 1 | 0 | 2 |
| Técnico | 2 | 0 | 0 | 2 |
| Compliance | 1 | 1 | 0 | 2 |
| **Total** | **8** | **2** | **0** | **10** |

### Sumário de Risco Residual (Após Mitigação)

| Nível de Risco | Contagem | Percentagem |
|----------------|----------|-------------|
| Alto | 0 | 0% |
| Médio | 1 | 10% |
| Baixo | 9 | 90% |

## Prioridades de Implementação

### Ações Imediatas (Semana 1-2)

1. **Implementar estratégia de backup** (R03, R08)
   - Configurar backups automatizados MySQL
   - Configurar armazenamento off-site de backups
   - Testar procedimentos de restauro de backups

2. **Configurar segurança de rede** (R01, R04)
   - Implementar whitelist de IPs
   - Configurar acesso VPN
   - Configurar fail2ban

3. **Estabelecer audit logging** (R01, R07, R10)
   - Implementar logging abrangente em ASP.NET Core
   - Configurar políticas de retenção de logs
   - Configurar monitorização de logs

### Ações de Curto Prazo (Mês 1)

1. **Implementar segurança de API** (R09)
   - Adicionar middleware de rate limiting
   - Configurar CORS para produção
   - Implementar security headers

2. **Implementar pipeline CI/CD** (R02)
   - Configurar deployment automatizado
   - Implementar rollback automático
   - Configurar health checks

3. **Configurar Keycloak HA** (R05)
   - Configurar clustering Keycloak
   - Configurar load balancing
   - Testar procedimentos de failover

### Ações de Médio Prazo (Mês 2-3)

1. **Implementar controlos de qualidade de dados** (R07)
   - Melhorar validação de input
   - Criar relatórios de qualidade de dados
   - Formar utilizadores sobre padrões de entrada de dados

2. **Conformidade GDPR** (R10)
   - Documentar atividades de processamento de dados
   - Implementar mecanismos de direitos dos titulares de dados
   - Realizar auditoria GDPR

3. **Hardening de segurança** (R06, R09)
   - Rever configuração de tokens
   - Realizar avaliação de segurança
   - Implementar medidas de segurança adicionais

### Ações Contínuas

- Verificação diária de backups
- Revisões semanais de logs de segurança
- Testes mensais de restauro de backups
- Exercícios trimestrais de disaster recovery
- Auditorias anuais de conformidade GDPR
- Monitorização e alertas contínuos

## Indicadores-Chave de Risco (KRIs)

1. **Disponibilidade do Sistema**: Meta 99.5% uptime
2. **Tentativas de Login Falhadas**: Limiar de alerta > 10 por hora
3. **Taxa de Sucesso de Backups**: Meta 100%
4. **Score de Qualidade de Dados**: Meta > 95% de precisão
5. **Incidentes de Segurança**: Meta 0 breaches bem-sucedidos
6. **Score de Conformidade GDPR**: Meta 100%

## Cronograma de Revisão

- **Semanal**: Rever logs de segurança e tentativas de acesso falhadas
- **Mensal**: Rever todos os KRIs e atualizar scores de risco
- **Trimestral**: Revisão abrangente de avaliação de riscos
- **Anual**: Atualização completa de avaliação de riscos com input de stakeholders

## Conclusão

Esta avaliação de riscos identifica 10 riscos críticos nas categorias de segurança, operacional, técnico e compliance. Através de estratégias de mitigação abrangentes, todos os riscos podem ser reduzidos a níveis aceitáveis:

- **0 Riscos Altos** permanecem após mitigação
- **1 Risco Médio** permanece (Problemas de Qualidade de Dados - requer gestão contínua)
- **9 Riscos Baixos** permanecem (risco residual aceitável)

As estratégias de mitigação aproveitam capacidades existentes do sistema (Keycloak, EF Core, VPN) e introduzem controlos adicionais para garantir resiliência operacional mantendo conformidade regulatória.

**Fatores-Chave de Sucesso:**
1. Implementação imediata de mitigações de alta prioridade
2. Monitorização e alertas contínuos
3. Testes regulares de procedimentos de backup e recovery
4. Formação contínua de staff e consciencialização
5. Revisões periódicas de avaliação de riscos

---

**Documento criado para US 3.5.6 - Sistema de Gestão Portuária Piraeus**

**Referências:**
- ISO 27001: Information Security Management
- ISO 22301: Business Continuity Management
- GDPR Regulation (EU) 2016/679
- OWASP: Web Application Security Best Practices

