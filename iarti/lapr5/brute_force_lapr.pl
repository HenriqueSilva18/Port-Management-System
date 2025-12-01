:- module(brute_force_lapr, [
    solve_brute_force/4,
    solve_brute_force_internal/3
]).

:- use_module(library(lists)).
:- use_module(library(pairs)).
:- use_module('data/planning_data').

% ==============================================================================
% MAIN PREDICATE
% ==============================================================================

% solve_brute_force(+Date, -Schedule, -TotalDelay, -ComputationTime)
solve_brute_force(Date, Schedule, TotalDelay, ComputationTime) :-
    fetch_daily_availability(Date, Data),
    get_time(Start),
    solve_brute_force_internal(Data, Schedule, TotalDelay),
    get_time(End),
    ComputationTime is End - Start.

% solve_brute_force_internal(+Data, -Schedule, -TotalDelay)
solve_brute_force_internal(Data, Schedule, TotalDelay) :-
    % Extract lists from Data
    Vessels = Data.approvedVessels,
    format(user_error, 'DEBUG: Brute Force Vessels: ~w~n', [Vessels]),
    
    % Group by Dock
    group_by_dock(Vessels, DockGroups),
    
    % Schedule for each dock using Brute Force
    maplist(schedule_dock_brute_force, DockGroups, Schedules),
    
    % Combine schedules
    append(Schedules, Schedule),
    
    % Calculate Total Delay
    calculate_total_delay(Schedule, Data.approvedVessels, TotalDelay).

% ==============================================================================
% GROUPING LOGIC (Same as Heuristic)
% ==============================================================================

group_by_dock(Vessels, Groups) :-
    findall(DockId, (member(V, Vessels), DockId = V.assignedDock), DockIds),
    sort(DockIds, UniqueDocks),
    maplist(create_group(Vessels), UniqueDocks, Groups).

create_group(Vessels, DockId, Group) :-
    include(match_dock(DockId), Vessels, DockVessels),
    Group = dock_group(DockId, DockVessels).

match_dock(DockId, Vessel) :- Vessel.assignedDock == DockId.

% ==============================================================================
% BRUTE FORCE SCHEDULING LOGIC (Per Dock)
% ==============================================================================

schedule_dock_brute_force(dock_group(_, Vessels), BestSchedule) :-
    % Generate all permutations
    findall(Permutation, permutation(Vessels, Permutation), AllPermutations),
    
    % Evaluate all permutations
    maplist(evaluate_permutation, AllPermutations, EvaluatedPermutations),
    
    % Find the one with minimum delay
    keysort(EvaluatedPermutations, [_MinDelay-BestRawSchedule|_]),
    
    % Format the best schedule
    format_schedule(BestRawSchedule, BestSchedule).

evaluate_permutation(VesselList, TotalDelay-Schedule) :-
    simulate_schedule(VesselList, 0, [], Schedule),
    calculate_schedule_delay(Schedule, TotalDelay).

% simulate_schedule(+Vessels, +CurrentTime, +AccSchedule, -FinalSchedule)
simulate_schedule([], _, FinalSchedule, FinalSchedule).
simulate_schedule([Vessel|Rest], CurrentTime, AccSchedule, FinalSchedule) :-
    % Extract times
    parse_time(Vessel.hoursArrival, TIn),
    
    % Calculate Duration (Rounded to nearest hour)
    BaseSpeed = 30,
    TotalContainers is Vessel.containersUnload + Vessel.containersLoad,
    RawHours is TotalContainers / BaseSpeed,
    RoundedHours is round(RawHours),
    DurationMinutes is RoundedHours * 60,
    
    % Start time is max of arrival and current time
    StartTime is max(TIn, CurrentTime),
    EndTime is StartTime + DurationMinutes,
    
    % Create schedule entry
    Entry = vessel_entry(Vessel, StartTime, EndTime),
    
    append(AccSchedule, [Entry], NewAccSchedule),
    
    simulate_schedule(Rest, EndTime, NewAccSchedule, FinalSchedule).

% ==============================================================================
% DELAY CALCULATION
% ==============================================================================

calculate_schedule_delay([], 0).
calculate_schedule_delay([Entry|Rest], TotalDelay) :-
    Entry = vessel_entry(Vessel, _, EndTime),
    parse_time(Vessel.expectedDeparture, ExpectedDeparture),
    Delay is max(0, EndTime - ExpectedDeparture),
    calculate_schedule_delay(Rest, RemainingDelay),
    TotalDelay is Delay + RemainingDelay.

% Global total delay calculation (reused for consistency with main interface)
calculate_total_delay([Entry|Rest], AllVessels, TotalDelay) :-
    include(match_vessel(Entry.vesselIMO), AllVessels, [Vessel|_]),
    parse_time(Vessel.expectedDeparture, ExpectedDeparture),
    
    Delay is max(0, Entry.endTime - ExpectedDeparture),
    
    calculate_total_delay(Rest, AllVessels, RemainingDelay),
    TotalDelay is Delay + RemainingDelay.
calculate_total_delay([], _, 0).

match_vessel(IMO, Vessel) :- Vessel.vesselIMO == IMO.

% ==============================================================================
% FORMATTING
% ==============================================================================

format_schedule(Entries, Schedule) :-
    maplist(format_entry, Entries, Schedule).

format_entry(vessel_entry(V, Start, End), Result) :-
    Result = _{
        vesselIMO: V.vesselIMO,
        dock: V.assignedDock,
        startTime: Start,
        endTime: End,
        cranesAllocated: 1 % Always 1 crane
    }.

% ==============================================================================
% HELPER PREDICATES
% ==============================================================================

% Helper to parse "YYYY-MM-DDTHH:mm:ss" to minutes from start of day (simplified)
parse_time(IsoString, Minutes) :-
    split_string(IsoString, "T", "", [_, TimePart]),
    split_string(TimePart, ":", "", [HStr, MStr|_]),
    number_string(H, HStr),
    number_string(M, MStr),
    Minutes is H * 60 + M.
