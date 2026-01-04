# User Story 5 – SPA Load Balancing & Clustering

#### User Story realizada pelo aluno Simão Lopes (1220779)

### Enunciado

"As a Project Manager, I want the team to implement a justified clustering or load-balancing solution for the SPA deployment, so that the system can maintain availability under increased load or node failure."

**Acceptance Criteria:**
* The chosen approach (e.g., Nginx reverse proxy, container orchestration, or VM-level clustering) must be documented and justified.
* Failover and load distribution must be demonstrated under test conditions.
* Performance results and system behavior under simulated node failure must be recorded.

### Objetivo

Implementar uma arquitetura de alta disponibilidade para o Single Page Application (SPA) que garanta a resiliência do sistema e a distribuição eficiente de carga. O objetivo é eliminar pontos únicos de falha na camada de serviço HTTP e permitir maior capacidade de processamento de pedidos simultâneos, utilizando apenas os recursos existentes na VM sem dependências complexas de orquestração.

### Base Teórica

A solução adota uma abordagem de **Multi-Process Clustering com Nginx** dentro da mesma VM:

-   **Reverse Proxy / Load Balancer (Nginx - Porta 80):** Atua como ponto de entrada único. Recebe todos os pedidos externos e distribui-os pelos processos de backend (Workflows) configurados.
-   **Nós de Aplicação (Nginx - Portas 8081, 8082, 8083):** Múltiplos blocos de servidor ("Virtual Hosts") a correr em portas distintas, servindo a mesma aplicação SPA. Isto simula um ambiente de cluster onde o falhanço de um processo não compromete os outros.
-   **Distribuição Round-Robin:** O balanceador de carga alterna os pedidos sequencialmente entre as portas disponíveis, garantindo distribuição equitativa.
-   **Estabilidade e Simplicidade:** Evita a complexidade de gestão de contentores (Docker), aproveitando a robustez comprovada do Nginx para gerir concorrência e failover de socket.

---
### Implementação

#### 1. Configuração do Cluster Nginx (AC: Documented Approach)

Definição de um *Upstream* com 3 nós locais e configuração do Load Balancer principal.

**Ficheiro:** `frontend/nginx-cluster.conf`

```nginx
# Definição do Cluster de Backend
upstream backend {
    server 127.0.0.1:8081; # Nó 1
    server 127.0.0.1:8082; # Nó 2
    server 127.0.0.1:8083; # Nó 3
}

# 1. Load Balancer (Entry Point)
server {
    listen 80;
    
    location / {
        proxy_pass http://backend; # Encaminha para o cluster
        add_header X-Load-Balancer "Nginx-Cluster";
    }
}

# 2. Nós do Cluster (Exemplo Nó 1)
server {
    listen 8081;
    root /var/www/html; # Single Source of Truth para código fonte
    
    # Header para verificação de balanceamento (US5)
    add_header X-Backend-Port "8081";
    
    location / { try_files $uri $uri/ /index.html; }
}
# ... (Repete-se para 8082 e 8083)
```

#### 2. Atualização do Workflow de Deployment

Configuração do pipeline para injetar a configuração de cluster no servidor antes de recarregar o serviço.

**Ficheiro:** `.github/workflows/frontend-pipeline.yml`

```yaml
      - name: Deploy and Configure Nginx (vs1044)
        run: |
            # ... (transfer build files) ...
            
            # Deploy Load Balancer Config
            sshpass ... scp ... frontend/nginx-cluster.conf remote:/etc/nginx/conf.d/default.conf

            # Reload Nginx to apply changes
            sshpass ... ssh ... systemctl reload nginx
```

---
### Validação e Testes

A implementação foi validada focando-se na distribuição de tráfego pelas diferentes portas locais.

* #### Teste A: Verificação de Distribuição de Carga (Load Distribution)

Script automatizado (`verify_spa_lb.sh`) realiza múltiplos pedidos e conta as ocorrências de cada porta de backend.

**Script:** `asist/Sprint C/User Stories/US8/verify_spa_lb.sh`

**Resultado Esperado:**
Os pedidos devem ser servidos equitativamente pelas portas 8081, 8082 e 8083.

```text
Request 1: Served by node on port 8081
Request 2: Served by node on port 8082
Request 3: Served by node on port 8083
...
Summary of traffic distribution:
Port 8081: 7 requests
Port 8082: 6 requests
Port 8083: 7 requests
Total unique backend ports hit: 3
SUCCESS: Traffic is being distributed across multiple ports.
```

* #### Teste B: Resiliência (Simulated node failure)

O Nginx possui mecanismos passivos de *Health Check*. Se um socket (ex: 8081) deixar de responder, o Load Balancer redireciona o pedido para o próximo (8082) automaticamente, garantindo disponibilidade contínua sem intervenção manual.