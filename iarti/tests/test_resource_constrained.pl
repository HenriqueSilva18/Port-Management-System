% ==============================================================================
% Unit Tests for Resource-Constrained Scheduling Algorithms
% ==============================================================================

:- begin_tests(resource_constrained).

:- use_module('../scheduling/resource_constrained_dspt').
:- use_module('../scheduling/resource_constrained_genetic').

% ==============================================================================
% RC-DSPT TESTS
% ==============================================================================

test(rc_dspt_schedules_with_resources) :-
    rc_dspt_from_data(Schedule, TotalDelay, ComputationTime),
    assertion(is_list(Schedule)),
    assertion(number(TotalDelay)),
    assertion(number(ComputationTime)),
    format('RC-DSPT Schedule: ~w~n', [Schedule]),
    format('RC-DSPT Total Delay: ~w minutes~n', [TotalDelay]),
    format('RC-DSPT Computation Time: ~w seconds~n', [ComputationTime]).

test(rc_dspt_assigns_cranes) :-
    rc_dspt_from_data(Schedule, _, _),
    % Verify all scheduled operations have crane assignments
    forall(member(scheduled_op(_, _, _, _, Cranes, _), Schedule),
           assertion(is_list(Cranes))).

test(rc_dspt_assigns_staff) :-
    rc_dspt_from_data(Schedule, _, _),
    % Verify all scheduled operations have staff assignments
    forall(member(scheduled_op(_, _, _, _, _, Staff), Schedule),
           assertion(Staff \= [])).

% ==============================================================================
% RC-GENETIC TESTS
% ==============================================================================

test(rc_genetic_schedules_with_resources) :-
    rc_genetic_from_data(Schedule, TotalDelay, ComputationTime),
    assertion(is_list(Schedule)),
    assertion(number(TotalDelay)),
    assertion(number(ComputationTime)),
    format('RC-Genetic Schedule: ~w~n', [Schedule]),
    format('RC-Genetic Total Delay: ~w minutes~n', [TotalDelay]),
    format('RC-Genetic Computation Time: ~w seconds~n', [ComputationTime]).

test(rc_genetic_assigns_cranes) :-
    rc_genetic_from_data(Schedule, _, _),
    % Verify all scheduled operations have crane assignments
    forall(member(scheduled_op(_, _, _, _, Cranes, _), Schedule),
           assertion(is_list(Cranes))).

% ==============================================================================
% COMPARISON TEST
% ==============================================================================

test(compare_algorithms) :-
    rc_dspt_from_data(_, DsptDelay, DsptTime),
    rc_genetic_from_data(_, GeneticDelay, GeneticTime),
    format('~n=== Algorithm Comparison ===~n', []),
    format('RC-DSPT:    Delay=~w min, Time=~3f sec~n', [DsptDelay, DsptTime]),
    format('RC-Genetic: Delay=~w min, Time=~3f sec~n', [GeneticDelay, GeneticTime]),
    (DsptDelay =< GeneticDelay ->
        format('Winner: RC-DSPT (better or equal delay)~n', [])
    ;
        format('Winner: RC-Genetic (better delay)~n', [])
    ).

:- end_tests(resource_constrained).

% Entry point for running tests
run_rc_tests :-
    run_tests(resource_constrained).
