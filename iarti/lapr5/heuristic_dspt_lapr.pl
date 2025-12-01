:- module(heuristic_dspt_lapr, [
    solve_heuristic_dspt/4,
    solve_heuristic_dspt_internal/3
]).

:- use_module(library(lists)).
:- use_module(library(pairs)).
:- use_module('data/planning_data').

% ==============================================================================
% MAIN PREDICATE
% ==============================================================================

% solve_heuristic_dspt(+Date, -Schedule, -TotalDelay, -ComputationTime)
solve_heuristic_dspt(Date, Schedule, TotalDelay, ComputationTime) :-
    fetch_daily_availability(Date, Data),
    get_time(Start),
    solve_heuristic_dspt_internal(Data, Schedule, TotalDelay),
    get_time(End),
    ComputationTime is End - Start.

% solve_heuristic_dspt_internal(+Data, -Schedule, -TotalDelay)
solve_heuristic_dspt_internal(Data, Schedule, TotalDelay) :-
    % Extract lists from Data
    Vessels = Data.approvedVessels,
    format(user_error, 'DEBUG: Vessels: ~w~n', [Vessels]),
    
    % Group by Dock
    group_by_dock(Vessels, DockGroups),
    format(user_error, 'DEBUG: DockGroups: ~w~n', [DockGroups]),
    
    % Schedule for each dock
    maplist(schedule_dock, DockGroups, Schedules),
    
    % Combine schedules
    append(Schedules, Schedule),
    
    % Calculate Total Delay
    calculate_total_delay(Schedule, Data.approvedVessels, TotalDelay).

% ==============================================================================
% GROUPING LOGIC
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
% SCHEDULING LOGIC (Per Dock)
% ==============================================================================

schedule_dock(dock_group(_, Vessels), Schedule) :-
    % Initial time is 0 or earliest arrival? 
    % The original dspt.pl uses 0 as initial time, but effectively jumps to earliest arrival.
    dspt_schedule(Vessels, 0, [], FinalSchedule),
    
    % Convert to final format
    format_schedule(FinalSchedule, Schedule).

% dspt_schedule(+Unscheduled, +CurrentTime, +AccSchedule, -FinalSchedule)
dspt_schedule([], _, FinalSchedule, FinalSchedule).
dspt_schedule(Unscheduled, CurrentTime, AccSchedule, FinalSchedule) :-
    find_available_vessels(Unscheduled, CurrentTime, AvailableVessels),
    choose_next_vessel(AvailableVessels, Unscheduled, CurrentTime, BestVessel, NewTime),
    
    % Extract times
    parse_time(BestVessel.hoursArrival, TIn),
    
    % Calculate Duration (Rounded to nearest hour)
    BaseSpeed = 30,
    TotalContainers is BestVessel.containersUnload + BestVessel.containersLoad,
    RawHours is TotalContainers / BaseSpeed,
    RoundedHours is round(RawHours),
    DurationMinutes is RoundedHours * 60,
    
    StartTime is max(TIn, NewTime),
    EndTime is StartTime + DurationMinutes,
    
    % Create schedule entry
    Entry = vessel_entry(BestVessel, StartTime, EndTime),
    
    append(AccSchedule, [Entry], NewAccSchedule),
    select(BestVessel, Unscheduled, RemainingUnscheduled),
    
    dspt_schedule(RemainingUnscheduled, EndTime, NewAccSchedule, FinalSchedule).

% ==============================================================================
% AUXILIARY PREDICATES
% ==============================================================================

choose_next_vessel([H|T], _, CurrentTime, BestVessel, CurrentTime) :-
    !,
    find_best_spt_vessel([H|T], BestVessel).
choose_next_vessel([], Unscheduled, _, BestVessel, NewTime) :-
    find_earliest_arrival(Unscheduled, BestVessel, NewTime).

find_available_vessels(Unscheduled, CurrentTime, Available) :-
    findall(V, (
        member(V, Unscheduled),
        parse_time(V.hoursArrival, TIn),
        TIn =< CurrentTime
    ), Available).

find_best_spt_vessel(VesselList, BestVessel) :-
    findall(ProcessingTime-V, (
        member(V, VesselList),
        BaseSpeed = 30,
        TotalContainers is V.containersUnload + V.containersLoad,
        RawHours is TotalContainers / BaseSpeed,
        RoundedHours is round(RawHours),
        ProcessingTime is RoundedHours * 60
    ), Pairs),
    keysort(Pairs, [_-BestVessel|_]).

find_earliest_arrival(Unscheduled, BestVessel, EarliestTime) :-
    findall(TIn-V, (
        member(V, Unscheduled),
        parse_time(V.hoursArrival, TIn)
    ), Pairs),
    keysort(Pairs, [EarliestTime-BestVessel|_]).

% ==============================================================================
% FORMATTING & CALCULATIONS
% ==============================================================================

format_schedule(Entries, Schedule) :-
    maplist(format_entry, Entries, Schedule).

format_entry(vessel_entry(V, Start, End), Result) :-
    Result = _{
        vesselIMO: V.vesselIMO,
        dock: V.assignedDock,
        startTime: Start,
        endTime: End,
        cranesAllocated: 1 % Always 1 crane for DSPT
    }.

calculate_total_delay([Entry|Rest], AllVessels, TotalDelay) :-
    include(match_vessel(Entry.vesselIMO), AllVessels, [Vessel|_]),
    parse_time(Vessel.expectedDeparture, ExpectedDeparture),
    
    Delay is max(0, Entry.endTime - ExpectedDeparture),
    
    calculate_total_delay(Rest, AllVessels, RemainingDelay),
    TotalDelay is Delay + RemainingDelay.
calculate_total_delay([], _, 0).

match_vessel(IMO, Vessel) :- Vessel.vesselIMO == IMO.

% Helper to parse "YYYY-MM-DDTHH:mm:ss" to minutes from start of day (simplified)
parse_time(IsoString, Minutes) :-
    split_string(IsoString, "T", "", [_, TimePart]),
    split_string(TimePart, ":", "", [HStr, MStr|_]),
    number_string(H, HStr),
    number_string(M, MStr),
    Minutes is H * 60 + M.
