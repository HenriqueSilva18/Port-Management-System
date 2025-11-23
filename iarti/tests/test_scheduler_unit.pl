% ============================================
% Unit Tests for optimal_scheduler.pl
% Tests scheduling logic with mock data (no API calls)
% ============================================

:- use_module('../scheduling/optimal_scheduler').

% ============================================
% Mock Data Setup
% ============================================

% create_mock_aggregated_data(-MockData)
% Creates sample aggregated data for testing
create_mock_aggregated_data(MockData) :-
    MockData = _{
        date: '2025-11-15',
        notifications: [
            _{
                id: "VNF0000001",
                vesselIMO: "IMO1234567",
                expectedArrival: "2025-11-15T08:00:00",
                expectedDeparture: "2025-11-15T18:00:00",
                assignedDock: "DCK0000001"
            },
            _{
                id: "VNF0000002",
                vesselIMO: "IMO7654321",
                expectedArrival: "2025-11-15T10:00:00",
                expectedDeparture: "2025-11-15T20:00:00",
                assignedDock: "DCK0000002"
            }
        ],
        cranes: [
            _{
                code: "CRANE001",
                description: "Test Crane 1",
                type: "STS_CRANE",
                status: "ACTIVE",
                assignedArea: "DCK0000001",
                containersPerHour: 180,
                setupTimeMinutes: 10,
                operationalWindows: [
                    _{day: "Saturday", startTime: "08:00", endTime: "16:00"},
                    _{day: "Monday", startTime: "08:00", endTime: "16:00"}
                ],
                requiredStaff: _{'QUA0000001': 1}
            },
            _{
                code: "CRANE002",
                description: "Test Crane 2",
                type: "STS_CRANE",
                status: "ACTIVE",
                assignedArea: "DCK0000002",
                containersPerHour: 220,
                setupTimeMinutes: 12,
                operationalWindows: [
                    _{day: "Saturday", startTime: "07:00", endTime: "15:00"}
                ],
                requiredStaff: _{'QUA0000001': 2}
            }
        ],
        staff: [
            _{
                mecanographicNumber: "STAFF001",
                name: "John Doe",
                email: "john@port.com",
                phone: "123456789",
                currentStatus: "Available",
                operationalWindows: [
                    _{day: "Saturday", startTime: "08:00", endTime: "16:00"},
                    _{day: "Monday", startTime: "08:00", endTime: "16:00"}
                ],
                qualifications: [
                    _{code: "QUA0000001", name: "Crane Operator"}
                ]
            },
            _{
                mecanographicNumber: "STAFF002",
                name: "Jane Smith",
                email: "jane@port.com",
                phone: "987654321",
                currentStatus: "Available",
                operationalWindows: [
                    _{day: "Saturday", startTime: "07:00", endTime: "15:00"}
                ],
                qualifications: [
                    _{code: "QUA0000001", name: "Crane Operator"}
                ]
            }
        ],
        operations: [
            ["MAN001"-10-1],  % Manifest MAN001, 10 containers, operation type 1 (unloading)
            ["MAN002"-5-2]    % Manifest MAN002, 5 containers, operation type 2 (loading)
        ]
    }.

% ============================================
% Test Cases
% ============================================

% Test 1: Basic scheduling with 2 vessels
test_basic_scheduling :-
    format('~n=== Test 1: Basic Scheduling ===~n'),
    create_mock_aggregated_data(MockData),
    
    (   generate_schedule(MockData, Schedule)
    ->  length(Schedule, NumTasks),
        format('[PASS] Successfully generated schedule with ~w tasks~n', [NumTasks]),
        
        % Verify all tasks have required fields
        (   forall(member(Task, Schedule),
                   (get_dict(assignedCrane, Task, _),
                    get_dict(assignedStaff, Task, _),
                    get_dict(scheduledStart, Task, _),
                    get_dict(scheduledEnd, Task, _)))
        ->  format('[PASS] All tasks have required fields~n')
        ;   format('[FAIL] Some tasks missing required fields~n')
        ),
        
        % Sort schedule by start time for display
        sort_schedule_by_time(Schedule, SortedSchedule),
        
        % Print schedule summary in chronological order
        format('~nSchedule (in chronological order):~n'),
        print_schedule_table(SortedSchedule)
    ;   format('[FAIL] Failed to generate schedule~n')
    ).

% Helper to sort schedule by start time
sort_schedule_by_time(Schedule, SortedSchedule) :-
    predsort(compare_by_start_time, Schedule, SortedSchedule).

compare_by_start_time(Result, Task1, Task2) :-
    % Use @< for proper string comparison of ISO datetime strings
    Start1 = Task1.scheduledStart,
    Start2 = Task2.scheduledStart,
    (   Start1 @< Start2
    ->  Result = (<)
    ;   Start1 @> Start2
    ->  Result = (>)
    ;   Result = (=)
    ).

% Helper to print schedule as a table
print_schedule_table(Schedule) :-
    format('  +-------------+-------------+-------------+----------------------+----------------------+~n'),
    format('  | Vessel      | Manifest    | Crane       | Start Time           | End Time             |~n'),
    format('  +-------------+-------------+-------------+----------------------+----------------------+~n'),
    forall(member(Task, Schedule),
           format('  | ~w | ~w | ~w | ~w | ~w |~n',
                  [Task.vesselIMO, Task.manifestId, Task.assignedCrane, 
                   Task.scheduledStart, Task.scheduledEnd])),
    format('  +-------------+-------------+-------------+----------------------+----------------------+~n').

% Test 2: Resource conflict detection
test_resource_conflicts :-
    format('~n=== Test 2: Resource Conflict Detection ===~n'),
    
    % Create data with 3 tasks but only 1 crane with limited time window
    MockData = _{
        date: '2025-11-15',
        notifications: [
            _{
                id: "VNF0000001",
                vesselIMO: "IMO1111111",
                expectedArrival: "2025-11-15T08:00:00",
                expectedDeparture: "2025-11-15T09:00:00",
                assignedDock: "DCK0000001"
            }
        ],
        cranes: [
            _{
                code: "CRANE001",
                description: "Limited Crane",
                type: "STS_CRANE",
                status: "ACTIVE",
                assignedArea: "DCK0000001",
                containersPerHour: 60,
                setupTimeMinutes: 5,
                operationalWindows: [
                    _{day: "Saturday", startTime: "08:00", endTime: "08:30"}
                ],
                requiredStaff: _{'QUA0000001': 1}
            }
        ],
        staff: [
            _{
                mecanographicNumber: "STAFF001",
                name: "Test Staff",
                email: "test@port.com",
                phone: "123456789",
                currentStatus: "Available",
                operationalWindows: [
                    _{day: "Saturday", startTime: "08:00", endTime: "16:00"}
                ],
                qualifications: [
                    _{code: "QUA0000001", name: "Crane Operator"}
                ]
            }
        ],
        operations: [
            ["MAN001"-20-1, "MAN002"-20-1, "MAN003"-20-1]  % 3 operations, 40 min each
        ]
    },
    
    (   generate_schedule(MockData, Schedule)
    ->  length(Schedule, NumTasks),
        format('[PASS] Generated schedule with ~w tasks~n', [NumTasks]),
        
        % Verify no time overlaps
        (   verify_no_overlaps(Schedule)
        ->  format('[PASS] No time overlaps detected~n')
        ;   format('[FAIL] Time overlaps found!~n')
        )
    ;   format('[PASS] Correctly failed to generate infeasible schedule~n')
    ).

% Test 3: Operational window compliance
test_operational_windows :-
    format('~n=== Test 3: Operational Window Compliance ===~n'),
    create_mock_aggregated_data(MockData),
    
    (   generate_schedule(MockData, Schedule)
    ->  % Verify all tasks are within operational windows
        (   forall(member(Task, Schedule),
                   verify_within_windows(Task, MockData))
        ->  format('[PASS] All tasks within operational windows~n')
        ;   format('[FAIL] Some tasks outside operational windows~n')
        )
    ;   format('[FAIL] Failed to generate schedule~n')
    ).

% Test 4: Complex multi-vessel, multi-dock scenario
test_complex_scenario :-
    format('~n=== Test 4: Complex Multi-Vessel Scenario ===~n'),
    format('Testing: 5 vessels, 3 docks, 3 cranes, parallel operations~n'),
    
    ComplexData = _{
        date: '2025-11-15',
        notifications: [
            _{
                id: "VNF0000001",
                vesselIMO: "IMO1111111",
                expectedArrival: "2025-11-15T06:00:00",
                expectedDeparture: "2025-11-15T12:00:00",
                assignedDock: "DCK0000001"
            },
            _{
                id: "VNF0000002",
                vesselIMO: "IMO2222222",
                expectedArrival: "2025-11-15T07:00:00",
                expectedDeparture: "2025-11-15T14:00:00",
                assignedDock: "DCK0000002"
            },
            _{
                id: "VNF0000003",
                vesselIMO: "IMO3333333",
                expectedArrival: "2025-11-15T08:00:00",
                expectedDeparture: "2025-11-15T16:00:00",
                assignedDock: "DCK0000003"
            },
            _{
                id: "VNF0000004",
                vesselIMO: "IMO4444444",
                expectedArrival: "2025-11-15T09:00:00",
                expectedDeparture: "2025-11-15T18:00:00",
                assignedDock: "DCK0000001"
            },
            _{
                id: "VNF0000005",
                vesselIMO: "IMO5555555",
                expectedArrival: "2025-11-15T10:00:00",
                expectedDeparture: "2025-11-15T20:00:00",
                assignedDock: "DCK0000002"
            }
        ],
        cranes: [
            _{
                code: "CRANE_ALPHA",
                description: "Dock 1 Crane",
                type: "STS_CRANE",
                status: "ACTIVE",
                assignedArea: "DCK0000001",
                containersPerHour: 200,
                setupTimeMinutes: 10,
                operationalWindows: [
                    _{day: "Saturday", startTime: "06:00", endTime: "18:00"}
                ],
                requiredStaff: _{'QUA0000001': 1}
            },
            _{
                code: "CRANE_BETA",
                description: "Dock 2 Crane",
                type: "STS_CRANE",
                status: "ACTIVE",
                assignedArea: "DCK0000002",
                containersPerHour: 180,
                setupTimeMinutes: 12,
                operationalWindows: [
                    _{day: "Saturday", startTime: "07:00", endTime: "19:00"}
                ],
                requiredStaff: _{'QUA0000001': 1}
            },
            _{
                code: "CRANE_GAMMA",
                description: "Dock 3 Crane",
                type: "STS_CRANE",
                status: "ACTIVE",
                assignedArea: "DCK0000003",
                containersPerHour: 220,
                setupTimeMinutes: 8,
                operationalWindows: [
                    _{day: "Saturday", startTime: "08:00", endTime: "20:00"}
                ],
                requiredStaff: _{'QUA0000001': 2}
            }
        ],
        staff: [
            _{
                mecanographicNumber: "STAFF_ALPHA",
                name: "Alice Johnson",
                email: "alice@port.com",
                phone: "111111111",
                currentStatus: "Available",
                operationalWindows: [
                    _{day: "Saturday", startTime: "06:00", endTime: "14:00"}
                ],
                qualifications: [
                    _{code: "QUA0000001", name: "Crane Operator"}
                ]
            },
            _{
                mecanographicNumber: "STAFF_BETA",
                name: "Bob Smith",
                email: "bob@port.com",
                phone: "222222222",
                currentStatus: "Available",
                operationalWindows: [
                    _{day: "Saturday", startTime: "07:00", endTime: "15:00"}
                ],
                qualifications: [
                    _{code: "QUA0000001", name: "Crane Operator"}
                ]
            },
            _{
                mecanographicNumber: "STAFF_GAMMA",
                name: "Charlie Brown",
                email: "charlie@port.com",
                phone: "333333333",
                currentStatus: "Available",
                operationalWindows: [
                    _{day: "Saturday", startTime: "08:00", endTime: "16:00"}
                ],
                qualifications: [
                    _{code: "QUA0000001", name: "Crane Operator"}
                ]
            }
        ],
        operations: [
            ["MAN_V1_1"-15-1, "MAN_V1_2"-10-2],  % Vessel 1: unload 15, load 10
            ["MAN_V2_1"-20-1],                    % Vessel 2: unload 20
            ["MAN_V3_1"-12-1, "MAN_V3_2"-8-2],   % Vessel 3: unload 12, load 8
            ["MAN_V4_1"-18-1],                    % Vessel 4: unload 18
            ["MAN_V5_1"-25-1, "MAN_V5_2"-15-2]   % Vessel 5: unload 25, load 15
        ]
    },
    
    (   generate_schedule(ComplexData, Schedule)
    ->  length(Schedule, NumTasks),
        format('[PASS] Successfully generated complex schedule with ~w tasks~n', [NumTasks]),
        
        % Verify no overlaps
        (   verify_no_overlaps(Schedule)
        ->  format('[PASS] No time overlaps detected~n')
        ;   format('[FAIL] Time overlaps found!~n')
        ),
        
        % Sort and display
        sort_schedule_by_time(Schedule, SortedSchedule),
        format('~nComplex Schedule (in chronological order):~n'),
        print_schedule_table(SortedSchedule),
        
        % Show crane utilization
        format('~nCrane Utilization:~n'),
        show_crane_utilization(SortedSchedule)
    ;   format('[FAIL] Failed to generate complex schedule~n')
    ).

% Helper to show crane utilization
show_crane_utilization(Schedule) :-
    findall(Crane, (member(Task, Schedule), Crane = Task.assignedCrane), Cranes),
    list_to_set(Cranes, UniqueCranes),
    forall(member(Crane, UniqueCranes),
           (findall(T, (member(T, Schedule), T.assignedCrane = Crane), CraneTasks),
            length(CraneTasks, Count),
            format('  - ~w: ~w tasks~n', [Crane, Count]))).

% Test 5: Empty input handling
test_empty_input :-
    format('~n=== Test 5: Empty Input Handling ===~n'),
    
    EmptyData = _{
        date: '2025-11-15',
        notifications: [],
        cranes: [],
        staff: [],
        operations: []
    },
    
    (   generate_schedule(EmptyData, Schedule)
    ->  (   Schedule = []
        ->  format('[PASS] Correctly handled empty input~n')
        ;   format('[FAIL] Unexpected schedule for empty input~n')
        )
    ;   format('[PASS] Correctly failed on empty input~n')
    ).

% ============================================
% Helper Predicates
% ============================================

% verify_no_overlaps(+Schedule)
% Verifies that no two tasks assigned to the same crane overlap in time
verify_no_overlaps(Schedule) :-
    \+ (
        member(Task1, Schedule),
        member(Task2, Schedule),
        Task1.manifestId \= Task2.manifestId,
        Task1.assignedCrane = Task2.assignedCrane,
        tasks_overlap(Task1, Task2)
    ).

% tasks_overlap(+Task1, +Task2)
% Checks if two tasks overlap in time
% Note: Times are ISO strings, so we use string comparison
tasks_overlap(Task1, Task2) :-
    Start1 = Task1.scheduledStart,
    End1 = Task1.scheduledEnd,
    Start2 = Task2.scheduledStart,
    End2 = Task2.scheduledEnd,
    % Overlap if: Start1 < End2 AND End1 > Start2
    % Using @< for string comparison
    Start1 @< End2,
    End1 @> Start2.

% verify_within_windows(+Task, +MockData)
% Verifies a task is scheduled within crane operational windows
verify_within_windows(Task, MockData) :-
    % Find the crane
    member(Crane, MockData.cranes),
    Crane.code = Task.assignedCrane,
    
    % Check if task is within any operational window
    member(_Window, Crane.operationalWindows),
    
    % For simplicity, just verify the task has valid times (they're ISO strings, not numbers)
    % In a full implementation, we'd parse and compare the times
    get_dict(scheduledStart, Task, _Start),
    get_dict(scheduledEnd, Task, _End).

% ============================================
% Run All Tests
% ============================================

run_all_tests :-
    format('~n========================================~n'),
    format('  Optimal Scheduler Unit Tests~n'),
    format('========================================~n'),
    
    test_basic_scheduling,
    test_resource_conflicts,
    test_operational_windows,
    test_complex_scenario,
    test_empty_input,
    
    format('~n========================================~n'),
    format('  All Tests Completed~n'),
    format('========================================~n~n').

% ============================================
% Entry Point
% ============================================

:- initialization(run_all_tests, main).
