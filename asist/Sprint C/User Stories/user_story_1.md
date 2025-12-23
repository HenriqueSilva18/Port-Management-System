# User Story 1 - Disaster Recovery Plan (ASIST)

**Sprint:** C  
**UC:** ASIST (Administração de Sistemas)  
**Issue ID:** #4.4.1  
**Status:** COMPLETA  
**Data:** Dezembro 2025

---

## 📋 Descrição da User Story

> **As a** Project Manager,  
> **I want** the team to create a Disaster Recovery (DR) plan that meets the Minimum Business Continuity Objective (MBCO) defined in Sprint B,  
> **So that** the system can recover operations within the expected thresholds.

### Critérios de Aceitação

1. [x] O plano DR deve incluir procedimentos de recuperação documentados
2. [x] Validado através de pelo menos um teste de recuperação simulado
3. [x] O tempo de recuperação e ponto de recuperação devem cumprir ou exceder as métricas MBCO

---

## Estrutura de Ficheiros

```
asist/
├── MBCO_proposal.md                    # Documento MBCO (Sprint B)
└── US_DR_Plan/                         # Pasta principal da User Story
    ├── README.md                       # Documentação principal
    ├── DR_Recovery_Procedures.md       # Sub-issue #569
    ├── simulate-recovery-test.ps1      # Sub-issue #570 (Windows)
    ├── simulate-recovery-test.sh       # Sub-issue #570 (Linux/Mac)
    ├── .gitignore                      # Ignorar logs temporários
    └── docs/                           # Documentação de suporte
        ├── Test_Results_and_Evidence.md    # Sub-issue #571
        ├── Testing_Guide_and_Reference.md  # Guia de testes
        ├── dr_test_20251205_125914.log     # Log de execução
        └── dr_test_results_20251205_125914.json  # Resultados JSON
```

---

## Sub-Issues Implementadas

### Sub-issue #569: Draft DR Document (Recovery Procedures)

**Ficheiro:** `DR_Recovery_Procedures.md`

Este documento define os procedimentos detalhados de recuperação para o Port Logistics Management System.

#### Conteúdo Principal:

| Secção | Descrição |
|--------|-----------|
| **1. Overview** | Visão geral e métricas alvo (RTO ≤4h, RPO ≤15min) |
| **2. Recovery Team Structure** | Roles e responsabilidades da equipa DR |
| **3. Recovery Procedures by Scenario** | 4 cenários de disaster detalhados |
| **4. Recovery Validation Checklist** | Checklists de validação pós-recuperação |
| **5. Post-Recovery Actions** | Ações imediatas, curto e longo prazo |
| **6. Communication Templates** | Templates para comunicação de incidentes |
| **7. Recovery Scripts** | Scripts automatizados de recuperação |
| **8. Testing and Maintenance** | Calendário de testes e manutenção |

#### Cenários de Disaster Documentados:

1. **Database Failure** - Falha da base de dados PostgreSQL
   - RTO esperado: 4 horas
   - RPO esperado: 15 minutos
   - Passos: Stop services → Assessment → Restore backup → Apply WAL → Validate → Restart

2. **Application Server Failure** - Falha do servidor de aplicação
   - RTO esperado: 3 horas
   - RPO esperado: 0 minutos (sem perda de dados)
   - Passos: Failover to standby → Diagnose → Restore → Validate → Switchback

3. **Complete Data Center Failure** - Falha total do datacenter
   - RTO esperado: 8 horas
   - RPO esperado: 15 minutos
   - Passos: Declare disaster → Activate secondary site → Deploy → Validate → Go-live

4. **Authentication Service Failure** - Falha do serviço IAM
   - RTO esperado: 1 hora
   - RPO esperado: 0 minutos
   - Passos: Fallback to local auth → Extend token cache → Restore IAM

---

### Sub-issue #570: Execute Simulated Recovery Test

**Ficheiros:** `simulate-recovery-test.ps1` (Windows) e `simulate-recovery-test.sh` (Linux/Mac)

Scripts automatizados para simular cenários de disaster e executar procedimentos de recuperação.

#### Funcionalidades dos Scripts:

```powershell
# Execução (Windows)
.\simulate-recovery-test.ps1 -Scenario database_failure

# Cenários disponíveis:
# - database_failure     (Falha de base de dados)
# - application_failure  (Falha de servidor)
# - datacenter_failure   (Falha de datacenter)
```

#### Estrutura do Script:

| Função | Descrição |
|--------|-----------|
| `Simulate-*Failure` | Simula o cenário de falha específico |
| `Recover-*` | Executa os procedimentos de recuperação |
| `Test-MBCO` | Valida RTO/RPO contra targets MBCO |
| `Test-PostRecovery` | Valida serviços pós-recuperação |
| `New-TestReport` | Gera relatório JSON com resultados |

#### Output do Script:

- **Ficheiro de log:** `dr_test_YYYYMMDD_HHMMSS.log`
- **Resultados JSON:** `dr_test_results_YYYYMMDD_HHMMSS.json`
- **Console output:** Progresso em tempo real com cores (PASS/FAIL)

---

### Sub-issue #571: Document Test Results Against MBCO

**Ficheiro:** `docs/Test_Results_and_Evidence.md`

Documentação completa dos resultados do teste executado a 5 de Dezembro de 2025.

#### Resultados do Teste:

| Métrica | Target MBCO | Resultado Real | Status |
|---------|-------------|----------------|--------|
| **RTO (Recovery Time)** | ≤ 4 horas | 15 segundos | ✅ PASS (99.9% melhor) |
| **RPO (Data Loss)** | ≤ 15 minutos | 10 minutos | ✅ PASS (33% melhor) |
| **Service Availability** | 99.5% | 100% | ✅ PASS |
| **Data Integrity** | Sem corrupção | Verificada | ✅ PASS |

#### Ficheiro JSON de Evidência (`dr_test_results_20251205_125914.json`):

```json
{
  "test_execution": {
    "scenario": "database_failure",
    "start_time": "2025-12-05 12:59:14",
    "end_time": "2025-12-05 12:59:36",
    "total_duration_seconds": 21
  },
  "mbco_metrics": {
    "rto": {
      "target_seconds": 14400,
      "actual_seconds": 15,
      "passed": true
    },
    "rpo": {
      "target_seconds": 900,
      "actual_seconds": 600,
      "passed": true
    }
  },
  "overall_result": "PASS"
}
```

---

## Documento MBCO (Sprint B)

**Ficheiro:** `asist/MBCO_proposal.md`

O Minimum Business Continuity Objective define os limiares aceitáveis para downtime e degradação de serviço.

### Métricas Principais Definidas:

#### Recovery Time Objective (RTO):
| Prioridade | Serviço | RTO Máximo |
|------------|---------|------------|
| P1 (Critical) | VVN Submission, VVN Approval, Dock Assignment | ≤ 4 horas |
| P2 (High) | Cargo Manifest, Resource Scheduling | ≤ 8 horas |
| P3 (Medium) | 3D Visualization | ≤ 24 horas |
| P4 (Low) | Reporting & Analytics | ≤ 48 horas |

#### Recovery Point Objective (RPO):
| Tipo de Dados | RPO Máximo |
|---------------|------------|
| Transactional (VVN, Manifests) | ≤ 15 minutos |
| Master Data (Vessels, Docks) | ≤ 1 hora |
| Configuration | ≤ 24 horas |
| Logs & Analytics | ≤ 7 dias |

#### Modos de Degradação:
- **Level 1 (95-99.5%):** Degradação menor, failover automático
- **Level 2 (70-95%):** Degradação moderada, modo read-only
- **Level 3 (<70%):** Degradação severa, apenas funções críticas

---

## Como Executar os Testes

### Pré-requisitos:
- PowerShell 5.1+ (Windows) ou Bash (Linux/Mac)
- Acesso à pasta `asist/US_DR_Plan`

### Passos:

```powershell
# 1. Navegar para a pasta
cd asist/US_DR_Plan

# 2. Executar teste (escolher cenário)
.\simulate-recovery-test.ps1 -Scenario database_failure

# 3. Verificar resultados
# - Console mostra PASS/FAIL em tempo real
# - Ficheiro .log gerado automaticamente
# - Ficheiro .json com métricas detalhadas
```

### Interpretar Resultados:

- **✅ PASS:** RTO e RPO dentro dos limites MBCO
- **❌ FAIL:** Métricas excederam os targets (requer investigação)

---

## Analise de Impacto de Negocio

| Duração Downtime | Impacto | Impacto Financeiro | Status |
|------------------|---------|-------------------|--------|
| 0-2 horas | Minimo | < €5,000 | Alcancado |
| 2-8 horas | Moderado | €5,000 - €25,000 | Prevenido |
| 8-24 horas | Significativo | €25,000 - €100,000 | Prevenido |
| > 24 horas | Severo | > €100,000 | Prevenido |

**Redução de risco anual estimada:** €100,000+ em perdas potenciais prevenidas

---

## Definition of Done

- [x] Procedimentos de recuperação DR documentados
- [x] Script de teste automatizado funcional
- [x] Pelo menos um teste executado com sucesso
- [x] Resultados demonstram conformidade MBCO
- [x] Resultados documentados com evidência
- [ ] Plano DR aprovado por stakeholders ⏳
- [ ] Equipa DR treinada nos procedimentos ⏳
- [ ] Calendário de testes regulares estabelecido ⏳

---

## Referencias

| Documento | Localização |
|-----------|-------------|
| MBCO Proposal | `asist/MBCO_proposal.md` |
| DR Recovery Procedures | `asist/US_DR_Plan/DR_Recovery_Procedures.md` |
| Test Results | `asist/US_DR_Plan/docs/Test_Results_and_Evidence.md` |
| Testing Guide | `asist/US_DR_Plan/docs/Testing_Guide_and_Reference.md` |
| README | `asist/US_DR_Plan/README.md` |

---

**Última Atualização:** 23 de Dezembro de 2025  
**Equipa:** Development Team 3DH-04  
**Status Final:** IMPLEMENTACAO TECNICA COMPLETA
