% ==============================================================================
% GENETIC ALGORITHM FOR VESSEL SCHEDULING (US 4.3.2)
% ==============================================================================
% This module implements a genetic algorithm for scheduling vessel operations.
% It is designed to handle large problem instances (>20 vessels) efficiently.

:- module(genetic, [
    run_genetic/2,
    run_genetic_with_data/3
]).

:- use_module(library(lists)).
:- use_module(library(random)).
:- use_module('../data/data_transformation').

% ------------------------------------------------------------------------------
% DYNAMIC PREDICATES (Parameters)
% ------------------------------------------------------------------------------

:- dynamic generations/1.
:- dynamic population_size/1.
:- dynamic prob_crossover/1.
:- dynamic prob_mutation/1.

% Default parameters
generations(100).
population_size(50).
prob_crossover(0.7).
prob_mutation(0.1).

% ------------------------------------------------------------------------------
% MAIN ENTRY POINTS
% ------------------------------------------------------------------------------

% run_genetic(+Vessels, -BestSchedule, -BestDelay)
% Entry point that takes a list of vessel dicts
run_genetic(Vessels, BestSchedule-BestDelay) :-
    length(Vessels, N),
    format(user_error, '[GENETIC] Starting genetic algorithm with ~w vessels~n', [N]),
    
    % Extract vessel IDs for chromosome representation
    findall(V.vesselIMO, member(V, Vessels), VesselIDs),
    
    % Initialize population
    population_size(PopSize),
    initialize_population(VesselIDs, PopSize, Population),
    
    % Evolve
    generations(MaxGen),
    evolve(Population, Vessels, MaxGen, 0, FinalPopulation),
    
    % Get best individual
    evaluate_population(FinalPopulation, Vessels, EvaluatedPop),
    keysort(EvaluatedPop, [BestDelay-BestChromosome|_]),
    
    % Convert to schedule
    chromosome_to_schedule(BestChromosome, Vessels, BestSchedule),
    
    format(user_error, '[GENETIC] Completed. Best delay: ~w minutes~n', [BestDelay]).

% run_genetic_with_data(+Data, -Schedule, -TotalDelay)
% Entry point that takes aggregated data dict (compatible with automatic_scheduler)
run_genetic_with_data(Data, Schedule, TotalDelay) :-
    Vessels = Data.approvedVessels,
    run_genetic(Vessels, Schedule-TotalDelay).

% ------------------------------------------------------------------------------
% POPULATION INITIALIZATION
% ------------------------------------------------------------------------------

% initialize_population(+VesselIDs, +Size, -Population)
initialize_population(VesselIDs, Size, Population) :-
    length(Population, Size),
    maplist(random_chromosome(VesselIDs), Population).

% random_chromosome(+VesselIDs, -Chromosome)
random_chromosome(VesselIDs, Chromosome) :-
    random_permutation(VesselIDs, Chromosome).

% ------------------------------------------------------------------------------
% EVOLUTION LOOP
% ------------------------------------------------------------------------------

% evolve(+Population, +Vessels, +MaxGen, +CurrentGen, -FinalPopulation)
evolve(Population, _, MaxGen, MaxGen, Population) :- !.
evolve(Population, Vessels, MaxGen, CurrentGen, FinalPopulation) :-
    % Evaluate fitness
    evaluate_population(Population, Vessels, EvaluatedPop),
    
    % Selection
    select_parents(EvaluatedPop, Parents),
    
    % Crossover
    crossover_population(Parents, Offspring1),
    
    % Mutation
    mutate_population(Offspring1, Offspring2),
    
    % Create new population (elitism: keep best)
    keysort(EvaluatedPop, [_-Best|_]),
    population_size(Size),
    take_n(Size, [Best|Offspring2], NewPopulation),
    
    NextGen is CurrentGen + 1,
    (   0 =:= NextGen mod 20
    ->  format(user_error, '[GENETIC] Generation ~w/~w~n', [NextGen, MaxGen])
    ;   true
    ),
    evolve(NewPopulation, Vessels, MaxGen, NextGen, FinalPopulation).

% ------------------------------------------------------------------------------
% FITNESS EVALUATION
% ------------------------------------------------------------------------------

% evaluate_population(+Population, +Vessels, -EvaluatedPop)
evaluate_population(Population, Vessels, EvaluatedPop) :-
    maplist(evaluate_individual(Vessels), Population, EvaluatedPop).

% evaluate_individual(+Vessels, +Chromosome, -Fitness-Chromosome)
evaluate_individual(Vessels, Chromosome, Fitness-Chromosome) :-
    chromosome_to_schedule(Chromosome, Vessels, Schedule),
    calculate_total_delay(Schedule, Vessels, Fitness).

% chromosome_to_schedule(+Chromosome, +Vessels, -Schedule)
chromosome_to_schedule(Chromosome, Vessels, Schedule) :-
    group_chromosome_by_dock(Chromosome, Vessels, DockGroups),
    maplist(schedule_dock_group, DockGroups, Schedules),
    append(Schedules, Schedule).

% group_chromosome_by_dock(+Chromosome, +Vessels, -DockGroups)
group_chromosome_by_dock(Chromosome, Vessels, DockGroups) :-
    findall(DockId, (member(V, Vessels), DockId = V.assignedDock), DockIds),
    sort(DockIds, UniqueDocks),
    maplist(create_dock_group(Chromosome, Vessels), UniqueDocks, DockGroups).

create_dock_group(Chromosome, Vessels, DockId, dock_group(DockId, OrderedVessels)) :-
    include(vessel_at_dock(DockId, Vessels), Chromosome, DockChromosome),
    maplist(find_vessel(Vessels), DockChromosome, OrderedVessels).

vessel_at_dock(DockId, Vessels, VesselID) :-
    member(V, Vessels),
    V.vesselIMO == VesselID,
    V.assignedDock == DockId.

find_vessel(Vessels, VesselID, Vessel) :-
    member(V, Vessels),
    V.vesselIMO == VesselID,
    Vessel = V.

% schedule_dock_group(+DockGroup, -Schedule)
schedule_dock_group(dock_group(_, Vessels), Schedule) :-
    simulate_schedule(Vessels, 0, [], RawSchedule),
    format_schedule(RawSchedule, Schedule).

% simulate_schedule(+Vessels, +CurrentTime, +Acc, -Schedule)
simulate_schedule([], _, Schedule, Schedule).
simulate_schedule([Vessel|Rest], CurrentTime, Acc, Schedule) :-
    parse_iso_to_minutes(Vessel.hoursArrival, ArrivalTime),
    
    % Duration calculation
    BaseSpeed = 30,
    TotalContainers is Vessel.containersUnload + Vessel.containersLoad,
    RawHours is TotalContainers / BaseSpeed,
    RoundedHours is round(RawHours),
    Duration is RoundedHours * 60,
    
    StartTime is max(ArrivalTime, CurrentTime),
    EndTime is StartTime + Duration,
    
    Entry = vessel_entry(Vessel, StartTime, EndTime),
    append(Acc, [Entry], NewAcc),
    
    simulate_schedule(Rest, EndTime, NewAcc, Schedule).

% format_schedule(+RawSchedule, -FormattedSchedule)
format_schedule([], []).
format_schedule([vessel_entry(V, Start, End)|Rest], [Entry|RestFormatted]) :-
    Entry = _{
        vesselIMO: V.vesselIMO,
        dock: V.assignedDock,
        startTime: Start,
        endTime: End,
        cranesAllocated: 1
    },
    format_schedule(Rest, RestFormatted).

% calculate_total_delay(+Schedule, +Vessels, -TotalDelay)
calculate_total_delay([], _, 0).
calculate_total_delay([Entry|Rest], Vessels, TotalDelay) :-
    include(match_vessel(Entry.vesselIMO), Vessels, [Vessel|_]),
    parse_iso_to_minutes(Vessel.expectedDeparture, ExpectedDeparture),
    Delay is max(0, Entry.endTime - ExpectedDeparture),
    calculate_total_delay(Rest, Vessels, RestDelay),
    TotalDelay is Delay + RestDelay.

match_vessel(IMO, Vessel) :- Vessel.vesselIMO == IMO.

% ------------------------------------------------------------------------------
% GENETIC OPERATORS
% ------------------------------------------------------------------------------

% select_parents(+EvaluatedPop, -Parents)
% Tournament selection
select_parents(EvaluatedPop, Parents) :-
    length(EvaluatedPop, N),
    TargetSize is N,
    select_n_parents(EvaluatedPop, TargetSize, [], Parents).

select_n_parents(_, 0, Parents, Parents) :- !.
select_n_parents(EvaluatedPop, N, Acc, Parents) :-
    tournament_select(EvaluatedPop, _-Parent),
    N1 is N - 1,
    select_n_parents(EvaluatedPop, N1, [Parent|Acc], Parents).

tournament_select(EvaluatedPop, Winner) :-
    random_member(C1, EvaluatedPop),
    random_member(C2, EvaluatedPop),
    (C1 = F1-_, C2 = F2-_, F1 =< F2 -> Winner = C1 ; Winner = C2).

% crossover_population(+Parents, -Offspring)
crossover_population([], []).
crossover_population([P1], [P1]) :- !.
crossover_population([P1, P2|Rest], [O1, O2|RestOffspring]) :-
    prob_crossover(Prob),
    random(R),
    (   R < Prob
    ->  order_crossover(P1, P2, O1, O2)
    ;   O1 = P1, O2 = P2
    ),
    crossover_population(Rest, RestOffspring).

% order_crossover(+P1, +P2, -O1, -O2)
% Order crossover (OX) for permutation-based chromosomes
order_crossover(P1, P2, O1, O2) :-
    length(P1, N),
    random(0, N, Start),
    random(Start, N, End1),
    End is End1 + 1,
    ox_crossover(P1, P2, Start, End, O1),
    ox_crossover(P2, P1, Start, End, O2).

ox_crossover(P1, P2, Start, End, Offspring) :-
    length(P1, N),
    % Extract segment from P1
    findall(Gene, (nth0(I, P1, Gene), I >= Start, I < End), Segment),
    % Get remaining genes from P2 in order
    subtract(P2, Segment, Remaining),
    % Build offspring
    length(Left, Start),
    LeftLen is Start,
    RightLen is N - End,
    take_n(LeftLen, Remaining, Left),
    drop_n(LeftLen, Remaining, Right0),
    take_n(RightLen, Right0, Right),
    append([Left, Segment, Right], Offspring).

% mutate_population(+Population, -MutatedPopulation)
mutate_population([], []).
mutate_population([Individual|Rest], [Mutated|RestMutated]) :-
    prob_mutation(Prob),
    random(R),
    (   R < Prob
    ->  swap_mutation(Individual, Mutated)
    ;   Mutated = Individual
    ),
    mutate_population(Rest, RestMutated).

% swap_mutation(+Chromosome, -MutatedChromosome)
swap_mutation(Chromosome, Mutated) :-
    length(Chromosome, N),
    random(0, N, I),
    random(0, N, J),
    swap_elements(Chromosome, I, J, Mutated).

swap_elements(List, I, J, Result) :-
    nth0(I, List, ElemI),
    nth0(J, List, ElemJ),
    set_nth0(List, I, ElemJ, Temp),
    set_nth0(Temp, J, ElemI, Result).

set_nth0([_|T], 0, X, [X|T]) :- !.
set_nth0([H|T], N, X, [H|R]) :-
    N > 0,
    N1 is N - 1,
    set_nth0(T, N1, X, R).

% ------------------------------------------------------------------------------
% UTILITY PREDICATES
% ------------------------------------------------------------------------------

take_n(0, _, []) :- !.
take_n(_, [], []) :- !.
take_n(N, [H|T], [H|R]) :-
    N > 0,
    N1 is N - 1,
    take_n(N1, T, R).

drop_n(0, L, L) :- !.
drop_n(_, [], []) :- !.
drop_n(N, [_|T], R) :-
    N > 0,
    N1 is N - 1,
    drop_n(N1, T, R).

% parse_time moved to data_transformation as parse_iso_to_minutes
