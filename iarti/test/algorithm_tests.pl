% ==============================================================================
% ALGORITHM TESTS (US 4.3.2 and US 4.3.3)
% ==============================================================================
% Run with: swipl -g "run_tests" -t halt test/algorithm_tests.pl

:- module(algorithm_tests, []).

:- use_module(library(plunit)).
:- use_module('../algorithm/genetic').
:- use_module('../algorithm/dock_rebalancing').
:- use_module('../scheduling/automatic_scheduler').

% ------------------------------------------------------------------------------
% Test Data
% ------------------------------------------------------------------------------

test_vessels_small(Vessels) :-
    Vessels = [
        _{vesselIMO: 'IMO0000001', assignedDock: 'DCK0000001', 
          hoursArrival: '2025-11-15T08:00:00', expectedDeparture: '2025-11-15T12:00:00',
          containersLoad: 40, containersUnload: 40},
        _{vesselIMO: 'IMO0000002', assignedDock: 'DCK0000001', 
          hoursArrival: '2025-11-15T10:00:00', expectedDeparture: '2025-11-15T14:00:00',
          containersLoad: 30, containersUnload: 30}
    ].

test_vessels_medium(Vessels) :-
    findall(V, (
        between(1, 10, N),
        atom_number(NAtom, N),
        atom_concat('IMO000000', NAtom, IMO),
        HourStart is 6 + N,
        format(atom(Arrival), '2025-11-15T~|~`0t~d~2+:00:00', [HourStart]),
        HourEnd is HourStart + 4,
        format(atom(Departure), '2025-11-15T~|~`0t~d~2+:00:00', [HourEnd]),
        DockNum is (N mod 3) + 1,
        atom_number(DockNumAtom, DockNum),
        atom_concat('DCK000000', DockNumAtom, Dock),
        V = _{vesselIMO: IMO, assignedDock: Dock, 
              hoursArrival: Arrival, expectedDeparture: Departure,
              containersLoad: 30, containersUnload: 30}
    ), Vessels).

% ------------------------------------------------------------------------------
% Automatic Scheduler Tests (US 4.3.2)
% ------------------------------------------------------------------------------

:- begin_tests(automatic_scheduler).

test(strategy_selection_optimal, [true(Strategy == 'optimal')]) :-
    N = 3,
    automatic_scheduler:select_limit_strategy(N, Strategy).

test(strategy_selection_heuristic, [true(Strategy == 'heuristic')]) :-
    N = 10,
    automatic_scheduler:select_limit_strategy(N, Strategy).

test(strategy_selection_genetic, [true(Strategy == 'genetic')]) :-
    N = 25,
    automatic_scheduler:select_limit_strategy(N, Strategy).

test(strategy_selection_boundary_5, [true(Strategy == 'heuristic')]) :-
    N = 5,
    automatic_scheduler:select_limit_strategy(N, Strategy).

test(strategy_selection_boundary_20, [true(Strategy == 'heuristic')]) :-
    N = 20,
    automatic_scheduler:select_limit_strategy(N, Strategy).

test(strategy_selection_boundary_21, [true(Strategy == 'genetic')]) :-
    N = 21,
    automatic_scheduler:select_limit_strategy(N, Strategy).

:- end_tests(automatic_scheduler).

% ------------------------------------------------------------------------------
% Genetic Algorithm Tests (US 4.3.2)
% ------------------------------------------------------------------------------

:- begin_tests(genetic_algorithm).

test(genetic_produces_schedule, [true(is_list(Schedule))]) :-
    test_vessels_small(Vessels),
    genetic:run_genetic(Vessels, Schedule-_Delay).

test(genetic_calculates_delay, [true(Delay >= 0)]) :-
    test_vessels_small(Vessels),
    genetic:run_genetic(Vessels, _Schedule-Delay).

:- end_tests(genetic_algorithm).

% ------------------------------------------------------------------------------
% Dock Rebalancing Tests (US 4.3.3)
% ------------------------------------------------------------------------------

:- begin_tests(dock_rebalancing).

test(evaluate_allocation_returns_delay, [true(Delay >= 0)]) :-
    test_vessels_small(Vessels),
    dock_rebalancing:evaluate_allocation(Vessels, [], Delay).

test(extract_allocation_returns_list, [true(length(Allocation, 2))]) :-
    test_vessels_small(Vessels),
    dock_rebalancing:extract_allocation(Vessels, Allocation).

:- end_tests(dock_rebalancing).

% ------------------------------------------------------------------------------
% Run all tests
% ------------------------------------------------------------------------------

run_tests :-
    run_tests(automatic_scheduler),
    run_tests(genetic_algorithm),
    run_tests(dock_rebalancing).
