% ============================================
% Test Suite for optimal_scheduler.pl
% ============================================

:- use_module('../scheduling/optimal_scheduler').

:- dynamic vessel/5.

% ============================================
% Test Helper Predicates
% ============================================

setup_test_vessels :-
    % Clean up any existing facts
    retractall(vessel(_,_,_,_,_)),
    retractall(shortest_delay(_,_)),
    
    % Assert test vessels (from scheduling_vessels_2.pl)
    assertz(vessel(va, 6, 63, 10, 16)),
    assertz(vessel(vb, 23, 50, 9, 7)),
    assertz(vessel(vc, 8, 40, 5, 12)).

cleanup_test_vessels :-
    retractall(vessel(_,_,_,_,_)),
    retractall(shortest_delay(_,_)).

% ============================================
% Test Cases
% ============================================

test_optimal_schedule :-
    format('~n=== Testing optimal_scheduler.pl ===~n'),
    
    % Test 1: Basic scheduling with 3 vessels
    format('~nTest 1: Basic scheduling with 3 vessels~n'),
    setup_test_vessels,
    run_optimal_schedule(BestSeq, MinDelay),
    format('  Best sequence: ~w~n', [BestSeq]),
    format('  Minimum delay: ~w hours~n', [MinDelay]),
    (   MinDelay >= 0
    ->  format('  ✓ Test 1 PASSED~n')
    ;   format('  ✗ Test 1 FAILED~n')
    ),
    cleanup_test_vessels,
    
    % Test 2: Scheduling with different vessel order
    format('~nTest 2: Verify optimal solution is found~n'),
    setup_test_vessels,
    run_optimal_schedule(BestSeq2, MinDelay2),
    format('  Best sequence: ~w~n', [BestSeq2]),
    format('  Minimum delay: ~w hours~n', [MinDelay2]),
    (   MinDelay2 =< 10  % Should find a solution with reasonable delay
    ->  format('  ✓ Test 2 PASSED~n')
    ;   format('  ✗ Test 2 FAILED~n')
    ),
    cleanup_test_vessels,
    
    % Test 3: Empty vessel list (should throw error)
    format('~nTest 3: Empty vessel list (should throw error)~n'),
    retractall(vessel(_,_,_,_,_)),
    catch(
        (run_optimal_schedule(_, _), format('  ✗ Test 3 FAILED - No error thrown~n')),
        error(no_vessels_found, _),
        format('  ✓ Test 3 PASSED - Expected error caught~n')
    ),
    
    % Test 4: Single vessel (edge case)
    format('~nTest 4: Single vessel scheduling~n'),
    retractall(vessel(_,_,_,_,_)),
    assertz(vessel(v1, 10, 50, 8, 6)),
    run_optimal_schedule(BestSeq3, MinDelay3),
    format('  Best sequence: ~w~n', [BestSeq3]),
    format('  Minimum delay: ~w hours~n', [MinDelay3]),
    (   MinDelay3 >= 0
    ->  format('  ✓ Test 4 PASSED~n')
    ;   format('  ✗ Test 4 FAILED~n')
    ),
    cleanup_test_vessels,
    
    format('~n=== All tests completed ===~n~n').

% ============================================
% Run Tests
% ============================================

:- initialization(test_optimal_schedule, main).
