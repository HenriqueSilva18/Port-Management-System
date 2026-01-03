:- module(multi_crane_lapr, [
    solve_multi_crane_lapr/5,
    solve_multi_crane_internal/3
]).

:- use_module('data/planning_data').
:- use_module('../data/data_transformation').

% ==============================================================================
% PONTO DE ENTRADA
% ==============================================================================

% solve_multi_crane_lapr(+Date, +Token, -Schedule, -TotalDelay, -ComputationTime)
solve_multi_crane_lapr(Date, Token, Schedule, TotalDelay, ComputationTime) :-
    fetch_daily_availability(Date, Token, Data),
    get_time(Start),
    solve_multi_crane_internal(Data, Schedule, TotalDelay),
    get_time(End),
    ComputationTime is End - Start.

% solve_multi_crane_internal(+Data, -Schedule, -TotalDelay)
solve_multi_crane_internal(Data, Schedule, TotalDelay) :-
    % Extract lists from Data
    Vessels = Data.approvedVessels,
    Cranes = Data.availableCranes,
    
    % Group by Dock
    group_by_dock(Vessels, Cranes, DockGroups),
    
    % Schedule for each dock
    maplist(schedule_dock, DockGroups, Schedules),
    
    % Combine schedules
    append(Schedules, Schedule),
    
    % Calculate Total Delay
    calculate_total_delay(Schedule, Data.approvedVessels, TotalDelay).

% ==============================================================================
% GROUPING LOGIC
% ==============================================================================

group_by_dock(Vessels, Cranes, Groups) :-
    findall(Dock, (member(V, Vessels), Dock = V.assignedDock), Docks1),
    findall(Dock, (member(C, Cranes), Dock = C.assignedDock), Docks2),
    append(Docks1, Docks2, AllDocks),
    sort(AllDocks, UniqueDocks),
    
    findall(dock_group(Dock, DockVessels, DockCranes), (
        member(Dock, UniqueDocks),
        include(vessel_in_dock(Dock), Vessels, DockVessels),
        include(crane_in_dock(Dock), Cranes, DockCranes)
    ), Groups).

vessel_in_dock(Dock, Vessel) :- Vessel.assignedDock == Dock.
crane_in_dock(Dock, Crane) :- Crane.assignedDock == Dock.

% ==============================================================================
% SCHEDULING PER DOCK
% ==============================================================================

schedule_dock(dock_group(_Dock, Vessels, Cranes), DockSchedule) :-
    length(Cranes, MaxCranes),
    (MaxCranes > 0 ->
        mc_dspt_schedule(Vessels, 0, [], MultiCraneSequence, MaxCranes),
        mc_sequence_temporization(MultiCraneSequence, 0, [], DockSchedule)
    ;
        DockSchedule = [] % No cranes, no schedule
    ).

% ==============================================================================
% HEURISTIC LOGIC (Adapted from multi_crane.pl)
% ==============================================================================

mc_dspt_schedule([], _, FinalSchedule, FinalSchedule, _).
mc_dspt_schedule(Unscheduled, CurrentTime, AccSchedule, FinalSchedule, MaxCranes) :-
    find_available_vessels(Unscheduled, CurrentTime, AvailableVessels),
    choose_next_vessel(AvailableVessels, Unscheduled, CurrentTime, BestVessel, NewTime),
    
    % Extract times from Vessel Dict
    parse_iso_to_minutes(BestVessel.hoursArrival, TIn),
    parse_iso_to_minutes(BestVessel.expectedDeparture, TOut),
    
    % Calculate Total Time in minutes, rounded to nearest hour
    BaseSpeed = 30, % containers per hour
    TotalContainers is BestVessel.containersUnload + BestVessel.containersLoad,
    RawHours is TotalContainers / BaseSpeed,
    RoundedHours is round(RawHours),
    % Ensure at least 1 hour if there are containers, or allow 0? 
    % User said "if 3.4 to 3h", so 0.4 -> 0h is consistent with rounding.
    % However, 0 duration is problematic. Let's enforce min 60 mins if > 0 containers?
    % For now, strict rounding as requested.
    TotalTime is RoundedHours * 60,

    StartTime is max(TIn, NewTime),

    % Find optimal cranes
    find_optimal_cranes_for_vessel(StartTime, TOut, TotalTime, 1, MaxCranes, EndTime, CranesUsed),

    append(AccSchedule, [vessel_crane(BestVessel, CranesUsed)], NewAccSchedule),
    select(BestVessel, Unscheduled, RemainingUnscheduled),

    mc_dspt_schedule(RemainingUnscheduled, EndTime, NewAccSchedule, FinalSchedule, MaxCranes).


% find_optimal_cranes_for_vessel logic
find_optimal_cranes_for_vessel(StartTime, TOut, TotalTime, CurrentCranes, _, EndTime, CurrentCranes) :-
    TimePerCrane is round(TotalTime / CurrentCranes),
    TempEndTime is StartTime + TimePerCrane,
    Delay is TempEndTime - TOut,
    Delay =< 0,
    !,
    EndTime is TempEndTime.

find_optimal_cranes_for_vessel(StartTime, _, TotalTime, 1, _MaxCranes, EndTime, 2) :-
    !,
    TimePerCrane is round(TotalTime / 2),
    EndTime is StartTime + TimePerCrane.

find_optimal_cranes_for_vessel(StartTime, TOut, TotalTime, CurrentCranes, MaxCranes, EndTime, CranesUsed) :-
    CurrentCranes < MaxCranes,
    !,
    NextCranes is CurrentCranes + 1,
    find_optimal_cranes_for_vessel(StartTime, TOut, TotalTime, NextCranes, MaxCranes, EndTime, CranesUsed).

find_optimal_cranes_for_vessel(StartTime, _, TotalTime, MaxCranes, MaxCranes, EndTime, MaxCranes) :-
    TimePerCrane is round(TotalTime / MaxCranes),
    EndTime is StartTime + TimePerCrane.


% ==============================================================================
% AUXILIARY PREDICATES
% ==============================================================================

mc_sequence_temporization([], _, Acc, Acc).
mc_sequence_temporization([vessel_crane(V, Cranes)|Vs], CurrentTime, Acc, SeqTriplets) :-
    parse_iso_to_minutes(V.hoursArrival, TIn),
    
    BaseSpeed = 30,
    TotalContainers is V.containersUnload + V.containersLoad,
    RawHours is TotalContainers / BaseSpeed,
    RoundedHours is round(RawHours),
    TotalTime is RoundedHours * 60,
    
    TimePerCrane is round(TotalTime / Cranes),
    
    StartTime is max(CurrentTime, TIn),
    EndTime is StartTime + TimePerCrane,
    
    % Result format: vessel_id, dock, start, end, cranes
    Result = _{
        vesselIMO: V.vesselIMO,
        dock: V.assignedDock,
        startTime: StartTime,
        endTime: EndTime,
        cranesAllocated: Cranes
    },
    
    append(Acc, [Result], NewAcc),
    mc_sequence_temporization(Vs, EndTime, NewAcc, SeqTriplets).


choose_next_vessel([H|T], _, CurrentTime, BestVessel, CurrentTime) :-
    !,
    find_best_spt_vessel([H|T], BestVessel).
choose_next_vessel([], Unscheduled, _, BestVessel, NewTime) :-
    find_earliest_arrival(Unscheduled, BestVessel, NewTime).

find_available_vessels(Unscheduled, CurrentTime, Available) :-
    findall(V, (
        member(V, Unscheduled),
        parse_iso_to_minutes(V.hoursArrival, TIn),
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
        parse_iso_to_minutes(V.hoursArrival, TIn)
    ), Pairs),
    keysort(Pairs, [EarliestTime-BestVessel|_]).

% Helper to parse ISO time to minutes from start of day (or just use raw if comparable)
% The backend returns DateTime. We need to convert to minutes for the algorithm.
% Simplification: Extract HH:MM and convert to minutes.
% Helper to parse ISO time to minutes from start of day (or just use raw if comparable) - Using data_transformation

calculate_total_delay([], _, 0).
calculate_total_delay([Entry|Rest], AllVessels, TotalDelay) :-
    % Find original vessel info to get expected departure
    include(match_vessel(Entry.vesselIMO), AllVessels, [Vessel|_]),
    parse_iso_to_minutes(Vessel.expectedDeparture, ExpectedDeparture),
    
    Delay is max(0, Entry.endTime - ExpectedDeparture),
    
    calculate_total_delay(Rest, AllVessels, RemainingDelay),
    TotalDelay is Delay + RemainingDelay.

match_vessel(Imo, Vessel) :- Vessel.vesselIMO == Imo.
