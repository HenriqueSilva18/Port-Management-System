frontend-spa/
├── src/
│   ├── pages/
│   │   └── SchedulingPage.tsx        # 🆕 Main scheduling interface page
│   ├── components/
│   │   ├── scheduling/
│   │   │   ├── DatePicker.tsx        # 🆕 Date selection component
│   │   │   ├── AlgorithmSelector.tsx # 🆕 Algorithm choice component
│   │   │   ├── ScheduleTable.tsx     # 🆕 Results table display
│   │   │   ├── ScheduleTimeline.tsx  # 🆕 Timeline visualization (optional)
│   │   │   └── LoadingIndicator.tsx  # 🆕 Progress/loading feedback
│   ├── services/
│   │   ├── api/
│   │   │   ├── schedulingService.ts  # 🆕 IARTI API integration
│   │   │   └── apiClient.ts          # 🔄 Update with IARTI endpoints
│   │   └── utils/
│   │       └── dateUtils.ts          # 🆕 Date formatting utilities
│   ├── types/
│   │   └── scheduling.types.ts       # 🆕 TypeScript interfaces
│   └── styles/
│       └── scheduling.css            # 🆕 Scheduling page styles
└── package.json                       # 🔄 Update dependencies if needed