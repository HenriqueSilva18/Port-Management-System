# User Story 2 – Documentação e Justificação da Infraestrutura para MTD de 20 Minutos

#### User Story realizada pelo aluno Henrique Silva (1240588)

---

## 1. Enunciado

> *As a Project Manager, I want the team to document and justify the infrastructure requirements (and adjustments) that enable the system to achieve a Maximum Tolerable Downtime (MTD) of 20 minutes, so that the solution aligns with critical availability requirements.*

---

## 2. Objetivo

O objetivo deste relatório é documentar e justificar uma arquitetura de infraestrutura capaz de garantir que, perante a falha de qualquer componente crítico do sistema, o tempo máximo de indisponibilidade não ultrapassa os **20 minutos (MTD)**. A solução proposta visa eliminar pontos únicos de falha (SPOF), permitir failover rápido e automático, e assegurar a continuidade operacional de um sistema distribuído baseado em múltiplos serviços.

---

## 3. Base Teórica

### 3.1 Tolerância a Falhas e Failover

A tolerância a falhas é a capacidade de um sistema continuar operacional apesar da falha de um ou mais componentes. Para tal, são necessários:

* Redundância de componentes críticos
* Mecanismos automáticos de deteção de falhas
* Failover rápido para componentes alternativos
* Sincronização de estado quando aplicável

### 3.2 Load Balancing

O load balancing permite utilizar simultaneamente vários componentes redundantes, distribuindo a carga e aumentando a disponibilidade. Em caso de falha de um nó, este é removido automaticamente do conjunto de nós ativos.

### 3.3 Clustering e Alta Disponibilidade

Um cluster é um conjunto de servidores que funciona como uma única entidade lógica. Os clientes acedem ao sistema através de um ponto único de entrada, como um IP virtual ou um nome DNS, sendo o tráfego distribuído internamente entre os nós disponíveis.

---

## 4. Arquitetura Atual do Sistema

### 4.1 Componentes Existentes

A arquitetura atual é composta por **7 máquinas virtuais**:

* **Frontend:** 1 VM (SPA)
* **Backends:** 3 VMs (.NET, Node.js, Prolog)
* **Bases de Dados:** 2 VMs (MySQL e MongoDB)
* **Autenticação:** 1 VM (Keycloak)

### 4.2 Identificação de SPOFs

Todos os componentes da arquitetura atual constituem pontos únicos de falha. A falha de qualquer VM implica indisponibilidade do serviço correspondente, exigindo intervenção manual e restauro a partir de snapshots ou backups.

### 4.3 Estimativa de Recuperação Atual

Processo típico de recuperação manual:

* Deteção e diagnóstico: 5–10 minutos
* Restauro ou reinício da VM: 15–30 minutos
* Validação do serviço: 5 minutos

**Tempo total estimado:** 25–50 minutos

**Conclusão:** A arquitetura atual **não cumpre** o MTD de 20 minutos.

---

## 5. Arquitetura Proposta para Alta Disponibilidade

### 5.1 Princípios da Solução

A arquitetura proposta baseia-se nos seguintes princípios:

* Redundância em todas as camadas críticas
* Failover automático e rápido
* Eliminação completa de SPOFs
* Utilização eficiente dos recursos através de load balancing

### 5.2 Visão Geral da Arquitetura

* Load balancer redundante com IP virtual
* Duplicação de todos os serviços de aplicação
* Clusterização dos serviços críticos
* Replicação das bases de dados
* Armazenamento partilhado para ficheiros comuns

---

## 6. Componentes da Arquitetura HA

### 6.1 Camada de Acesso – Load Balancer

**Tecnologias:** HAProxy + Keepalived
**Configuração:** 2 VMs com IP Virtual (VIP)

* O HAProxy distribui tráfego entre os vários backends
* O Keepalived gere o failover do VIP
* Health checks periódicos removem automaticamente nós falhados

**RTO estimado:** < 10 segundos

---

### 6.2 Frontend

**Configuração:** 2 VMs ativas

* Conteúdo idêntico em ambas as VMs
* Load balancing via HAProxy
* Failover transparente para o utilizador

**RTO estimado:** < 5 segundos

---

### 6.3 Backends (.NET, Node.js, Prolog)

**Configuração:** 2 VMs por serviço

* Aplicações stateless
* Health checks através de endpoints dedicados
* Load balancing round-robin

**RTO estimado:** < 5 segundos

---

### 6.4 Autenticação – Keycloak

**Configuração:** Cluster de 2 nós

* Cache distribuída para replicação de sessões
* Base de dados dedicada em alta disponibilidade
* Affinity configurada no load balancer

**RTO estimado:** < 5 segundos

---

### 6.5 Bases de Dados

#### MySQL

* Replicação Primary–Replica
* Promoção automática ou manual da réplica

**RTO estimado:** 30 segundos a 2 minutos

#### MongoDB

* Replica Set com 1 Primary e 2 Secondary
* Eleição automática de novo Primary

**RTO estimado:** < 30 segundos

---

### 6.6 Armazenamento Partilhado

**Tecnologia:** NFS com RAID

* Garante consistência de ficheiros entre nós
* Proteção contra falha de disco

**Nota:** Em ambientes mais críticos pode ser substituído por storage distribuído.

---

## 7. Garantia do MTD de 20 Minutos

Para uma avaliação realista e defensável, consideram-se dois cenários distintos: **operação normal** e **cenário de desastre**. Os valores apresentados resultam de configurações típicas de sistemas de alta disponibilidade e de tempos observados em ambientes reais e académicos.

### 7.1 Cenário Normal (Falhas Isoladas)

| Componente    | Tipo de Falha       | Mecanismo de Recuperação        | RTO Estimado |
| ------------- | ------------------- | ------------------------------- | ------------ |
| Load Balancer | Queda de nó HAProxy | Failover automático do VIP      | < 10 s       |
| Frontend      | Crash de serviço/VM | Health checks + remoção do pool | < 5 s        |
| Backends      | Crash de serviço/VM | Health checks + load balancing  | < 5 s        |
| Keycloak      | Queda de instância  | Cluster redundante              | < 5 s        |
| MongoDB       | Falha do Primary    | Eleição automática              | < 30 s       |
| MySQL         | Falha do Primary    | Promoção automática da réplica  | 30 s – 2 min |

**RTO máximo no cenário normal:** ~2 minutos

### Justificação dos Tempos no Cenário Normal

Os tempos de recuperação na ordem dos segundos resultam da utilização de *health checks* frequentes e mecanismos de failover automático. Nestes casos, o serviço não é restaurado, mas sim removido do caminho do tráfego, sendo imediatamente substituído por instâncias redundantes já ativas. Assim, não existe tempo de arranque, restauro ou sincronização pesada, o que explica os valores reduzidos de RTO.

---

### 7.2 Cenário de Desastre (Falhas Graves)

| Componente     | Tipo de Falha                     | Mecanismo de Recuperação         | RTO Estimado |
| -------------- | --------------------------------- | -------------------------------- | ------------ |
| Infraestrutura | Corrupção total de VM             | Ativação de nó standby / mirror  | < 15 min     |
| MySQL          | Falha crítica com promoção manual | Promoção manual + reconfiguração | < 2 min      |

**RTO máximo no cenário de desastre:** ~17 minutos

### Justificação dos Tempos no Cenário de Desastre

Os tempos mais elevados correspondem a falhas graves de infraestrutura, como corrupção do sistema operativo ou falha completa de uma máquina virtual. Nestes cenários, é necessária a ativação de nós standby previamente configurados, validação manual do serviço e eventual reconfiguração de dependências. Apesar de envolverem intervenção humana limitada, estes procedimentos são significativamente mais rápidos do que um restauro completo a partir de backups, permitindo manter o tempo total de recuperação abaixo do MTD definido.

---

## 8. Avaliação de Impacto

### 8.1 Impacto no Custo

* Aumento do número de VMs de 7 para cerca de 18–20
* Crescimento significativo dos custos de infraestrutura

**Justificação:** O custo adicional é compensado pela redução de perdas financeiras associadas a downtime e incumprimento de SLAs.

---

### 8.2 Impacto na Performance

* Melhoria da capacidade total do sistema
* Distribuição de carga entre múltiplos nós
* Possibilidade de distribuir leituras nas bases de dados

**Resultado:** Sistema mais rápido e escalável.

---

### 8.3 Impacto na Manutenibilidade

* Maior complexidade operacional
* Necessidade de monitorização e automação

**Benefícios:**

* Atualizações sem downtime (rolling updates)
* Manutenção isolada por nó
* Maior previsibilidade do sistema

---

## 9. Conclusão

A arquitetura proposta elimina todos os pontos únicos de falha identificados na infraestrutura inicial e introduz mecanismos de failover automático capazes de garantir um **MTD inferior a 20 minutos**. Ao considerar tanto cenários normais como cenários de desastre, demonstra-se que a solução é tecnicamente robusta, realista e alinhada com os requisitos de disponibilidade de um sistema de missão crítica.
