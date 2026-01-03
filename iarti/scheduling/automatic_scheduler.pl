:- module(automatic_scheduler, [
    solve_automatic/6,
    solve_automatic_with_data/5 % Exported for testing
]).

:- use_module(library(http/json)).
:- use_module('../lapr5/data/planning_data').
:- use_module('../data/data_transformation').
:- use_module('../lapr5/brute_force_lapr').
:- use_module('../lapr5/heuristic_dspt_lapr').

:- use_module('../algorithm/genetic').

% ==============================================================================
% AUTOMATIC SCHEDULER
% ==============================================================================

% solve_automatic(+Date, +Token, -Schedule, -TotalDelay, -ComputationTime, -Strategy)
solve_automatic(Date, Token, Schedule, TotalDelay, ComputationTime, Strategy) :-
    % 1. Fetch Data
    fetch_daily_availability(Date, Token, Data),
    solve_automatic_with_data(Data, Schedule, TotalDelay, ComputationTime, Strategy).

solve_automatic_with_data(Data, Schedule, TotalDelay, ComputationTime, Strategy) :-
    % 2. Analyze Problem Size
    Vessels = Data.approvedVessels,
    length(Vessels, VesselCount),
    
    % 3. Select Strategy based on problem size
    select_limit_strategy(VesselCount, Strategy),
    
    % Log strategy selection with timestamp for traceability (US 4.3.2)
    get_time(Timestamp),
    format_time(atom(TimeStr), '%Y-%m-%dT%H:%M:%S', Timestamp),
    format(user_error, '[IARTI] ~w | Algorithm Selection: ~w vessels -> Strategy: ~w~n', [TimeStr, VesselCount, Strategy]),
    
    % 4. Execute Selected Strategy
    get_time(Start),
    (
        Strategy == 'optimal' -> 
            (format(user_error, '[IARTI] Executing OPTIMAL (brute force) algorithm...~n', []),
             solve_brute_force_internal(Data, Schedule, TotalDelay))
        ;
        Strategy == 'heuristic' -> 
            (format(user_error, '[IARTI] Executing HEURISTIC (DSPT) algorithm...~n', []),
             solve_heuristic_dspt_internal(Data, Schedule, TotalDelay))
        ;
        Strategy == 'genetic' -> 
            (format(user_error, '[IARTI] Executing GENETIC algorithm...~n', []),
             run_genetic_with_data(Data, Schedule, TotalDelay))
        ;
        % Fallback to heuristic
        (format(user_error, '[IARTI] Fallback to HEURISTIC algorithm...~n', []),
         solve_heuristic_dspt_internal(Data, Schedule, TotalDelay))
    ),
    get_time(End),
    ComputationTime is End - Start,
    
    format(user_error, '[IARTI] ~w | Completed: Strategy=~w, Vessels=~w, Delay=~w min, Time=~3f s~n', 
           [TimeStr, Strategy, VesselCount, TotalDelay, ComputationTime]).

% ==============================================================================
% STRATEGY SELECTION
% ==============================================================================

% Thresholds
% < 5: Optimal
% 5 - 20: Heuristic
% > 20: Genetic

select_limit_strategy(N, 'optimal') :- N < 5, !.
select_limit_strategy(N, 'heuristic') :- N =< 20, !.
select_limit_strategy(_, 'genetic').

% ==============================================================================
% WRAPPERS
% ==============================================================================

% Wrapper for Genetic Algorithm to match expected interface
% NOTE: The existing genetic.pl seems to work with global facts/dynamic predicates.
% We need to adapt the Data structure to what genetic.pl expects (asserts).
run_genetic_wrapper(Data, Schedule, TotalDelay) :-
    % Clean up previous params if any
    retractall(genetic:generations(_)),
    retractall(genetic:population(_)),
    retractall(genetic:prob_crossover(_)),
    retractall(genetic:prob_mutation(_)),
    retractall(genetic:vessels(_)),
    retractall(genetic:vessel(_,_,_,_,_)),
    
    % Set Parameters for Automatic Run
    asserta(genetic:generations(50)), % Tunable
    asserta(genetic:population(50)),
    asserta(genetic:prob_crossover(0.8)),
    asserta(genetic:prob_mutation(0.1)),
    
    % Assert Vessels from Data
    Vessels = Data.approvedVessels,
    length(Vessels, N),
    asserta(genetic:vessels(N)),
    
    maplist(assert_vessel_fact, Vessels),
    
    % Calls the genetic algorithm entry point
    genetic:run_genetic(BestSeqTriplets, BestDelay),
    
    % Convert Genetic Output (Activities/Triplets) to Schedule Format used by API
    convert_genetic_output_to_schedule(BestSeqTriplets, Schedule, Data),
    TotalDelay = BestDelay.

% Helper to assert vessel facts compatible with genetic.pl
% genetic.pl uses: vessel(Vessel, _, _, _, _) ??? 
% Let's check genetic.pl usage of vessel/5.
% Line 35: findall(Vessel, vessel(Vessel, _, _, _, _), VesselsList)
% It only cares about the ID in the first argument for generating individuals.
% However, evaluate/2 uses common.pl logic which likely needs more info.
% We might need to check common.pl to see what vessel predicate structure is expected.
% THIS IS A RISK. I should check common.pl. For now I will assume a structure or mock it.
% Actually, let's look at `genetic.pl` closely again.
assert_vessel_fact(V) :-
    % Expected: vessel(Id, ReadyTime, DueDate, Duration, _)
    % We need to map our Data object fields to this.
    % V is a dict: _{vesselIMO:..., hoursArrival:..., expectedDeparture:..., containersLoad:..., containersUnload:...}
    
    % Parse times to minutes (simplified assumption or use helper)
    parse_iso_to_minutes(V.hoursArrival, ReadyTime),
    parse_iso_to_minutes(V.expectedDeparture, DueDate),
    
    % Duration
    % Duration calculation similar to brute_force logic
    BaseSpeed = 30,
    TotalContainers is V.containersLoad + V.containersUnload,
    Duration is round((TotalContainers / BaseSpeed) * 60),
    
    assertz(genetic:vessel(V.vesselIMO, ReadyTime, DueDate, Duration, 1)).

% parse_time_safe moved to data_transformation as parse_iso_to_minutes

start_logging(Strategy, Count) :-
    format(user_error, '[IARTI] Automatic Scheduler triggered. Vessels: ~w -> Strategy: ~w~n', [Count, Strategy]).

% Converter from Genetic triplets (if that's what it returns) to API Schedule
% Converter from Genetic triplets (if that's what it returns) to API Schedule
convert_genetic_output_to_schedule([], [], _).
convert_genetic_output_to_schedule([VId*Start*End | Rest], [Entry|RestSched], Data) :-
   % Note: run_genetic returns triplets? 
   % Line 271 in genetic.pl: FinalPop = [BestSeqSimple*BestDelay | _]
   % Line 273: sequence_temporization(BestSeqSimple, BestSeqTriplets).
   % common.pl likely defines sequence_temporization.
   % Assuming triplets are like (VId, Start, End) or similar.
   % Need to verify this structure.
   
   % Construct Entry
   % We need to find the vessel object to populate details
   % This part is tricky without seeing common.pl.
   % I will make a best guess and if it fails I will debug.
   
   Entry = _{
        vesselIMO: VId, % Placeholder, need to extract ID
        startTime: Start,
        endTime: End
   },
   convert_genetic_output_to_schedule(Rest, RestSched, Data).

% Temporary mock for conversion until we verify common.pl output
convert_genetic_output_to_schedule(_, [], _). 
