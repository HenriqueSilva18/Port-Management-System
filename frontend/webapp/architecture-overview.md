# Project Architecture Overview

This document provides a definitive overview of the frontend application's architecture, which is located in `/frontend/webapp`. The structure strictly follows the principles of **Clean Architecture** to ensure a clear separation of concerns.

The folder structure is organized into four primary layers: `domain`, `application`, `infrastructure`, and `presentation`.

## Key Architectural Components

This table maps the conceptual components of Clean Architecture to their exact locations within the `/src/app/` directory.

| Component Type | Role | Location in Project |
| :--- | :--- | :--- |
| **View (Presentation)** | Renders the UI and delegates user actions to the Component. | `*.html` files in `/src/app/presentation/features/` |
| **Component (Controller/ViewModel)** | Acts as a combined **Controller and ViewModel**. As a **Controller**, it handles user input from the View and calls Application Use Cases. As a **ViewModel**, it holds the state and data for the View to display. It connects the View to the Application layer and **should not contain business logic.** | `*.ts` files associated with a view (e.g., `/src/app/presentation/features/vessels/create/vessels-create.component.ts`) |
| **Application Service / Use Case** | **The Orchestrator.** Contains the logic for a single business operation (e.g., "Create Vessel"). It coordinates repositories to achieve its goal. | `/src/app/application/use-cases/` |
| **Repository Interface (Domain)** | **The Abstraction.** Defines the contract for data access (e.g., `IVesselRepository`). The Application layer depends on this, not the implementation. | `/src/app/domain/repositories/` (e.g., `vessel.repository.interface.ts`) |
| **Domain Entity (Domain)** | Represents the core business concepts and rules of the application (e.g., `Vessel`). Framework-independent. | `/src/app/domain/models/` |
| **Repository Adapter (Infrastructure)** | **The Implementation.** Implements a repository interface from the Domain layer. It adapts the external API to the domain. | `/src/app/infrastructure/adapters/http/` (e.g., `vessel.repository.adapter.ts`) |
| **Mapper (Infrastructure)** | Transforms data between external DTOs and internal Domain Entities. | `/src/app/infrastructure/mappers/` (e.g., `vessel.mapper.ts`) |
| **Low-Level API Service (Infrastructure)** | Auto-generated functions that make direct HTTP calls. **These are an implementation detail used only by Repository Adapters.** | `/src/app/api/fn/` |
| **DTO (Infrastructure)** | Data Transfer Objects that define the structure of data from the external API. | `/src/app/api/models/` |

## Level 3 Logical View: The Clean Architecture Flow

This diagram illustrates the flow of dependencies. The outer layers depend on the inner layers.

```
+-------------------------------------------------------------------------------------------------+
|                                     Infrastructure Layer (/infrastructure)                      |
|                                                                                                 |
|  +------------------------+      +----------------------+      +-----------------------------+  |
|  |   Repository Adapter   |----->| Low-Level API Service|----->|         Backend API         |  |
|  | (/adapters/http)       |      | (/api/fn)            |      |         (External)          |  |
|  +------------------------+      +----------------------+      +-----------------------------+  |
|              ^                                                                                  |
+--------------|----------------------------------------------------------------------------------+
               | (Dependency Inversion)
+--------------|----------------------------------------------------------------------------------+
|              |                                 Application Layer (/application)                 |
|   +----------+-----------+                                                                       |
|   | Repository Interface |<-----+--------------------------+                                    |
|   |     (/domain/repositories) |   Application Service    |                                    |
|   +----------------------+      |        (Use Case)        |                                    |
|                                 |      (/use-cases)        |                                    |
|                                 +------------+-------------+                                    |
+----------------------------------------------|--------------------------------------------------+
                                               |
+----------------------------------------------|--------------------------------------------------+
|                                              |               Presentation Layer (/presentation)   |
|                                  +-----------v------------+                                      |
|                                  | Component (Controller/ |----->+-----------+                   |
|                                  |        ViewModel)      |      |   View    |                   |
|                                  | (/features)            |      |  (HTML)   |                   |
|                                  +------------------------+      +-----------+                   |
|                                                                                                 |
+-------------------------------------------------------------------------------------------------+

```

### Example Flow: Creating a New Vessel

This flow demonstrates how the layers work together in practice.

1.  **View (`.../presentation/features/vessels/create/vessels-create.html`)**: The user fills a form and clicks a button, triggering a method in the component.
2.  **Component (`.../vessels-create.component.ts`)**: The component, acting as the Controller, calls the appropriate Use Case. It has a `CreateVesselUseCase` injected.
3.  **Application Service (`.../application/use-cases/create-vessel.use-case.ts`)**: The `execute` method runs. It validates data, creates a `Vessel` **Domain Entity** (from `/domain/models/`), and then calls the repository.
4.  **Repository Call**: The use case, which has the `IVesselRepository` interface (from `/domain/repositories/`) injected, calls `this.vesselRepository.create(vessel)`.
5.  **Repository Adapter (`.../infrastructure/adapters/http/vessel.repository.adapter.ts`)**: Angular's dependency injection provides the concrete implementation. This adapter receives the `Vessel` entity.
6.  **Mapper (`.../infrastructure/mappers/vessel.mapper.ts`)**: The adapter uses the mapper to convert the `Vessel` entity into a DTO (from `/api/models/`).
7.  **Low-Level API Service (`.../api/fn/vessel-record/api-vessel-record-post-json.ts`)**: The adapter calls this generated function with the DTO.
8.  **HTTP & Backend**: The request is sent, processed by the backend, and a response is returned.
9.  **Return Flow**: The response flows back to the use case, and finally to the component, which, acting as the ViewModel, updates its state so the View can display the result.
