# US4.1.10 - Search and List Vessel Visit Executions

## Overview
This document presents the analysis and design views for User Story 4.1.10 in Sprint C, which covers **Searching, Listing and Viewing Metrics of Vessel Visit Executions** in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

As a Logistics Operator or Admin, I want to search and list vessel visit executions and view their performance metrics (such as delays, turnaround time, and berth occupancy) to analyze port efficiency.

This documentation covers both the **Angular Frontend** (VVE Search Component) and the **OEM Backend** (VVE Search API & Metrics Calculation).

---

## Acceptance Criteria

1. The system must allow searching executions by vessel, status, and date range.
2. The search results must include calculated metrics: Turnaround Time, Berth Occupancy Time, Arrival Delay, Departure Delay, and Total Operation Time.
3. The system must display these metrics clearly in the list or detail view.

---

## Scenario

### User Story Use Cases
![US4.1.10 Scenario](other_diagrams/US4.1.10-SCENARIO.png)

---

## Level 1 - System Context

### Process Views

#### Search VVE (System Sequence Diagram)
![US4.1.10 SSD Search](diagrams_oem_backend/level_1/US4.1.10-SSD-SEARCH.png)

---

## Level 2 - Component Architecture

### Process Views

#### Search VVE
![US4.1.10 SD Search - Level 2](diagrams_oem_backend/level_2/US4.1.10-SD-SEARCH.png)

---

## Level 3 - Detailed Architecture

### Frontend Component Sequence Diagrams

#### Search VVE (Frontend)
![US4.1.10 SD Search - Frontend Level 3](diagrams_frontend/level_3_frontend/US4.1.10-SD-SEARCH-FRONTEND.png)

### Backend Component Sequence Diagrams

#### Search VVE (Backend)
![US4.1.10 SD Search - Backend Level 3](diagrams_oem_backend/level_3/US4.1.10-SD-SEARCH.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Search VVE (Frontend Implementation)
![US4.1.10 SD Search - Frontend Level 4](diagrams_frontend/level_4_frontend/US4.1.10-SD-SEARCH-FRONTEND.png)

### Backend Implementation Sequence Diagrams

#### Search VVE (Backend Implementation)
![US4.1.10 SD Search - Backend Level 4](diagrams_oem_backend/level_4/US4.1.10-SD-SEARCH.png)

---

## Other

### Domain Model Excerpt
![US4.1.10 Domain Model Excerpt](other_diagrams/US4.1.10-DOMAIN-EXCERPT.png)

---
