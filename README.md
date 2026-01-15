# Piraeus Port - Management System ⚓🚢✨

> ⚠️ **Note:** This project is fully developed but is not configured for external access. Environment variables, database connections, and deployment infrastructure are not included in this repository.

## My Role 👨‍💻

Responsible for the software architecture design, core application development (Full-stack .NET, Node.js & Angular), implementation of CI/CD pipelines, and technical coordination between the application and the AI scheduling engine (Prolog), also a part of the 3D visualization module (SGRAI).

<p>📄 <strong>Project Outline:</strong> <a href="./Project_Outline.pdf">Project_Outline.pdf</a></p>

---

## Description

Welcome to **Piraeus Port**! 🌊🏗️

This is a high-performance integrated management system designed for the complex logistics of a modern maritime port. Developed as the **Integrative Project** for the 5th semester of the Informatics Engineering degree at **ISEP (2025-2026)**, this solution bridges the gap between administrative port management, AI-powered optimization, and immersive 3D monitoring.

The system is a multi-disciplinary engineering milestone, integrating:
- **Application Systems (ASIST)** for security and privacy
- **Intelligent Agents (IARTI)** for resource optimization
- **Computer Graphics (SGRAI)** for real-time visualization

It allows port authorities to manage vessel traffic, optimize crane assignments using genetic algorithms, and monitor operations via a digital twin interface.

---

## Technologies Stack 🛠️

### Core Backend: .NET 8 (C#) 🛠️
Handles domain logic and relational data.

### Operational Backend: Node.js (TypeScript) 🚀
Manages real-time incidents and complementary tasks.

### Optimization Engine: SWI-Prolog 🧠
Specialized AI engine for complex scheduling and heuristics.

### Frontend: Angular (TypeScript) 🅰️
Responsive web interface built with **Tailwind CSS** and **Shadcn/UI**.

### Databases:
- **MySQL 💾** - Relational storage for core entities (Vessels, Docks, Organizations)
- **MongoDB 🍃** - NoSQL storage for operational logs, incidents, and dynamic metadata

### 3D Visualization: Three.js / WebGL 🎮

### Security:
Keycloak (OIDC/OAuth2), RBAC/ABAC, and reinforced Linux PAM policies.

### Testing:
JUnit 5, Jasmine, Jest (Node), and Cypress (E2E) 🧪

---

## Key Features 🚀

### 🌐 Core & Logistics (.NET / MySQL)

**Vessel Lifecycle:** Comprehensive management of ship registries, vessel types, and international maritime standards (IMO).

**Visit Orchestration:** Sophisticated workflow for submission, review, and approval of port visit notifications by shipping agents.

**Organization CRM:** Management of external shipping agencies and authorized representatives.

### ⚙️ Operational Management (Node.js / MongoDB)

**Incident Tracking:** Real-time logging and management of port incidents with high-availability NoSQL storage.

**Complementary Tasks:** Dynamic management of support tasks (bunkering, cleaning, repairs) via an agile Node.js middleware.

**Audit Logging:** Strict tracking of every data alteration to ensure system integrity.

### 🧠 Intelligent Scheduling (IARTI / Prolog)

**Automated Planning:** Optimal plan generation using Tree Search, DSPT Heuristics, and Genetic Algorithms.

**Resource Balancing:** Advanced logic to distribute workloads across multiple robotic arms and crane fleets.

**Constraint Satisfaction:** Scheduling that respects staff availability, dock capacity, and vessel dimensions.

### 🎮 3D Digital Twin (SGRAI / Three.js)

**Interactive Port Layout:** Full 3D render of docks, warehouses, and storage yards with dynamic object picking.

**Real-time Telemetry:** Visual feedback of vessel status and cargo movements within the port environment.

**Custom Textures:** A dynamic engine allowing on-the-fly configuration of environment textures.

---

## Project Structure 📂

```
piraeus-port/
├── backend/              # .NET Core API following Domain-Driven Design (DDD)
├── oem_backend/          # Node.js microservice for operations and incidents
├── iarti/                # Prolog-based optimization algorithms and scheduling
├── frontend/webapp/      # Angular application with modular UI components
└── asist/                # Security policies, GDPR compliance, system auditing
```

---

## How to Run 🏃‍♂️

### Prerequisites

- .NET SDK 8.0+
- Node.js v18+
- SWI-Prolog
- MySQL Server & MongoDB Instance
- Docker

### Build

```bash
# Core Backend
cd backend/src/main && dotnet build

# Operational Backend
cd oem_backend && npm install && npm run build

# Frontend
cd frontend/webapp && npm install && npm run build
```

### Execute

```bash
# Start all services
./run.bat

# Or individually
cd iarti && run_iarti.bat
cd oem_backend && npm start
```

---

## Team 👨‍💻

- **1240588** - Henrique Silva
- **1230596** - José Sousa
- **1230595** - João Ribeiro
- **1220848** - José Moreira
- **1220779** - Simão Lopes

---

## Project Status

This repository represents the academic development state of the project as delivered during the semester.

It is not intended for production use.

---

## Authorship and Disclaimer

This project was developed as part of an academic team assignment.

The repository is mirrored here for portfolio and educational purposes.  
All original authorship, commit history, and contribution records are preserved.

---

**Developed for the Integrative Project - ISEP 2025/2026**
