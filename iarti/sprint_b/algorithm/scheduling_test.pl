% ==============================================================================
% FILE: scheduling_test.pl
% DESCRIPTION: Test runner for multiple scenarios.
% ==============================================================================

:- use_module(scheduling).

run_all_tests :-
    write('==============================================='), nl,
    write('      SINGLE DOCK SCHEDULING TESTS             '), nl,
    write('==============================================='), nl,
    
    % --- TEST CASE 1: SMALL DATASET ---
    run_test_case(small),
    
    nl, write('-----------------------------------------------'), nl,
    
    % --- TEST CASE 2: LARGE DATASET ---
    run_test_case(large),
    
    nl, write('==============================================='), nl,
    write('All tests completed.').

run_test_case(Scenario) :-
    % Measure execution time
    get_time(TStart),
    
    % Run scheduler for specific scenario
    run_scheduler(Scenario, Algo, Sequence, Cost),
    
    get_time(TEnd),
    Duration is TEnd - TStart,
    
    % Output Results
    nl, write('>>> RESULT SUMMARY <<<'), nl,
    format('Scenario:           ~w~n', [Scenario]),
    format('Algorithm Selected: ~w~n', [Algo]),
    format('Total Delay:        ~w~n', [Cost]),
    format('Time Taken:         ~3f seconds~n', [Duration]),
    format('Sequence:           ~w~n', [Sequence]).

% Entry point
:- run_all_tests.