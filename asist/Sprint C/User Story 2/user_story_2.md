# Documento de Requisitos e Justificação de Infraestrutura
**Port Logistics Management System**  
**Sprint 3**  
**User Story 2**  
**Objetivo**: Garantir que o sistema pode atingir um Maximum Tolerable Downtime de 20 minutos.  
**Data**: 6 de dezembro de 2025

## 1. Arquitetura de Infraestrutura Proposta
Para cumprir o MTD de 20 minutos, é proposta uma arquitetura em cluster com redundância que elimina pontos únicos de falha e permite tempos de recuperação reduzidos.

### 1.1 Componentes da Solução
**Load Balancer**  
Tecnologia: HAProxy com Keepalived (VIP).  
Função: Distribuição de tráfego e deteção de falhas.

**Camada de Aplicação**  
Configuração: Dois ou mais nós em modo ativo-ativo.  
Função: Processamento de pedidos com failover imediato.

**Camada de Dados (Base de Dados)**  
Tecnologia: PostgreSQL com Streaming Replication.  
Configuração: Primário + réplica em standby.  
Failover: Promoção automática ou manual da réplica.

**Armazenamento Partilhado**  
Tecnologia: NFS ou NAS.  
Função: Sincronização de ficheiros e uploads entre nós.

## 2. Justificação Técnica
A abordagem escolhida permite tempos de recuperação (RTO) e pontos de recuperação (RPO) compatíveis com o MTD de 20 minutos.

### 2.1 Análise de Failover
**Falha na Aplicação**  
Health checks do HAProxy detetam falha e removem o nó.  
Tempo de recuperação: menos de 5 segundos.

**Falha na Base de Dados**  
RPO: segundos devido à replicação.  
RTO: menos de 2 minutos através de promoção da réplica.

**Falha no Load Balancer**  
Keepalived transfere o VIP para o nó secundário.  
Tempo de recuperação: menos de 10 segundos.

## 3. Avaliação de Impacto
### 3.1 Custos
A duplicação dos componentes aumenta o custo, mas evita períodos de indisponibilidade cujo impacto é superior.

### 3.2 Performance
Beneficia de distribuição de carga e possibilidade de offloading de leitura para a réplica.

### 3.3 Manutenibilidade
A arquitetura permite atualizações faseadas sem interromper serviço.

## 4. Requisitos de Ajuste
- Implementação de servidor HAProxy com VIP redundante.  
- Configuração de stickiness via cookies ou stick-tables.  
- Montagem de NFS em rede interna isolada.  
- Testes regulares de failover e verificação de logs.

## 5. Conclusão
A arquitetura proposta cumpre o MTD definido, elimina pontos únicos de falha e fornece uma base robusta para operações contínuas.
