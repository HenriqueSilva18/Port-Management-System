:- begin_tests(automatic_scheduler).

:- use_module('../scheduling/automatic_scheduler').
:- use_module('../lapr5/data/planning_data').

% Mock solvers to avoid real computation and dependency issues during unit testing of selection logic.
% We need to redefine them or mock the modules. 
% Since they are imported use_modules, mocking is harder without a mocking library.
% However, we can test the strategy selection logic if we separate it further,
% but solve_automatic_with_data does both selection and execution.
%
% For this test, we will trust that the execution branches work (integration),
% and we focus on verifying that for a given input size, the strategy is correct.
% We will rely on the fact that if we pass valid mock data, the solvers *should* return something or fail.
% If they fail, we might need to mock them.
%
% Actually, let's just mock the data and catch any execution errors, 
% but assume the Selection Logic was correct if we can verify it.
% But solve_automatic_with_data output variable Strategy IS the verification.

% Helper to create mock vessels
create_mock_vessels(N, Vessels) :-
    length(Vessels, N),
    maplist(mock_vessel, Vessels).

mock_vessel(V) :-
    V = _{
        vesselIMO: "TEST_IMO",
        assignedDock: "D1",
        hoursArrival: "2025-01-01T10:00:00",
        expectedDeparture: "2025-01-01T12:00:00",
        containersLoad: 10,
        containersUnload: 10
    }.

test(small_instance_optimal, [nondet]) :-
    create_mock_vessels(3, Vessels),
    Data = _{approvedVessels: Vessels},
    % We expect execution might fail if dependencies aren't perfect, but we want to check Strategy.
    % We accept failure in execution as long as we can infer Strategy? No, predicate fails.
    % So we must ensure execution succeeds or mock it.
    %
    % HACK: We can't easily mock the solvers here. 
    % Let's rely on the fact that for N=3 Brute Force is fast and valid if mock data is valid.
    solve_automatic_with_data(Data, _, _, _, Strategy),
    Strategy == 'optimal'.

test(medium_instance_heuristic, [nondet]) :-
    create_mock_vessels(10, Vessels),
    Data = _{approvedVessels: Vessels},
    solve_automatic_with_data(Data, _, _, _, Strategy),
    Strategy == 'heuristic'.

test(large_instance_genetic, [nondet]) :-
    create_mock_vessels(25, Vessels),
    Data = _{approvedVessels: Vessels},
    % Genetic might be slow or fail without proper context.
    % However, let's try.
    solve_automatic_with_data(Data, _, _, _, Strategy),
    Strategy == 'genetic'.

:- end_tests(automatic_scheduler).
