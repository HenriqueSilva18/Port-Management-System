% Test file for genetic algorithms and heuristics.
% Contains two test sets:
%   - test_small: 6 vessels (brute force, DSPT, genetic)
%   - test_large: 30 vessels (DSPT and genetic only)

:- use_module('../algorithm/genetic').
:- consult('../algorithm/common.pl').
:- consult('../algorithm/brute_force.pl').
:- consult('../algorithm/dspt.pl').

% Import data from genetic_data.pl
:- use_module('../data/genetic_data', []).

:- dynamic vessel/5.

% Run all tests
run_all_tests :-
    write('Genetic Algorithm Test Suite'), nl, nl,
    test_small,
    test_large,
    write('Done.'), nl.

% Small test (6 vessels): Brute Force + DSPT + Genetic
test_small :-
    write('Small Test (6 vessels): Brute Force, DSPT, Genetic'), nl,
    load_small_vessels,
    run_and_report('Brute Force', brute_force),
    run_and_report('DSPT', heuristic_dspt),
    run_and_report('Genetic', run_genetic),
    nl.

% Large test (30 vessels): DSPT + Genetic
test_large :-
    write('Large Test (30 vessels): DSPT, Genetic'), nl,
    load_large_vessels,
    run_and_report('DSPT', heuristic_dspt),
    run_and_report('Genetic', run_genetic),
    nl.

% Load first N vessels for testing
load_n_vessels(N) :-
    clear_vessels,
    findall(vessel(ID, Arr, Dep, Unload, Load), 
            genetic_data:vessel(ID, Arr, Dep, Unload, Load), 
            AllVessels),
    length(SubList, N),
    append(SubList, _, AllVessels),
    load_vessel_list(SubList).

load_vessel_list([]).
load_vessel_list([vessel(ID, Arr, Dep, Unload, Load)|Rest]) :-
    asserta(vessel(ID, Arr, Dep, Unload, Load)),
    load_vessel_list(Rest).

% Load 6 vessels for small test
load_small_vessels :-
    load_n_vessels(6).

% Load all 30 vessels for large test
load_large_vessels :-
    load_n_vessels(30).

% Report helpers
run_and_report(AlgorithmName, Predicate) :-
    write('--- '), write(AlgorithmName), write(' ---'), nl,
    get_time(Ti),
    run_and_report_dispatch(Predicate, Ti).

run_and_report_dispatch(Predicate, Ti) :-
    call(Predicate, Seq, Delay),
    !,
    get_time(Tf),
    T is Tf - Ti,
    length(Seq, NumVessels),
    format('Sequence Length: ~w~n', [NumVessels]),
    format('Total Delay: ~w~n', [Delay]),
    format('Execution Time: ~6fs~n', [T]),
    nl.

run_and_report_dispatch(_, _) :-
    write('Execution failed or produced no result.'), nl, nl.

% Clear all vessel facts one by one using retract
clear_vessels :-
    retract(vessel(_, _, _, _, _)),
    fail.
clear_vessels.
