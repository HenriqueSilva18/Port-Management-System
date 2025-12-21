% Test Scheduling
:- consult('../algorithm/scheduling').
:- use_module('../data/scheduling_data', [small_vessels/1, medium_vessels/1, large_vessels/1]).

run_tests :-
    nl,
    run_test_brute_force,
    run_test_dspt_fast,
    run_test_hybrid,
    nl, write('Done.'), nl, !.

% ==============================================================================
% Test 1: Small dataset (6 vessels) - should use Brute Force
% ==============================================================================

run_test_brute_force :-
    write('Test 1: Brute Force (< 10 vessels)'), nl,
    small_vessels(Vessels),
    length(Vessels, NumVessels),
    load_vessels(Vessels),
    schedule(fast, Algorithm, Sequence, Delay),
    format('  Vessels: ~w~n', [NumVessels]),
    format('  Algorithm: ~w~n', [Algorithm]),
    format('  Delay: ~2f~n', [Delay]),
    format('  Sequence: ~w~n', [Sequence]),
    check_pass_brute_force(Algorithm), nl, nl.

check_pass_brute_force(brute_force) :- write('PASS').
check_pass_brute_force(X) :- X \== brute_force, write('FAIL').

% ==============================================================================
% Test 2: Medium dataset (10 vessels) + fast mode - should use DSPT
% ==============================================================================

run_test_dspt_fast :-
    write('Test 2: DSPT (>= 10 vessels, fast mode)'), nl,
    medium_vessels(Vessels),
    length(Vessels, NumVessels),
    load_vessels(Vessels),
    schedule(fast, Algorithm, Sequence, Delay),
    format('  Vessels: ~w~n', [NumVessels]),
    format('  Algorithm: ~w~n', [Algorithm]),
    format('  Delay: ~2f~n', [Delay]),
    format('  Sequence: ~w~n', [Sequence]),
    check_pass_dspt(Algorithm), nl, nl.

check_pass_dspt(dspt) :- write('PASS').
check_pass_dspt(X) :- X \== dspt, write('FAIL').

% ==============================================================================
% Test 3: Large dataset (15 vessels) + optimal mode - runs both, returns winner
% ==============================================================================

run_test_hybrid :-
    write('Test 3: Hybrid (>= 10 vessels, optimal mode)'), nl,
    large_vessels(Vessels),
    length(Vessels, NumVessels),
    load_vessels(Vessels),
    schedule(optimal, Algorithm, Sequence, Delay),
    format('  Vessels: ~w~n', [NumVessels]),
    format('  Winner: ~w~n', [Algorithm]),
    format('  Delay: ~2f~n', [Delay]),
    format('  Sequence: ~w~n', [Sequence]),
    check_pass_hybrid(Algorithm), nl, nl.

check_pass_hybrid(dspt) :- write('PASS').
check_pass_hybrid(genetic) :- write('PASS').
check_pass_hybrid(X) :- X \== dspt, X \== genetic, write('FAIL').

% ==============================================================================
% Helper: Load vessels into dynamic facts
% ==============================================================================

load_vessels(Vessels) :-
    clear_all_vessels,
    assert_vessels(Vessels).

clear_all_vessels :-
    retract(vessel(_, _, _, _, _)),
    fail.
clear_all_vessels.

assert_vessels([]).
assert_vessels([V|Rest]) :-
    asserta(V),
    assert_vessels(Rest).
