% Load the scheduler_factory module first (which loads common.pl and algorithms)
:- use_module(scheduler_factory, [run_scheduling/4, get_scheduling_algorithm/4]).

% Abolish old vessel/5 facts then load our test data
:- abolish(vessel/5).
:- consult('test_data_v3.pl').

% ==============================================================================
% TEST RUNNER
% ==============================================================================

run_tests :-
    write('Loading Data...'), nl,
    findall(vessel(A,B,C,D,E), vessel(A,B,C,D,E), AllVessels),
    length(AllVessels, Total),
    write('Total Vessels Loaded: '), write(Total), nl, nl,
    
    run_test_case(1, "Small Dataset (<10), Normal Time", AllVessels, 5, 12, brute_force),
    run_test_case(2, "Medium Dataset (10-20), Normal Time", AllVessels, 15, 60, dspt),
    run_test_case(3, "Large Dataset (>20), Normal Time", AllVessels, 25, 60, genetic),
    run_test_case(4, "Medium Dataset, Tight Time (<10s)", AllVessels, 15, 5, genetic),
    
    write('All Tests Completed.'), nl.

% Helper para cortar a lista de navios e rodar
run_test_case(ID, Desc, AllVessels, N, TimeLimit, ExpectedAlgo) :-
    write('--------------------------------------------------'), nl,
    write('Test '), write(ID), write(': '), write(Desc), nl,
    
    % Preparar Dataset
    sublist(AllVessels, N, TestVessels),
    length(TestVessels, RealN),
    write('  Input: '), write(RealN), write(' vessels, TimeLimit: '), write(TimeLimit), write('s'), nl,
    
    % DEBUG: Test selection logic directly first
    scheduler_factory:get_scheduling_algorithm(RealN, TimeLimit, DirectAlgo, _DirectReason),
    write('  [DEBUG] Direct selection for N='), write(RealN), write(': '), write(DirectAlgo), nl,
    
    % Executar
    run_scheduling(TestVessels, TimeLimit, planning_response(Algo, _Schedule, Delay, Reason), _),
    
    % Verificar
    write('  Selected: '), write(Algo), write(' (Reason: '), write(Reason), write(')'), nl,
    write('  Result: Delay='), write(Delay), nl,
    
    (Algo == ExpectedAlgo ->
        write('  STATUS: PASS'), nl
    ;
        write('  STATUS: FAIL (Expected '), write(ExpectedAlgo), write(')'), nl
    ), !. % Cut to prevent backtracking

% Helper de lista
sublist(List, N, Sub) :-
    length(Sub, N),
    append(Sub, _, List), !.
sublist(List, _, List). % Se N > Length, retorna tudo

:- run_tests, halt.

