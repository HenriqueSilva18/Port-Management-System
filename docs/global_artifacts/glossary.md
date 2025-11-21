# Port Logistics System Terms

| Term | Definition |
|------|------------|
| **Approval / Rejection** | Decision by the *Port Authority Officer* on a *Vessel Visit Notification*. Rejections must include a reason (e.g., missing data or dock unavailability). |
| **Bay / Row / Tier** | Container placement coordinates onboard: **bay** (lengthwise), **row** (width), **tier** (height). |
| **Berth Position** | Specific location along a dock where a vessel is moored during port operations. Used for precise vessel positioning in 3D visualization. |
| **Capacity (TEUs)** | Capacity of a vessel, storage area, or resource measured in "Twenty-foot Equivalent Units." |
| **Capacities/Occupancy Rule** | A *Storage Area's* occupancy cannot exceed its maximum capacity. |
| **Cargo Manifest** | Structured data for containers to unload/load (ISO 6346 ID, description, cargo type, position). Types: *Unloading Manifest* and *Loading Manifest*. |
| **Citizen ID** | National ID of a *Representative* (shipping agent contact). |
| **Container** | Standard identifier (3-letter *owner*, 1 category, 6-digit serial + 1 check digit) compliant with ISO 6346:2022. |
| **Container Yard** | Open storage area for stacking containevel) tpically organized in a grid pattern with defined slots. |
| **Crew** | Information (e.g., captain, crew count, safety officers) required for compliance and safety operations. |
| **Distances (Dock–Storage)** | Manual data relating docks to storage areas, supporting logistics and optimization. |
| **Dock (Quay)** | Physical berth with ID, name/location, physical characteristics (length, depth, max draft), and allowed vessel types. |
| **Dock Assignment Algorithm** | Algorithm (Port Authority level) that assigns a dock to an approved vessel based on constraints (e.g., size, capacity, timing). |
| **ETA (Estimated Time of Arrival)** | Expected date and time when a vessel will arrive at the port. |
| **ETD (Estimated Time of Departure)** | Expected date and time when a vessel will depart from the port. |
| **Human Resources (Operating Staff)** | Operational staff with ID, name, email, phone, qualifications, operational window, and status (available/unavailable). |
| **IMO (International Maritime Organization) Number** | Unique vessel identifier (7 digits + check digit). Validation is mandatory for registration. |
| **Logistics Operator** | Role defining operational tasks (unloading/loading), sequencing, and resource allocation (cranes, trucks, staff). |
| **Manifest Entry** | A single line in a cargo manifest: container (ISO code), description/type, position (bay/row/tier), and destination/origin. |
| **Nationality (VO)** | Nationality of a *Representative* or crew member. |
| **Operational Window** | Weekly availability of resources or staff (e.g., Mon–Fri 08:00–20:00). Used for scheduling feasibility. |
| **Organization (Shipping Agent)** | Entity with Identifier (e.g., "ORG1234…"), names, address, Tax Number, and at least one *Representative*. |
| **Owner/Operator (Vessel)** | Entity owning or operating the vessel registered in the system. |
| **PESTEL / Porter / VRIO / SWOT** | Analytical tools used for management analysis in Sprint A. |
| **Phone (VO)** | Telephone contact for notifications and authentication. |
| **Port Authority Officer** | Role responsible for approving/rejecting VVNs, assigning docks, and managing port records. |
| **Port Infrastructure** | Physical structures of the port including docks, storage areas, warehouses, and operational facilities. |
| **Port Layout** | Spatial configuration of port elements including positions, dimensions, and relationships between infrastructure components. |
| **Qualification** | Competence/certification (e.g., "STS Crane Operator," "Truck Driver") required to operate specific resources. |
| **Queue / Scheduling** | Sequencing and allocation of tasks during loading/unloading, respecting dependencies and resource limits. |
| **Representative** | Authorized contact of a shipping agent organization; belongs to one *Organization*. |
| **Resource (Physical)** | Equipment (cranes, trucks, etc.) with code, capacity, setup time, operational window, and qualification requirements. |
| **RTG (Rubber-Tyred Gantry) Crane** | Mobile gantry crane used in container yards for stacking and retrieving containers. |
| **Scheduling Algorithm** | Algorithm (Logistics Operator level) that sequences operations and allocates limited resources/staff. |
| **Shipping Agent Organization** | Organization authorized to represent vessel operators and submit VVNs. |
| **Shipping Agent Representative** | Individual acting on behalf of a *Shipping Agent Organization*. |
| **Staff Member (Operational)** | Human resource with employee ID, qualifications, window, and status (active/inactive). |
| **Storage Area (Yard/Warehouse)** | Area for container storage, identified by ID, type, capacity, and location; may serve all or specific docks. |
| **STS Crane** | *Ship-to-Shore* fixed crane for transferring containers between vessel and dock. |
| **Tax Number (NIF)** | Organization's tax identification number. |
| **TEU** | "Twenty-foot Equivalent Unit," the base unit of container capacity. |
| **Truck / Terminal Tractor** | Mobile resource transporting containers between docks, yards, and warehouses. |
| **Vessel** | Ship entity identified by IMO, linked to a *Vessel Type* and an *Owner/Operator*. |
| **Vessel Record** | Record containing IMO, name, type, and operator. Validates IMO format. |
| **Vessel Type** | Vessel classification with name, description, TEU capacity, and limits (rows, bays, tiers). |
| **Vessel Visit Notification (VVN)** | Port call request including ETA/ETD, manifests, and crew data; may be *in progress*, *submitted*, *approved*, or *rejected*. |
| **Visualization 3D** | Three-dimensional graphical representation of the port layout, vessels, and infrastructure for monitoring and planning. |
| **Warehouse** | Specialized *Storage Area* for cargo requiring extra handling or inspection. |

---

# Software Engineering Terms

| Term | Definition |
|------|------------|
| **Acceptance Criteria (AC)** | Objective conditions a User Story must meet to be accepted. Listed after each US. |
| **Admin (Administrator)** | System role managing user accounts, permissions, parameters, and data integrity. |
| **Aggregate / Aggregate Root (DDD)** | Set of domain objects with invariants; only the *root* is exposed externally. |
| **Angular** | TypeScript-based web application framework used for building the frontend SPA with reactive forms and component-based architecture. |
| **Architecture (C4, UML, OpenAPI)** | Models/diagrams documenting the system (C4 context/container/component; UML for structure; OpenAPI/Swagger for APIs). |
| **Audit (Audit Log)** | Record of events/decisions with timestamp, author, and outcome. Required for visit decisions. |
| **Back-end Module(s)** | Services exposing REST APIs for entities like *Vessel Types*, *Docks*, *Storage Areas*, etc. |
| **CI/CD** | Continuous Integration/Continuous Delivery pipelines automating build, tests, and optional deployment. |
| **Component (Angular)** | Self-contained UI element with TypeScript logic, HTML template, and CSS styling. Can be standalone or part of a module. |
| **Daily / Stand-up** | Short recurring meeting for progress updates and identifying blockers. |
| **Definition of Done (DoD)** | Shared checklist for completing a User Story (e.g., code reviewed, tests passed, docs updated). |
| **Definition of Ready (DoR)** | Conditions for a US to enter a sprint (clear, estimable, with defined AC). |
| **Documentation** | Includes OpenAPI (APIs), C4 (architecture), README/How-To, and build/test guides. |
| **DTO (Data Transfer Object)** | Object for transferring data between layers/services (Domain ↔ Data ↔ DTO). |
| **Email (VO)** | Value Object used for representative contact and login. |
| **Entity (DDD)** | Domain object with identity (e.g., *Vessel*, *Dock*, *Organization*). |
| **Factory (DDD)** | Component responsible for consistent creation of entities/VOs (e.g., *OrganizationFactory*). |
| **Filter/Search** | API capability to query by key attributes (e.g., name, code, status). |
| **Form Validation** | Client-side and server-side validation of user input using Angular Reactive Forms with validators (required, email, maxLength, etc.). |
| **GDPR** | Data protection regulation ensuring consent, minimization, and access control. |
| **GitHub Repository (DEI)** | Repository under DEI organization following the pattern `LEI-SEM5-PI-2025-26-XXX-YY`. |
| **IAM (Identity & Access Management)** | External authentication (OIDC/OAuth2); internal authorization (RBAC). |
| **Injection Token** | Angular mechanism for providing and injecting dependencies, especially for interfaces and abstract services. |
| **JSON** | Format for REST API communication. |
| **Karma** | Test runner for executing Angular unit tests in real browsers with Jasmine framework. |
| **KPIs (Key Performance Indicators)** | Metrics used to evaluate efficiency (e.g., throughput, occupancy). |
| **Mapper** | Converts between Domain Models, Data Models, and DTOs. |
| **Mock Service** | Test double that simulates real service behavior for isolated unit testing without external dependencies. |
| **Non-Functional Requirements (NFRs)** | Include usability, logging, i18n, security (GDPR/IAM), performance, scalability. |
| **Observable (RxJS)** | Asynchronous data stream used in Angular for handling HTTP requests, events, and reactive programming patterns. |
| **OpenAPI / Swagger UI** | REST API specification and interactive testing interface. |
| **Project Board & Issues** | GitHub tools for managing tasks, sprints, and milestones. |
| **Project Setup** | Repository creation, board setup, and initial structure configuration. |
| **RBAC (Role-Based Access Control)** | Access control mechanism based on user roles (*Officer*, *Agent*, *Operator*, *Admin*). |
| **Reactive Forms** | Angular form handling approach using FormBuilder, FormGroup, and FormControl for dynamic, type-safe form management. |
| **Release Tag** | Immutable Git tag marking sprint delivery (e.g., `Sprint-A-1.0.0`). |
| **Repository (DDD/Infra)** | Abstraction for data access per aggregate (e.g., `IVesselRepository`). |
| **Retrospective** | End-of-sprint meeting for improvement and reflection. |
| **Service (Angular)** | Injectable class providing business logic, data access, or utility functions shared across components. |
| **Signal (Angular)** | Reactive primitive for managing state changes with automatic dependency tracking and efficient updates. |
| **Single Page Application (SPA)** | Web client consuming REST APIs via internal routing. |
| **Sprint** | Time-boxed development iteration with planning, execution, review, and retrospective. |
| **System User Roles** | *Admin*, *Port Authority Officer*, *Shipping Agent Representative*, *Logistics Operator*. |
| **Task** | Unit of work linked to a User Story on the sprint board. |
| **Testing (Unit/Integration/E2E)** | Testing pyramid levels: domain (unit), Web API (integration), main flow (E2E). |
| **Three.js** | JavaScript 3D library used for rendering the port visualization with WebGL, including scenes, cameras, meshes, and lighting. |
| **Unit of Work (UoW)** | Manages transactions across multiple repositories to ensure consistency. |
| **User Story (US)** | Requirement described from the user's perspective ("As a Port Authority Officer, I want…"). |
| **Value Object (VO)** | Immutable, self-validated type (e.g., *Identifier*, *Email*, *Phone*, *TaxNumber*). |
| **Zero-Downtime (Goal)** | Concept of deploying updates with no service interruption. |
