:- use_module(library(plunit)).
:- use_module('../lapr5/brute_force_lapr').

:- begin_tests(brute_force_lapr).

test(basic_schedule_brute_force) :-
    % Mock Data
    Data = _{
        approvedVessels: [
            _{
                vesselIMO: "IMO1",
                assignedDock: "D1",
                hoursArrival: "2024-12-01T08:00:00",
                expectedDeparture: "2024-12-01T10:00:00",
                containersUnload: 30,
                containersLoad: 0
            },
            _{
                vesselIMO: "IMO2",
                assignedDock: "D1",
                hoursArrival: "2024-12-01T09:00:00",
                expectedDeparture: "2024-12-01T12:00:00",
                containersUnload: 30,
                containersLoad: 0
            }
        ]
    },
    
    solve_brute_force_internal(Data, Schedule, TotalDelay),
    
    assertion(is_list(Schedule)),
    assertion(length(Schedule, 2)),
    assertion(TotalDelay >= 0).

:- end_tests(brute_force_lapr).
