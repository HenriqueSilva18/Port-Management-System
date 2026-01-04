# Port Logistics and Software Engineering Glossary

## Port Logistics System Terms

| Term | Definition (English) | Definição (Português) |
|------|---------------------|----------------------|
| Activation Link | Unique URL sent to a user's email for first-time system access, requiring IAM authentication to complete the activation process. | URL único enviado para o email de um utilizador para acesso inicial ao sistema, requerendo autenticação IAM para completar o processo de ativação. |
| Approval / Rejection | Decision by the Port Authority Officer on a Vessel Visit Notification. Rejections must include a reason (e.g., missing data or dock unavailability). | Decisão do Oficial da Autoridade Portuária sobre uma Notificação de Visita de Navio. Rejeições devem incluir um motivo (ex: dados em falta ou indisponibilidade de cais). |
| Authentication | Process of verifying a user's identity through an external IAM provider using protocols like OAuth2/OpenID Connect. | Processo de verificação da identidade de um utilizador através de um fornecedor IAM externo usando protocolos como OAuth2/OpenID Connect. |
| Authorization | Internal system process that determines which features and data each user can access based on their assigned role (RBAC/ABAC). | Processo interno do sistema que determina quais funcionalidades e dados cada utilizador pode aceder com base no seu papel atribuído (RBAC/ABAC). |
| Backup Strategy | Systematic approach defining backup frequency, retention policy, and storage location to minimize RPO and WRT in case of system failure. | Abordagem sistemática que define frequência de backup, política de retenção e localização de armazenamento para minimizar RPO e WRT em caso de falha do sistema. |
| Bay / Row / Tier | Container placement coordinates onboard: bay (lengthwise), row (width), tier (height). | Coordenadas de posicionamento de contentores a bordo: bay (comprimento), row (largura), tier (altura). |
| Berth Position | Specific location along a dock where a vessel is moored during port operations. Used for precise vessel positioning in 3D visualization. | Localização específica ao longo de um cais onde um navio é amarrado durante operações portuárias. Usado para posicionamento preciso do navio em visualização 3D. |
| Business Continuity | Organizational capability to maintain essential functions during and after a disaster or disruption. | Capacidade organizacional de manter funções essenciais durante e após um desastre ou interrupção. |
| Camera Control | Mouse-based interaction allowing users to orbit (right-click-drag) and dolly (wheel) the perspective camera in the 3D scene. | Interação baseada no rato que permite aos utilizadores orbitar (clique-direito-arrastar) e aproximar/afastar (roda) a câmara perspetiva na cena 3D. |
| Capacity (TEUs) | Capacity of a vessel, storage area, or resource measured in "Twenty-foot Equivalent Units." | Capacidade de um navio, área de armazenamento ou recurso medida em "Unidades Equivalentes de Vinte Pés". |
| Capacities/Occupancy Rule | A Storage Area's occupancy cannot exceed its maximum capacity. | A ocupação de uma Área de Armazenamento não pode exceder a sua capacidade máxima. |
| Cargo Manifest | Structured data for containers to unload/load (ISO 6346 ID, description, cargo type, position). Types: Unloading Manifest and Loading Manifest. | Dados estruturados de contentores para descarregar/carregar (ID ISO 6346, descrição, tipo de carga, posição). Tipos: Manifesto de Descarga e Manifesto de Carga. |
| Citizen ID | National ID of a Representative (shipping agent contact). | Identificação nacional de um Representante (contacto do agente marítimo). |
| Computational Complexity | Analysis of algorithm performance and scalability under different problem sizes, determining efficiency and feasibility. | Análise do desempenho e escalabilidade do algoritmo sob diferentes tamanhos de problema, determinando eficiência e viabilidade. |
| Complementary Task | Additional operation required during vessel stay (e.g., cleaning, repairs). | Tarefa adicional necessária durante a estadia do navio (ex: limpeza, reparações). |
| Container | Standard identifier (3-letter owner, 1 category, 6-digit serial + 1 check digit) compliant with ISO 6346:2022. | Identificador padrão (3 letras proprietário, 1 categoria, 6 dígitos série + 1 dígito verificação) em conformidade com ISO 6346:2022. |
| Container Yard | Open storage area for stacking containers, typically organized in a grid pattern with defined slots. | Área de armazenamento aberta para empilhar contentores, tipicamente organizada em padrão de grelha com slots definidos. |
| Crane Allocation | Process of assigning cranes (single or multiple) to vessel operations to minimize departure delays. | Processo de atribuição de guindastes (único ou múltiplos) a operações de navios para minimizar atrasos de partida. |
| Crew | Information (e.g., captain, crew count, safety officers) required for compliance and safety operations. | Informação (ex: capitão, número de tripulantes, oficiais de segurança) necessária para operações de conformidade e segurança. |
| Data Breach | Security incident involving unauthorized access, disclosure, or loss of personal data requiring notification under GDPR. | Incidente de segurança envolvendo acesso não autorizado, divulgação ou perda de dados pessoais que requer notificação sob RGPD. |
| Deployment Pipeline | Automated process for deploying system modules to controlled environments with validation steps. | Processo automatizado para implementar módulos do sistema em ambientes controlados com etapas de validação. |
| Distances (Dock–Storage) | Manual data relating docks to storage areas, supporting logistics and optimization. | Dados manuais relacionando cais a áreas de armazenamento, apoiando logística e otimização. |
| Dock (Quay) | Physical berth with ID, name/location, physical characteristics (length, depth, max draft), and allowed vessel types. | Cais físico com ID, nome/localização, características físicas (comprimento, profundidade, calado máximo) e tipos de navios permitidos. |
| Dock Assignment Algorithm | Algorithm (Port Authority level) that assigns a dock to an approved vessel based on constraints (e.g., size, capacity, timing). | Algoritmo (nível Autoridade Portuária) que atribui um cais a um navio aprovado com base em restrições (ex: tamanho, capacidade, tempo). |
| ETA (Estimated Time of Arrival) | Expected date and time when a vessel will arrive at the port. | Data e hora esperadas quando um navio irá chegar ao porto. |
| ETD (Estimated Time of Departure) | Expected date and time when a vessel will depart from the port. | Data e hora esperadas quando um navio irá partir do porto. |
| Feedback Messages | User interface elements showing success confirmations, validation errors, loading indicators, or error messages. | Elementos de interface de utilizador mostrando confirmações de sucesso, erros de validação, indicadores de carregamento ou mensagens de erro. |
| GDPR Compliance | Adherence to General Data Protection Regulation requirements for personal data processing, consent, and breach notification. | Aderência aos requisitos do Regulamento Geral de Proteção de Dados para processamento de dados pessoais, consentimento e notificação de violações. |
| Greedy Strategy | Heuristic algorithm approach making locally optimal choices at each step to efficiently find good (non-optimal) solutions. | Abordagem algorítmica heurística fazendo escolhas localmente ótimas em cada passo para encontrar eficientemente boas soluções (não ótimas). |
| Heuristic Algorithm | Problem-solving approach prioritizing computational efficiency over optimality, suitable for large-scale or time-constrained scenarios. | Abordagem de resolução de problemas priorizando eficiência computacional sobre otimalidade, adequada para cenários de grande escala ou com restrições de tempo. |
| Human Resources (Operating Staff) | Operational staff with ID, name, email, phone, qualifications, operational window, and status (available/unavailable). | Pessoal operacional com ID, nome, email, telefone, qualificações, janela operacional e estado (disponível/indisponível). |
| IAM (Identity & Access Management) | External authentication (OIDC/OAuth2); internal authorization (RBAC). | Autenticação externa (OIDC/OAuth2); autorização interna (RBAC). |
| IMO (International Maritime Organization) Number | Unique vessel identifier (7 digits + check digit). Validation is mandatory for registration. | Identificador único de navio (7 dígitos + dígito de verificação). Validação é obrigatória para registo. |
| Incident | Unexpected event requiring documentation (e.g., accident, damage). | Evento inesperado requerendo documentação (ex: acidente, danos). |
| Incident Type | Classification of incidents (e.g., Personal Injury, Cargo Damage). | Classificação de incidentes (ex: Lesão Pessoal, Danos de Carga). |
| JSON | Format for REST API communication and 3D scene data exchange. | Formato para comunicação REST API e troca de dados de cena 3D. |
| KPIs (Key Performance Indicators) | Metrics used to evaluate efficiency (e.g., throughput, occupancy) at different management levels. | Métricas usadas para avaliar eficiência (ex: rendimento, ocupação) em diferentes níveis de gestão. |
| Leadership Style | Managerial approach affecting organizational culture, communication, motivation, and decision-making. | Abordagem de gestão afetando cultura organizacional, comunicação, motivação e tomada de decisão. |
| Legal Basis | Justification under data protection law for processing personal data (e.g., consent, contract, legitimate interest). | Justificação sob lei de proteção de dados para processar dados pessoais (ex: consentimento, contrato, interesse legítimo). |
| Lighting (3D) | Scene illumination using ambient and directional lights to ensure visibility and enhance depth perception. | Iluminação de cena usando luzes ambientes e direcionais para garantir visibilidade e melhorar perceção de profundidade. |
| Loading Manifest | Cargo manifest listing containers to be loaded onto a vessel for departure with target positions. | Manifesto de carga listando contentores a serem carregados num navio para partida com posições alvo. |
| Logistics Operator | Role defining operational tasks (unloading/loading), sequencing, and resource allocation (cranes, trucks, staff). | Papel definindo tarefas operacionais (descarga/carga), sequenciamento e alocação de recursos (guindastes, camiões, pessoal). |
| MBCO (Minimum Business Continuity Objective) | Formally established thresholds for acceptable downtime and minimum service capacity during disruptions. | Limiares formalmente estabelecidos para tempo de inatividade aceitável e capacidade mínima de serviço durante interrupções. |
| Manifest Entry | A single line in a cargo manifest: container (ISO code), description/type, position (bay/row/tier), and destination/origin. | Uma linha única num manifesto de carga: contentor (código ISO), descrição/tipo, posição (bay/row/tier) e destino/origem. |
| Multi-Crane Scheduling | Scheduling approach allowing multiple cranes per vessel when single-crane allocation cannot eliminate delays. | Abordagem de agendamento permitindo múltiplos guindastes por navio quando alocação de guindaste único não pode eliminar atrasos. |
| Multilingual Support | System capability to operate in multiple languages (minimum English and Portuguese). | Capacidade do sistema de operar em múltiplas línguas (mínimo Inglês e Português). |
| Nationality (VO) | Nationality of a Representative or crew member. | Nacionalidade de um Representante ou membro da tripulação. |
| Network Access Control | Security measure restricting system access to clients connected via DEI internal network or VPN. | Medida de segurança restringindo acesso ao sistema a clientes conectados via rede interna DEI ou VPN. |
| Notification Requirements | GDPR-mandated procedures for reporting data breaches to supervisory authorities and affected individuals within specified deadlines. | Procedimentos mandatados pelo RGPD para reportar violações de dados a autoridades supervisoras e indivíduos afetados dentro de prazos especificados. |
| OAuth2/OpenID Connect | Industry-standard protocols for secure authentication via external IAM providers. | Protocolos padrão da indústria para autenticação segura via fornecedores IAM externos. |
| Operation Plan | Operational strategy defining sequence of tasks for vessel handling. | Estratégia operacional definindo sequência de tarefas para manuseamento do navio. |
| Operational Window | Weekly availability of resources or staff (e.g., Mon–Fri 08:00–20:00). Used for scheduling feasibility. | Disponibilidade semanal de recursos ou pessoal (ex: Seg-Sex 08:00–20:00). Usado para viabilidade de agendamento. |
| Organization (Shipping Agent) | Entity with Identifier (e.g., "ORG1234…"), names, address, Tax Number, and at least one Representative. | Entidade com Identificador (ex: "ORG1234…"), nomes, morada, Número Fiscal e pelo menos um Representante. |
| Owner/Operator (Vessel) | Entity owning or operating the vessel registered in the system. | Entidade proprietária ou operadora do navio registado no sistema. |
| Personal Data | Any information relating to an identified or identifiable individual, subject to GDPR protection. | Qualquer informação relacionada com um indivíduo identificado ou identificável, sujeita à proteção RGPD. |
| PESTEL / Porter / VRIO / SWOT | Analytical tools used for management analysis in Sprint A. | Ferramentas analíticas usadas para análise de gestão no Sprint A. |
| Phone (VO) | Telephone contact for notifications and authentication. | Contacto telefónico para notificações e autenticação. |
| Planning & Scheduling Module | Dedicated back-end service providing algorithms for operational planning via REST API without persisting data. | Serviço back-end dedicado fornecendo algoritmos para planeamento operacional via REST API sem persistir dados. |
| Port Authority Officer | Role responsible for approving/rejecting VVNs, assigning docks, and managing port records. | Papel responsável por aprovar/rejeitar VVNs, atribuir cais e gerir registos portuários. |
| Port Infrastructure | Physical structures of the port including docks, storage areas, warehouses, and operational facilities. | Estruturas físicas do porto incluindo cais, áreas de armazenamento, armazéns e instalações operacionais. |
| Port Layout | Spatial configuration of port elements including positions, dimensions, and relationships between infrastructure components. | Configuração espacial de elementos portuários incluindo posições, dimensões e relações entre componentes de infraestrutura. |
| Public Folder | Shared directory accessible to all authenticated users for viewing port regulations, reports, and statistics. | Diretório partilhado acessível a todos os utilizadores autenticados para visualizar regulamentos portuários, relatórios e estatísticas. |
| Qualification | Competence/certification (e.g., "STS Crane Operator," "Truck Driver") required to operate specific resources. | Competência/certificação (ex: "Operador de Guindaste STS," "Motorista de Camião") necessária para operar recursos específicos. |
| Queue / Scheduling | Sequencing and allocation of tasks during loading/unloading, respecting dependencies and resource limits. | Sequenciamento e alocação de tarefas durante carga/descarga, respeitando dependências e limites de recursos. |
| RBAC (Role-Based Access Control) | Access control mechanism based on user roles (Officer, Agent, Operator, Admin). | Mecanismo de controlo de acesso baseado em papéis de utilizador (Oficial, Agente, Operador, Admin). |
| Representative | Authorized contact of a shipping agent organization; belongs to one Organization. | Contacto autorizado de uma organização de agente marítimo; pertence a uma Organização. |
| ReSOLVE Strategies | Circular economy framework (Regenerate, Share, Optimize, Loop, Virtualize, Exchange) for sustainable practices. | Framework de economia circular (Regenerar, Partilhar, Otimizar, Circular, Virtualizar, Trocar) para práticas sustentáveis. |
| Resource (Physical) | Equipment (cranes, trucks, etc.) with code, capacity, setup time, operational window, and qualification requirements. | Equipamento (guindastes, camiões, etc.) com código, capacidade, tempo de preparação, janela operacional e requisitos de qualificação. |
| Risk Assessment | Process of identifying, categorizing, and quantifying risks with likelihood/impact ratings and mitigation strategies. | Processo de identificar, categorizar e quantificar riscos com classificações de probabilidade/impacto e estratégias de mitigação. |
| Role-Based Menu | Dynamic navigation system showing only menu options relevant to the authenticated user's assigned role. | Sistema de navegação dinâmico mostrando apenas opções de menu relevantes para o papel atribuído ao utilizador autenticado. |
| RPO (Recovery Point Objective) | Maximum acceptable amount of data loss measured in time (e.g., last 4 hours of data). | Quantidade máxima aceitável de perda de dados medida em tempo (ex: últimas 4 horas de dados). |
| RTG (Rubber-Tyred Gantry) Crane | Mobile gantry crane used in container yards for stacking and retrieving containers. | Guindaste pórtico móvel usado em parques de contentores para empilhar e recuperar contentores. |
| Scheduling Algorithm | Algorithm (Logistics Operator level) that sequences operations and allocates limited resources/staff. | Algoritmo (nível Operador Logístico) que sequencia operações e aloca recursos/pessoal limitados. |
| SDG (Sustainable Development Goals) | United Nations goals for sustainable development that organizations can contribute to through their practices. | Objetivos das Nações Unidas para desenvolvimento sustentável aos quais organizações podem contribuir através das suas práticas. |
| Setup Time | Preparation time required before a resource becomes operational (e.g., crane calibration, truck refueling). | Tempo de preparação necessário antes de um recurso se tornar operacional (ex: calibração de guindaste, reabastecimento de camião). |
| Shipping Agent Organization | Organization authorized to represent vessel operators and submit VVNs. | Organização autorizada a representar operadores de navios e submeter VVNs. |
| Shipping Agent Representative | Individual acting on behalf of a Shipping Agent Organization. | Indivíduo agindo em nome de uma Organização de Agente Marítimo. |
| Single-Crane Strategy | Initial scheduling approach attempting to minimize delays using only one crane per vessel. | Abordagem inicial de agendamento tentando minimizar atrasos usando apenas um guindaste por navio. |
| SPA (Single Page Application) | Web client consuming REST APIs via internal routing. | Cliente web consumindo REST APIs via roteamento interno. |
| Staff Member (Operational) | Human resource with employee ID, qualifications, window, and status (active/inactive). | Recurso humano com ID de funcionário, qualificações, janela e estado (ativo/inativo). |
| Staff-Resource Binding | Critical constraint ensuring each resource is matched with qualified staff whose availability overlaps with the resource's operational window. | Restrição crítica garantindo que cada recurso é combinado com pessoal qualificado cuja disponibilidade se sobrepõe à janela operacional do recurso. |
| Storage Area (Yard/Warehouse) | Area for container storage, identified by ID, type, capacity, and location; may serve all or specific docks. | Área para armazenamento de contentores, identificada por ID, tipo, capacidade e localização; pode servir todos ou cais específicos. |
| STS Crane | Ship-to-Shore fixed crane for transferring containers between vessel and dock. | Guindaste fixo Navio-para-Costa para transferir contentores entre navio e cais. |
| Task Category | Classification for complementary tasks (e.g., Maintenance, Inspection). | Classificação para tarefas complementares (ex: Manutenção, Inspeção). |
| Tax Number (NIF) | Organization's tax identification number. | Número de identificação fiscal da organização. |
| TEU | "Twenty-foot Equivalent Unit," the base unit of container capacity. | "Unidade Equivalente de Vinte Pés," a unidade base de capacidade de contentores. |
| Texture/Material (3D) | Visual styling applied to 3D models including color maps, roughness/bump/normal maps for realistic rendering. | Estilo visual aplicado a modelos 3D incluindo mapas de cor, mapas de rugosidade/relevo/normais para renderização realista. |
| Three.js | JavaScript 3D library used for rendering the port visualization with WebGL, including scenes, cameras, meshes, and lighting. | Biblioteca JavaScript 3D usada para renderizar a visualização do porto com WebGL, incluindo cenas, câmaras, malhas e iluminação. |
| Token Management | Secure handling of authentication tokens including storage, expiration handling, and automatic refresh. | Gestão segura de tokens de autenticação incluindo armazenamento, tratamento de expiração e atualização automática. |
| Truck / Terminal Tractor | Mobile resource transporting containers between docks, yards, and warehouses. | Recurso móvel transportando contentores entre cais, parques e armazéns. |
| Unloading Manifest | Cargo manifest listing containers to be offloaded from a vessel upon arrival with origin positions. | Manifesto de carga listando contentores a serem descarregados de um navio à chegada com posições de origem. |
| User Activation | Process where a new user receives an activation link, authenticates via IAM, and gains role-based system access. | Processo onde um novo utilizador recebe um link de ativação, autentica via IAM e ganha acesso ao sistema baseado em papel. |
| User Status | State of a user account (deactivated, active) affecting system access permissions. | Estado de uma conta de utilizador (desativado, ativo) afetando permissões de acesso ao sistema. |
| Vessel | Ship entity identified by IMO, linked to a Vessel Type and an Owner/Operator. | Entidade de navio identificada por IMO, ligada a um Tipo de Navio e um Proprietário/Operador. |
| Vessel Departure Delay | Time difference between actual completion and desired departure time, used as optimization objective in scheduling. | Diferença de tempo entre conclusão real e hora de partida desejada, usada como objetivo de otimização no agendamento. |
| Vessel Record | Record containing IMO, name, type, and operator. Validates IMO format. | Registo contendo IMO, nome, tipo e operador. Valida formato IMO. |
| Vessel Type | Vessel classification with name, description, TEU capacity, and limits (rows, bays, tiers). | Classificação de navio com nome, descrição, capacidade TEU e limites (filas, baías, níveis). |
| Vessel Visit Notification (VVN) | Port call request including ETA/ETD, manifests, and crew data; may be in progress, submitted, approved, or rejected. | Pedido de escala portuária incluindo ETA/ETD, manifestos e dados da tripulação; pode estar em progresso, submetido, aprovado ou rejeitado. |
| Vessel Visit Execution | Actual record of events and timings during a vessel's port call. | Registo real de eventos e tempos durante a escala de um navio no porto. |
| Visualization 3D | Three-dimensional graphical representation of the port layout, vessels, and infrastructure for monitoring and planning. | Representação gráfica tridimensional do layout portuário, navios e infraestrutura para monitorização e planeamento. |
| VPN (Virtual Private Network) | Secure network connection method required for external access to DEI-hosted system environments. | Método de conexão de rede segura necessário para acesso externo a ambientes de sistema hospedados na DEI. |
| Warehouse | Specialized Storage Area for cargo requiring extra handling or inspection. | Área de Armazenamento especializada para carga requerendo manuseamento ou inspeção extra. |
| WRT (Work Recovery Time) | Time required to restore full system functionality after a failure or disaster. | Tempo necessário para restaurar funcionalidade completa do sistema após uma falha ou desastre. |

## Software Engineering Terms

| Term | Definition (English) | Definição (Português) |
|------|---------------------|----------------------|
| 3D Engine Integration | Process of embedding a 3D rendering library (e.g., Three.js) as a component within the SPA architecture. | Processo de incorporar uma biblioteca de renderização 3D (ex: Three.js) como componente dentro da arquitetura SPA. |
| ABAC (Attribute-Based Access Control) | Access control model using attributes (user, resource, environment) to determine permissions beyond role assignments. | Modelo de controlo de acesso usando atributos (utilizador, recurso, ambiente) para determinar permissões além de atribuições de papel. |
| Acceptance Criteria (AC) | Objective conditions a User Story must meet to be accepted. Listed after each US. | Condições objetivas que uma User Story deve cumprir para ser aceite. Listadas após cada US. |
| Access Token | Security credential issued by IAM provider after authentication, used to authorize API requests. | Credencial de segurança emitida pelo fornecedor IAM após autenticação, usada para autorizar pedidos API. |
| Admin (Administrator) | System role managing user accounts, permissions, parameters, and data integrity. | Papel do sistema gerindo contas de utilizador, permissões, parâmetros e integridade de dados. |
| Aggregate / Aggregate Root (DDD) | Set of domain objects with invariants; only the root is exposed externally. | Conjunto de objetos de domínio com invariantes; apenas a raiz é exposta externamente. |
| Angular | TypeScript-based web application framework used for building the frontend SPA with reactive forms and component-based architecture. | Framework de aplicação web baseado em TypeScript usado para construir o SPA frontend com formulários reativos e arquitetura baseada em componentes. |
| API Consumption | Process of calling external REST endpoints to retrieve or send data between system modules. | Processo de chamar endpoints REST externos para recuperar ou enviar dados entre módulos do sistema. |
| Architecture (C4, UML, OpenAPI) | Models/diagrams documenting the system (C4 context/container/component; UML for structure; OpenAPI/Swagger for APIs). | Modelos/diagramas documentando o sistema (C4 contexto/contentor/componente; UML para estrutura; OpenAPI/Swagger para APIs). |

| Audit (Audit Log) | Record of events/decisions with timestamp, author, and outcome. Required for visit decisions. | Registo de eventos/decisões com timestamp, autor e resultado. Necessário para decisões de visitas. |
| Automated Testing | Systematic validation of code through unit, integration, and E2E tests executed via CI/CD pipeline. | Validação sistemática de código através de testes unitários, integração e E2E executados via pipeline CI/CD. |
| Back-end Module(s) | Services exposing REST APIs for entities like Vessel Types, Docks, Storage Areas, etc. | Serviços expondo REST APIs para entidades como Tipos de Navio, Cais, Áreas de Armazenamento, etc. |
| Backtracking | Algorithm for finding solutions by exploring all potential options. | Algoritmo para encontrar soluções explorando todas as opções potenciais. |
| Breadcrumb | Secondary navigation element showing the user's current location within the application hierarchy. | Elemento de navegação secundária mostrando a localização atual do utilizador dentro da hierarquia da aplicação. |
| Bump Map | Texture map simulating surface detail by perturbing surface normals without changing geometry. | Mapa de textura simulando detalhe de superfície perturbando normais de superfície sem alterar geometria. |
| CI/CD | Continuous Integration/Continuous Delivery pipelines automating build, tests, and optional deployment. | Pipelines de Integração Contínua/Entrega Contínua automatizando construção, testes e implementação opcional. |
| Color Map | Texture defining the base color/albedo of a 3D surface. | Textura definindo a cor base/albedo de uma superfície 3D. |
| Component (Angular) | Self-contained UI element with TypeScript logic, HTML template, and CSS styling. Can be standalone or part of a module. | Elemento UI autocontido com lógica TypeScript, template HTML e estilo CSS. Pode ser standalone ou parte de um módulo. |
| Configuration File | Text file defining system parameters (e.g., allowed endpoints) that can be modified without redeployment. | Ficheiro de texto definindo parâmetros do sistema (ex: endpoints permitidos) que pode ser modificado sem reimplementação. |
| Containerized Setup | Deployment approach using containers (e.g., Docker) for consistent, isolated, and reproducible environments. | Abordagem de implementação usando contentores (ex: Docker) para ambientes consistentes, isolados e reproduzíveis. |
| CORS (Cross-Origin Resource Sharing) | Mechanism allowing resources to be requested from another domain. | Mecanismo permitindo que recursos sejam solicitados de outro domínio. |
| Daily / Stand-up | Short recurring meeting for progress updates and identifying blockers. | Reunião curta recorrente para atualizações de progresso e identificação de bloqueios. |
| Definition of Done (DoD) | Shared checklist for completing a User Story (e.g., code reviewed, tests passed, docs updated). | Checklist partilhada para completar uma User Story (ex: código revisto, testes passados, docs atualizadas). |
| Definition of Ready (DoR) | Conditions for a US to enter a sprint (clear, estimable, with defined AC). | Condições para uma US entrar num sprint (clara, estimável, com AC definidos). |

| Delay Minimization | Optimization strategy focused on reducing the difference between planned and actual completion times. | Estratégia de otimização focada em reduzir a diferença entre tempos de conclusão planeados e reais. |
| Design System | Consistent set of UI components, patterns, and style guidelines ensuring visual and behavioral coherence. | Conjunto consistente de componentes UI, padrões e diretrizes de estilo garantindo coerência visual e comportamental. |
| Directional Light | 3D lighting source simulating parallel rays from a distant source (e.g., sunlight). | Fonte de luz 3D simulando raios paralelos de uma fonte distante (ex: luz solar). |
| Disaster Recovery | Organizational capability to restore IT systems and data after catastrophic events. | Capacidade organizacional de restaurar sistemas IT e dados após eventos catastróficos. |
| Documentation | Includes OpenAPI (APIs), C4 (architecture), README/How-To, and build/test guides. | Inclui OpenAPI (APIs), C4 (arquitetura), README/How-To e guias de construção/teste. |
| Dolly (Camera) | Camera movement toward or away from the subject, typically controlled by mouse wheel in 3D viewers. | Movimento de câmara em direção ou afastando-se do sujeito, tipicamente controlado pela roda do rato em visualizadores 3D. |
| DTO (Data Transfer Object) | Object for transferring data between layers/services (Domain ↔ Data ↔ DTO). | Objeto para transferir dados entre camadas/serviços (Domínio ↔ Dados ↔ DTO). |
| Dynamic Rendering | UI rendering approach where content/navigation adapts automatically based on user role or system state. | Abordagem de renderização UI onde conteúdo/navegação se adapta automaticamente com base no papel do utilizador ou estado do sistema. |
| Email (VO) | Value Object used for representative contact and login. | Objeto de Valor usado para contacto de representante e login. |

| Entity (DDD) | Domain object with identity (e.g., Vessel, Dock, Organization). | Objeto de domínio com identidade (ex: Navio, Cais, Organização). |
| Express.js | Web application framework for Node.js used in the backend. | Framework de aplicação web para Node.js usado no backend. |
| Factory (DDD) | Component responsible for consistent creation of entities/VOs (e.g., OrganizationFactory). | Componente responsável por criação consistente de entidades/VOs (ex: OrganizationFactory). |
| Fast-check | Property-based testing framework for JavaScript/TypeScript. | Framework de testes baseados em propriedades para JavaScript/TypeScript. |
| Filter/Search | API capability to query by key attributes (e.g., name, code, status). | Capacidade API de consultar por atributos chave (ex: nome, código, estado). |
| Footer | Optional bottom section of the layout containing supplementary navigation, legal info, or contact details. | Secção inferior opcional do layout contendo navegação suplementar, info legal ou detalhes de contacto. |
| Form Validation | Client-side and server-side validation of user input using Angular Reactive Forms with validators (required, email, maxLength, etc.). | Validação client-side e server-side de input de utilizador usando Angular Reactive Forms com validadores (required, email, maxLength, etc.). |
| GDPR | Data protection regulation ensuring consent, minimization, and access control. | Regulamento de proteção de dados garantindo consentimento, minimização e controlo de acesso. |
| Genetic Algorithm (GA) | Search heuristic inspired by natural evolution used for optimization. | Heurística de pesquisa inspirada na evolução natural usada para otimização. |
| GitHub Repository (DEI) | Repository under DEI organization following the pattern LEI-SEM5-PI-2025-26-XXX-YY. | Repositório sob organização DEI seguindo o padrão LEI-SEM5-PI-2025-26-XXX-YY. |
| Header Bar | Top navigation area containing system logo, name, and primary navigation elements, always visible. | Área de navegação superior contendo logo do sistema, nome e elementos de navegação primários, sempre visível. |
| HTTP Client | Library (e.g., Axios, Fetch) used by SPA to make REST API requests. | Biblioteca (ex: Axios, Fetch) usada pelo SPA para fazer pedidos REST API. |
| IAM (Identity & Access Management) | External authentication (OIDC/OAuth2); internal authorization (RBAC). | Autenticação externa (OIDC/OAuth2); autorização interna (RBAC). |
| IARTI Module | Artificial Intelligence module using Prolog for scheduling logic. | Módulo de Inteligência Artificial usando Prolog para lógica de agendamento. |
| i18n (Internationalization) | Design approach enabling applications to support multiple languages and regional formats without code changes. | Abordagem de design permitindo aplicações suportar múltiplas línguas e formatos regionais sem mudanças de código. |
| Infeasibility Warning | System feedback indicating that scheduling constraints cannot be satisfied with available resources. | Feedback do sistema indicando que restrições de agendamento não podem ser satisfeitas com recursos disponíveis. |

| Injection Token | Angular mechanism for providing and injecting dependencies, especially for interfaces and abstract services. | Mecanismo Angular para fornecer e injetar dependências, especialmente para interfaces e serviços abstratos. |
| IP Whitelisting | Security technique allowing access only from pre-approved IP addresses or ranges. | Técnica de segurança permitindo acesso apenas de endereços ou intervalos IP pré-aprovados. |
| Joi | Data schema description language and validator for JavaScript objects. | Linguagem de descrição de esquema de dados e validador para objetos JavaScript. |
| JSON | Format for REST API communication. | Formato para comunicação REST API. |
| JWKS (JSON Web Key Set) | Set of keys containing public keys used to verify JWTs. | Conjunto de chaves contendo chaves públicas usadas para verificar JWTs. |
| JWT (JSON Web Token) | Standard for securely transmitting information as a JSON object. | Padrão para transmitir informações de forma segura como objeto JSON. |
| Karma | Test runner for executing Angular unit tests in real browsers with Jasmine framework. | Executor de testes para executar testes unitários Angular em browsers reais com framework Jasmine. |
| KPIs (Key Performance Indicators) | Metrics used to evaluate efficiency (e.g., throughput, occupancy). | Métricas usadas para avaliar eficiência (ex: rendimento, ocupação). |
| Layout Component | Root UI component defining the consistent structure (header, navigation, content area) across all SPA pages. | Componente UI raiz definindo a estrutura consistente (cabeçalho, navegação, área de conteúdo) através de todas as páginas SPA. |

| Loading Indicator | Visual feedback element (e.g., spinner, progress bar) shown during asynchronous operations. | Elemento de feedback visual (ex: spinner, barra de progresso) mostrado durante operações assíncronas. |
| Local Search | Optimization technique iteratively improving solutions by exploring neighboring configurations. | Técnica de otimização melhorando iterativamente soluções explorando configurações vizinhas. |
| Login Time Restriction | Security policy limiting authentication attempts to specific time windows (e.g., 08:00-22:00). | Política de segurança limitando tentativas de autenticação a janelas de tempo específicas (ex: 08:00-22:00). |
| Mapper | Converts between Domain Models, Data Models, and DTOs. | Converte entre Modelos de Domínio, Modelos de Dados e DTOs. |
| Mongoose | ODM library for MongoDB and Node.js. | Biblioteca ODM para MongoDB e Node.js. |
| Mesh (3D) | Geometric object composed of vertices, edges, and faces defining a 3D shape. | Objeto geométrico composto de vértices, arestas e faces definindo uma forma 3D. |
| Mock Service | Test double that simulates real service behavior for isolated unit testing without external dependencies. | Substituto de teste que simula comportamento de serviço real para testes unitários isolados sem dependências externas. |
| Modular Folder Structure | Organized directory layout separating components, services, pages, routing, and other concerns. | Layout de diretório organizado separando componentes, serviços, páginas, roteamento e outras preocupações. |

| Multi-Factor Authentication (MFA) | Security mechanism requiring additional verification (e.g., Google Authenticator) after failed login attempts. | Mecanismo de segurança requerendo verificação adicional (ex: Google Authenticator) após tentativas de login falhadas. |

| Node.js | JavaScript runtime environment for executing code server-side. | Ambiente de execução JavaScript para executar código no lado do servidor. |

| Non-Functional Requirements (NFRs) | Include usability, logging, i18n, security (GDPR/IAM), performance, scalability. | Incluem usabilidade, logging, i18n, segurança (GDPR/IAM), desempenho, escalabilidade. |
| Normal Map | Advanced texture map encoding surface orientation to simulate complex lighting details. | Mapa de textura avançado codificando orientação de superfície para simular detalhes complexos de iluminação. |
| Observable (RxJS) | Asynchronous data stream used in Angular for handling HTTP requests, events, and reactive programming patterns. | Stream de dados assíncrona usada em Angular para tratar pedidos HTTP, eventos e padrões de programação reativa. |
| Onion Architecture | Software architecture pattern organizing code in concentric layers (Domain core). | Padrão de arquitetura de software organizando código em camadas concêntricas (Núcleo de domínio). |
| OpenAPI / Swagger UI | REST API specification and interactive testing interface. | Especificação REST API e interface de teste interativa. |

| Optimization Objective | Goal function to be minimized or maximized by scheduling algorithms (e.g., total delay, resource usage). | Função objetivo a ser minimizada ou maximizada por algoritmos de agendamento (ex: atraso total, uso de recursos). |
| Orbit Camera | Camera control allowing rotation around a focal point, typically via mouse drag. | Controlo de câmara permitindo rotação em torno de um ponto focal, tipicamente via arrastar do rato. |
| Parallelization | Execution of multiple operations simultaneously to improve efficiency and reduce total completion time. | Execução de múltiplas operações simultaneamente para melhorar eficiência e reduzir tempo total de conclusão. |
| Performance Degradation | Reduction in system responsiveness or throughput due to resource constraints or inefficient algorithms. | Redução na responsividade do sistema ou rendimento devido a restrições de recursos ou algoritmos ineficientes. |
| Permutation | Arrangement of a set of members into a sequence or linear order. | Arranjo de um conjunto de membros numa sequência ou ordem linear. |
| Perspective Camera | 3D camera mimicking human vision with depth perception through foreshortening. | Câmara 3D imitando visão humana com perceção de profundidade através de encurtamento perspetivo. |

| Placeholder | Temporary or simplified data/component used during development or for layout purposes. | Dados/componente temporários ou simplificados usados durante desenvolvimento ou para propósitos de layout. |
| Predicate (Prolog) | Logic relation defined by clauses in Prolog. | Relação lógica definida por cláusulas em Prolog. |
| Procedural Generation | Technique for creating 3D models programmatically using algorithms rather than importing pre-made assets. | Técnica para criar modelos 3D programaticamente usando algoritmos em vez de importar assets pré-fabricados. |
| Problem Size | Scale of a computational problem measured by input parameters (e.g., number of vessels, resources). | Escala de um problema computacional medida por parâmetros de entrada (ex: número de navios, recursos). |
| Prolog | Logic programming language associated with artificial intelligence and computational linguistics. | Linguagem de programação lógica associada a inteligência artificial e linguística computacional. |
| Project Board & Issues | GitHub tools for managing tasks, sprints, and milestones. | Ferramentas GitHub para gerir tarefas, sprints e marcos. |
| Property-based Testing | Testing methodology checking that functions satisfy properties for all valid inputs. | Metodologia de teste verificando que funções satisfazem propriedades para todos os inputs válidos. |
| Project Setup | Repository creation, board setup, and initial structure configuration. | Criação de repositório, configuração de board e configuração de estrutura inicial. |
| Proxy Level | Network layer where access control policies can be enforced before requests reach application servers. | Camada de rede onde políticas de controlo de acesso podem ser aplicadas antes de pedidos chegarem a servidores de aplicação. |
| RBAC (Role-Based Access Control) | Access control mechanism based on user roles (Officer, Agent, Operator, Admin). | Mecanismo de controlo de acesso baseado em papéis de utilizador (Oficial, Agente, Operador, Admin). |
| React | JavaScript library for building user interfaces using component-based architecture (alternative to Angular). | Biblioteca JavaScript para construir interfaces de utilizador usando arquitetura baseada em componentes (alternativa ao Angular). |
| Reactive Forms | Angular form handling approach using FormBuilder, FormGroup, and FormControl for dynamic, type-safe form management. | Abordagem Angular de tratamento de formulários usando FormBuilder, FormGroup e FormControl para gestão de formulários dinâmica e type-safe. |
| Release Tag | Immutable Git tag marking sprint delivery (e.g., Sprint-A-1.0.0). | Tag Git imutável marcando entrega de sprint (ex: Sprint-A-1.0.0). |
| Repository (DDD/Infra) | Abstraction for data access per aggregate (e.g., IVesselRepository). | Abstração para acesso a dados por agregado (ex: IVesselRepository). |
| Responsive Design | UI design approach adapting layout and styling to different screen sizes and orientations. | Abordagem de design UI adaptando layout e estilo a diferentes tamanhos de ecrã e orientações. |
| REST API | Representational State Transfer application programming interface following standard HTTP methods. | Interface de programação de aplicações Transferência de Estado Representacional seguindo métodos HTTP padrão. |
| Retention Policy | Rules defining how long backup data must be preserved before deletion. | Regras definindo quanto tempo dados de backup devem ser preservados antes de eliminação. |
| Retrospective | End-of-sprint meeting for improvement and reflection. | Reunião de fim de sprint para melhoria e reflexão. |
| Route Guard | Angular mechanism preventing navigation to unauthorized pages based on user permissions. | Mecanismo Angular prevenindo navegação para páginas não autorizadas com base em permissões de utilizador. |

| Roughness Map | Texture controlling surface smoothness/roughness for realistic material rendering. | Textura controlando suavidade/rugosidade de superfície para renderização realista de material. |
| Scene (3D) | Container object holding all 3D elements (objects, lights, cameras) to be rendered. | Objeto contentor guardando todos os elementos 3D (objetos, luzes, câmaras) a serem renderizados. |
| Scheduling Infeasibility | Condition where no valid schedule exists satisfying all constraints with available resources. | Condição onde nenhum agendamento válido existe satisfazendo todas as restrições com recursos disponíveis. |

| Security Audit | Systematic examination of system access logs to detect unauthorized activities or policy violations. | Exame sistemático de logs de acesso ao sistema para detetar atividades não autorizadas ou violações de políticas. |
| Service (Angular) | Injectable class providing business logic, data access, or utility functions shared across components. | Classe injetável fornecendo lógica de negócio, acesso a dados ou funções utilitárias partilhadas entre componentes. |
| Session Management | Process of maintaining user authentication state throughout their interaction with the application. | Processo de manter estado de autenticação do utilizador ao longo da sua interação com a aplicação. |
| Shadow | Visual effect simulating light occlusion by objects, enhancing depth perception in 3D scenes. | Efeito visual simulando oclusão de luz por objetos, melhorando perceção de profundidade em cenas 3D. |
| Sidebar | Optional navigation element positioned at the side of the main content area for secondary navigation. | Elemento de navegação opcional posicionado ao lado da área de conteúdo principal para navegação secundária. |
| Signal (Angular) | Reactive primitive for managing state changes with automatic dependency tracking and efficient updates. | Primitiva reativa para gerir mudanças de estado com rastreamento automático de dependências e atualizações eficientes. |

| Silent Refresh | Automatic token renewal process occurring transparently without user interaction. | Processo de renovação automática de token ocorrendo transparentemente sem interação do utilizador. |
| Simulated Annealing | Probabilistic technique for approximating the global optimum of a given function. | Técnica probabilística para aproximar o ótimo global de uma dada função. |
| Single Page Application (SPA) | Web client consuming REST APIs via internal routing. | Cliente web consumindo REST APIs via roteamento interno. |
| Sprint | Time-boxed development iteration with planning, execution, review, and retrospective. | Iteração de desenvolvimento com tempo limitado com planeamento, execução, revisão e retrospetiva. |
| Stateless Module | Backend service that computes results on-demand without persisting operational data. | Serviço backend que computa resultados sob demanda sem persistir dados operacionais. |
| Summary Metrics | Aggregated performance indicators (e.g., total delay, crane-hours) used to compare scheduling results. | Indicadores de desempenho agregados (ex: atraso total, horas-guindaste) usados para comparar resultados de agendamento. |
| Summary Table | Tabular view presenting key scheduling information (vessel, times, resources, staff) in condensed format. | Vista tabular apresentando informação chave de agendamento (navio, tempos, recursos, pessoal) em formato condensado. |
| Supertest | Library for testing Node.js HTTP servers. | Biblioteca para testar servidores HTTP Node.js. |

| System User Roles | Admin, Port Authority Officer, Shipping Agent Representative, Logistics Operator. | Admin, Oficial da Autoridade Portuária, Representante de Agente Marítimo, Operador Logístico. |
| Task | Unit of work linked to a User Story on the sprint board. | Unidade de trabalho ligada a uma User Story no board de sprint. |
| Technical Report | Formal document analyzing algorithm complexity, performance characteristics, and recommendations. | Documento formal analisando complexidade de algoritmo, características de desempenho e recomendações. |
| Test Plan | Documented strategy defining test scope, approach, resources, and success criteria. | Estratégia documentada definindo âmbito de teste, abordagem, recursos e critérios de sucesso. |
| Test Recovery Run | Practical validation of backup/restore procedures by actually performing a recovery operation. | Validação prática de procedimentos de backup/restauro realizando efetivamente uma operação de recuperação. |
| Testing (Unit/Integration/E2E) | Testing pyramid levels: domain (unit), Web API (integration), main flow (E2E). | Níveis de pirâmide de testes: domínio (unitário), Web API (integração), fluxo principal (E2E). |
| Texture Loading | Process of fetching and applying image-based surface details to 3D models. | Processo de obter e aplicar detalhes de superfície baseados em imagem a modelos 3D. |
| Three.js | JavaScript 3D library used for rendering the port visualization with WebGL, including scenes, cameras, meshes, and lighting. | Biblioteca JavaScript 3D usada para renderizar a visualização do porto com WebGL, incluindo cenas, câmaras, malhas e iluminação. |
| Time-Constrained Planning | Scheduling scenario where solution quality is balanced against computational time limits. | Cenário de agendamento onde qualidade da solução é balanceada contra limites de tempo computacional. |
| Timeline View | Visual representation showing scheduled tasks along a time axis for easy interpretation of sequences. | Representação visual mostrando tarefas agendadas ao longo de um eixo temporal para interpretação fácil de sequências. |
| Token Expiration | Security mechanism where authentication tokens become invalid after a specified time period. | Mecanismo de segurança onde tokens de autenticação se tornam inválidos após um período de tempo especificado. |
| Token Refresh | Process of obtaining a new authentication token before or after the current one expires. | Processo de obter um novo token de autenticação antes ou depois do atual expirar. |
| Traceability | Ability to track system changes, deployments, and test results through archived logs and documentation. | Capacidade de rastrear mudanças do sistema, implementações e resultados de testes através de logs arquivados e documentação. |

| TypeScript | Superset of JavaScript adding static typing. | Superset de JavaScript adicionando tipagem estática. |
| Unauthorized Access | Attempt to access system resources or perform actions without proper authentication or authorization. | Tentativa de aceder a recursos do sistema ou realizar ações sem autenticação ou autorização adequadas. |
| Unauthorized Attempt | Failed access request due to lack of proper authentication credentials or permissions. | Pedido de acesso falhado devido à falta de credenciais de autenticação adequadas ou permissões. |
| Unit of Work (UoW) | Manages transactions across multiple repositories to ensure consistency. | Gere transações através de múltiplos repositórios para garantir consistência. |
| URL Routing | Mechanism mapping browser URLs to specific components/pages in the SPA. | Mecanismo mapeando URLs do browser para componentes/páginas específicas no SPA. |
| User Story (US) | Requirement described from the user's perspective ("As a Port Authority Officer, I want…"). | Requisito descrito da perspetiva do utilizador ("Como Oficial da Autoridade Portuária, quero…"). |
| User-Friendly Format | Error presentation style using clear language and actionable guidance instead of technical jargon. | Estilo de apresentação de erro usando linguagem clara e orientação acionável em vez de jargão técnico. |
| Validation Error | Message displayed near input fields when user-provided data fails validation rules. | Mensagem exibida perto de campos de input quando dados fornecidos pelo utilizador falham regras de validação. |
| Validation Step | Automated check in deployment pipeline verifying system correctness through test execution. | Verificação automatizada no pipeline de implementação verificando correção do sistema através de execução de testes. |
| Value Object (VO) | Immutable, self-validated type (e.g., Identifier, Email, Phone, TaxNumber). | Tipo imutável, auto-validado (ex: Identificador, Email, Telefone, NúmeroFiscal). |
| Vertex | Point in 3D space defining the corners of geometric shapes in meshes. | Ponto no espaço 3D definindo os cantos de formas geométricas em malhas. |
| VM (Virtual Machine) | Isolated computing environment used for deployment and testing in controlled conditions. | Ambiente de computação isolado usado para implementação e testes em condições controladas. |
| Vue | Progressive JavaScript framework for building user interfaces (alternative to Angular/React). | Framework JavaScript progressiva para construir interfaces de utilizador (alternativa ao Angular/React). |
| WebGL | Web Graphics Library enabling browser-based 3D rendering without plugins. | Biblioteca Gráfica Web permitindo renderização 3D baseada em browser sem plugins. |
| Winston | Generic logging library for Node.js. | Biblioteca de logging genérica para Node.js. |
| Zero-Downtime (Goal) | Concept of deploying updates with no service interruption. | Conceito de implementar atualizações sem interrupção de serviço. |
| Zoom Level | Camera distance from subject, affecting field of view and visible detail. | Distância da câmara do sujeito, afetando campo de visão e detalhe visível. |