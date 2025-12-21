% Test file to evaluate heuristic performance on large datasets.

% --- IMPORTANT ---
% This file consults 'test_data_v2.pl' which contains 30 vessels.
% Brute force algorithm is NOT executed due to computational cost.

:- consult('../algorithm/common_large.pl').
:- consult('../algorithm/early_arrival.pl').
:- consult('../algorithm/early_departure.pl').
:- consult('../algorithm/spt.pl').
:- consult('../algorithm/mst.pl').
:- consult('../algorithm/wspt.pl').
:- consult('../algorithm/dspt.pl').
:- consult('../algorithm/dmst.pl').
:- use_module('../../sprint_c/algorithm/genetic').

run_heuristic_tests :-
    write('--- Running Heuristic Algorithms (N=30) ---'), nl,
    run_and_report('Heuristic: Early Arrival Time (EAT)', heuristic_early_arrival_time),
    run_and_report('Heuristic: Early Departure Time (EDT)', heuristic_early_departure_time),
    run_and_report('Heuristic: Shortest Processing Time (SPT)', heuristic_spt),
    run_and_report('Heuristic: Minimum Slack Time (MST)', heuristic_mst),
    run_and_report('Heuristic: Weighted Shortest Processing Time (WSPT)', heuristic_wspt),
    run_and_report('Heuristic: Dynamic Shortest Processing Time (DSPT)', heuristic_dspt),
    run_and_report('Heuristic: Dynamic Minimum Slack Time (DMST)', heuristic_dmst),
    run_and_report('Genetic Algorithm', run_genetic),
    write('--- All Heuristic Tests Finished ---'), nl.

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
    format('Execution Time: ~fs~n', [T]),
    nl.

run_and_report_dispatch(_, _) :-
    write('Execution failed or produced no result.'), nl, nl.
