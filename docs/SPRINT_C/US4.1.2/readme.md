# US4.1.2 - Generate Operation Plan

## Overview
This document presents the analysis and design views for User Story 4.1.2 in Sprint C, which covers the **Automatic Generation and Storage of Operation Plans** in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation covers both the **Angular Frontend** (Logistics Operator interaction) and the **OEM Backend** (Plan Generation & Persistence), including integrations with the **IARTI Backend**.

---

## Scenario

### User Story Use Cases
![US4.1.2 Scenario](other_diagrams/US4.1.2-SCENARIO.png)

---

## Level 1 - System Context

### Process Views

#### Generate Operation Plan
![US4.1.2 SSD Generate](diagrams_oem_backend/level_1/US4.1.2-SSD-GENERATE.png)

---

## Level 2 - Component Architecture

### Process Views

#### Generate Operation Plan
![US4.1.2 SD Generate - Level 2](diagrams_oem_backend/level_2/US4.1.2-SD-GENERATE.png)

---

## Level 3 - Detailed Architecture

### Frontend Component Sequence Diagrams

#### Generate Operation Plan (Frontend)
![US4.1.2 SD Generate - Frontend Level 3](diagrams_frontend/level_3_frontend/US4.1.2-SD-GENERATE-FRONTEND.png)

### Backend Component Sequence Diagrams

#### Generate Operation Plan (Backend)
![US4.1.2 SD Generate - Backend Level 3](diagrams_oem_backend/level_3/US4.1.2-SD-GENERATE.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Generate Operation Plan (Frontend Implementation)
![US4.1.2 SD Generate - Frontend Level 4](diagrams_frontend/level_4_frontend/US4.1.2-SD-GENERATE-FRONTEND.png)

### Backend Implementation Sequence Diagrams

#### Generate Operation Plan (Backend Implementation)
![US4.1.2 SD Generate - Backend Level 4](diagrams_oem_backend/level_4/US4.1.2-SD-GENERATE.png)

---

## Other

### Domain Model Excerpt
![US4.1.2 Domain Model Excerpt](other_diagrams/US4.1.2-DOMAIN-EXCERPT.png)

---
