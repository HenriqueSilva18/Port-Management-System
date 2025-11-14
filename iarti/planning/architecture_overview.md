┌─────────────────────────────────────────────────────────────┐
│              Frontend Module (Separate SPA)                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Scheduling Interface Component                      │  │
│  │  - Date Picker (target date)                         │  │
│  │  - Algorithm Selector (optimal/heuristic)            │  │
│  │  - Generate Button                                   │  │
│  │  - Results Table (vessel, times, crane, staff)       │  │
│  │  - Timeline Visualization (optional)                 │  │
│  │  - Loading/Progress Indicators                       │  │
│  │  - Warnings (infeasibility alerts)                   │  │
│  └──────────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────────┘
│ HTTPS/REST
│ POST /api/iarti/schedule/daily
│
┌──────────────────────▼──────────────────────────────────────┐
│         IARTI Planning & Scheduling Module                  │
│              (Prolog + HTTP Server)                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  server.pl (✅ exists)                               │  │
│  │  - HTTP handlers                                     │  │
│  │  - CORS support                                      │  │
│  │  - OpenAPI/Swagger (via Dockerfile)                 │  │
│  └──────────────────┬───────────────────────────────────┘  │
│                     │                                       │
│  ┌──────────────────▼───────────────────────────────────┐  │
│  │  Data Aggregation (🆕 NEW)                           │  │
│  │  - Fetch approved notifications                      │  │
│  │  - Fetch available resources/cranes                  │  │
│  │  - Fetch available staff                             │  │
│  │  - Fetch docks                                       │  │
│  └──────────────────┬───────────────────────────────────┘  │
│                     │                                       │
│  ┌──────────────────▼───────────────────────────────────┐  │
│  │  Data Transformation (🆕 NEW)                        │  │
│  │  - Convert datetime to hour-of-week                  │  │
│  │  - Calculate operation times                         │  │
│  │  - Transform to Prolog facts                         │  │
│  └──────────────────┬───────────────────────────────────┘  │
│                     │                                       │
│  ┌──────────────────▼───────────────────────────────────┐  │
│  │  Optimal Scheduler (🆕 adapted from .pl files)       │  │
│  │  - Generate all permutations                         │  │
│  │  - Sequence temporization                            │  │
│  │  - Calculate delays                                  │  │
│  │  - Find minimum delay sequence                       │  │
│  └──────────────────┬───────────────────────────────────┘  │
│                     │                                       │
│  ┌──────────────────▼───────────────────────────────────┐  │
│  │  Result Formatter (🆕 NEW)                           │  │
│  │  - Assign resources to operations                    │  │
│  │  - Format to JSON                                    │  │
│  │  - Include metrics                                   │  │
│  └──────────────────────────────────────────────────────┘  │
└──────────────────────┬──────────────────────────────────────┘
│ HTTPS/REST API calls
│
┌──────────────────────▼──────────────────────────────────────┐
│              Existing Backend Modules                       │
│  - GET /api/VesselVisitNotification?date=X&status=approved │
│  - GET /api/PhysicalResource?available=true&type=crane     │
│  - GET /api/Staff?available=true                           │
│  - GET /api/Dock                                           │
│  - GET /api/Vessel/{id}                                    │
└─────────────────────────────────────────────────────────────┘