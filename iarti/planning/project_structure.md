iarti-planning-scheduling/
├── server.pl                          # ✅ Already exists - Main HTTP server
├── Dockerfile                         # ✅ Already exists - Container config with Swagger
├── scheduling/
│   ├── optimal_scheduler.pl          # 🆕 Optimal algorithm (from scheduling_vessels_2.pl)
│   ├── heuristic_scheduler.pl        # 🆕 Heuristic algorithms (US 3.4.4 - Sprint B)
│   └── multi_crane_scheduler.pl      # 🆕 Multi-crane support (US 3.4.5 - Sprint B)
├── data/
│   ├── data_aggregation.pl           # 🆕 Fetch data from existing backend APIs
│   ├── data_transformation.pl        # 🆕 Transform JSON to Prolog facts
│   └── result_formatter.pl           # 🆕 Format Prolog results to JSON
├── utils/
│   ├── datetime_utils.pl             # 🆕 Date/time conversion helpers
│   └── validation.pl                 # 🆕 Input validation predicates
├── tests/
│   ├── test_optimal_scheduler.pl     # 🆕 Unit tests for scheduling
│   ├── test_data_aggregation.pl      # 🆕 Integration tests for API calls
│   └── test_full_flow.pl             # 🆕 End-to-end tests
├── docs/
│   └── API_DOCUMENTATION.md          # 🆕 API usage documentation
└── README.md                          # 🆕 Module documentation