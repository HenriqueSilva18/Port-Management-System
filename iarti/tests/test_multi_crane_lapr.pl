:- begin_tests(multi_crane_lapr).
:- use_module('../lapr5/multi_crane_lapr').

test(basic_schedule) :-
    Data = _{
        approvedVessels: [
            _{vesselIMO: "IMO1", assignedDock: "Dock1", hoursArrival: "2024-12-01T08:00:00", expectedDeparture: "2024-12-01T12:00:00", containersUnload: 60, containersLoad: 0},
            _{vesselIMO: "IMO2", assignedDock: "Dock1", hoursArrival: "2024-12-01T09:00:00", expectedDeparture: "2024-12-01T13:00:00", containersUnload: 30, containersLoad: 30}
        ],
        availableCranes: [
            _{code: "C1", assignedDock: "Dock1", containersPerHour: 30},
            _{code: "C2", assignedDock: "Dock1", containersPerHour: 30}
        ]
    },
    solve_multi_crane_internal(Data, Schedule, TotalDelay),
    assertion(is_list(Schedule)),
    assertion(length(Schedule, 2)),
    assertion(number(TotalDelay)).

:- end_tests(multi_crane_lapr).
