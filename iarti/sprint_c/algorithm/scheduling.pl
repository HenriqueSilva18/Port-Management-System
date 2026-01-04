:- consult('common.pl').
:- use_module('../data/scheduling_data', [vessel/5 as base_vessel]).
:- consult('brute_force.pl').
:- consult('dspt.pl').
:- consult('genetic.pl').

:- dynamic vessel/5.

% ==============================================================================
% Main Predicate: schedule(+Mode, -Algorithm, -Sequence, -Delay)
% ==============================================================================

schedule(Mode, Algorithm, Sequence, Delay) :-
    findall(V, vessel(V,_,_,_,_), VesselList),             % Gather all vessel IDs
    length(VesselList, NumVessels),                        % Count vessels
    select_algorithm(NumVessels, Mode, Strategy),          % Select strategy
    run_strategy(Strategy, Algorithm, Sequence, Delay).    % Execute strategy

% ==============================================================================
% Algorithm Selection Logic
% ==============================================================================

% Case A: Few vessels (< 10) - use Brute Force (optimal)
select_algorithm(N, _, brute_force) :-
    N < 10, !.

% Case B: Many vessels (>= 10) AND Fast Mode - use DSPT (heuristic)
select_algorithm(N, fast, dspt) :-
    N >= 10, !.

% Case C: Many vessels (>= 10) AND Not Fast - run both DSPT & Genetic, return best
select_algorithm(N, _, hybrid) :-
    N >= 10.

% ==============================================================================
% Strategy Execution
% ==============================================================================

run_strategy(brute_force, brute_force, Seq, Delay) :-
    brute_force(Seq, Delay).

run_strategy(dspt, dspt, Seq, Delay) :-
    heuristic_dspt(Seq, Delay).

run_strategy(genetic, genetic, Seq, Delay) :-
    run_genetic(Seq, Delay).

% Hybrid: runs both DSPT and Genetic, returns the best result with winner name
run_strategy(hybrid, Winner, BestSeq, BestDelay) :-
    heuristic_dspt(DsptSeq, DsptDelay),                    % Run DSPT
    run_genetic(GeneticSeq, GeneticDelay),                 % Run Genetic
    select_best(DsptSeq, DsptDelay, GeneticSeq, GeneticDelay, Winner, BestSeq, BestDelay).

% Helper to select the best result and return winner name
select_best(Seq1, Delay1, _, Delay2, dspt, Seq1, Delay1) :-
    Delay1 =< Delay2, !.
select_best(_, _, Seq2, Delay2, genetic, Seq2, Delay2).

