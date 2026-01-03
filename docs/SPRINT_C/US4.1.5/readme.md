# US4.1.5 - Regenerate Operation Plans

## Overview
This document presents the analysis and design views for User Story 4.1.5 in Sprint C, which covers the **Regeneration of Operation Plans** in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This feature allows the Logistics Operator to discard existing plans for a specific date and generate new ones using a selected scheduling algorithm (e.g., Automatic, Genetic, Heuristic).

This documentation covers both the **Angular Frontend** (Regenerate Plan Interaction) and the **OEM Backend** (Plan Regeneration Logic), including integrations with the **IARTI Backend** (Algorithm Execution).

---

## Scenario

### User Story Use Cases
![US4.1.5 Scenario](other_diagrams/US4.1.5-SCENARIO.png)

---

## Level 1 - System Context

### Process Views

#### Regenerate Operation Plans
![US4.1.5 SSD Regenerate](diagrams_oem_backend/level_1/US4.1.5-SSD-REGENERATE.png)

---

## Level 2 - Component Architecture

### Process Views

#### Regenerate Operation Plans
![US4.1.5 SD Regenerate - Level 2](diagrams_oem_backend/level_2/US4.1.5-SD-REGENERATE.png)

---

## Level 3 - Detailed Architecture

### Frontend Component Sequence Diagrams

#### Regenerate Operation Plans (Frontend)
![US4.1.5 SD Regenerate - Frontend Level 3](diagrams_frontend/level_3_frontend/US4.1.5-SD-REGENERATE-FRONTEND.png)

### Backend Component Sequence Diagrams

#### Regenerate Operation Plans (Backend)
![US4.1.5 SD Regenerate - Backend Level 3](diagrams_oem_backend/level_3/US4.1.5-SD-REGENERATE.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Regenerate Operation Plans (Frontend Implementation)
![US4.1.5 SD Regenerate - Frontend Level 4](diagrams_frontend/level_4_frontend/US4.1.5-SD-REGENERATE-FRONTEND.png)

### Backend Implementation Sequence Diagrams

#### Regenerate Operation Plans (Backend Implementation)
![US4.1.5 SD Regenerate - Backend Level 4](diagrams_oem_backend/level_4/US4.1.5-SD-REGENERATE.png)

---

## Other

### Domain Model Excerpt
![US4.1.5 Domain Model Excerpt](other_diagrams/US4.1.5-DOMAIN-EXCERPT.png)

---
