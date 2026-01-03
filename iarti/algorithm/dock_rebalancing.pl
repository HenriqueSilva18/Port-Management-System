% ==============================================================================
% DOCK REBALANCING ALGORITHM (US 4.3.3)
% ==============================================================================
% This module optimizes the distribution of approved Vessel Visit Notifications
% across available docks to minimize expected vessel departure delays.

:- module(dock_rebalancing, [
    rebalance_docks/3,
    rebalance_docks_with_data/3,
    evaluate_allocation/3
]).

:- use_module(library(lists)).
:- use_module(library(pairs)).
:- use_module('../lapr5/data/planning_data').
:- use_module('../data/data_transformation').

% ------------------------------------------------------------------------------
% MAIN ENTRY POINTS
% ------------------------------------------------------------------------------

% rebalance_docks(+Date, +Token, -Result)
% Fetches data and performs rebalancing
rebalance_docks(Date, Token, Result) :-
    fetch_daily_availability(Date, Token, Data),
    rebalance_docks_with_data(Data, Date, Result).

% rebalance_docks_with_data(+Data, +Date, -Result)
% Main rebalancing logic
rebalance_docks_with_data(Data, Date, Result) :-
    Vessels = Data.approvedVessels,
    Cranes = Data.availableCranes,
    
    % Validate we have data to work with
    length(Vessels, VCount),
    (   VCount =:= 0
    ->  throw(error(no_vessels, 'No approved vessels found for this date'))
    ;   true
    ),
    
    % Extract unique dock IDs from cranes and vessels
    findall(DockId, (member(C, Cranes), DockId = C.assignedDock), CraneDockIds),
    findall(DockId, (member(V, Vessels), DockId = V.assignedDock), VesselDockIds),
    append(CraneDockIds, VesselDockIds, AllDockIds),
    sort(AllDockIds, UniqueDockIds),
    
    % Create minimal dock objects for compatibility
    create_dock_objects(UniqueDockIds, Docks),
    
    length(Docks, DCount),
    (   DCount =:= 0
    ->  throw(error(no_docks, 'No docks found for rebalancing'))
    ;   true
    ),
    
    format(user_error, '[REBALANCE] Processing ~w vessels across ~w docks~n', [VCount, DCount]),
    
    % Extract original allocation
    extract_allocation(Vessels, OriginalAllocation),
    
    % Evaluate original allocation
    evaluate_allocation(Vessels, Docks, OriginalDelay),
    
    % Generate optimized allocation
    optimize_allocation(Vessels, Docks, OptimizedVessels),
    
    % Extract optimized allocation
    extract_allocation(OptimizedVessels, ProposedAllocation),
    
    % Evaluate optimized allocation
    evaluate_optimized_delay(OptimizedVessels, Docks, ProposedDelay),
    
    % Calculate improvement
    (   OriginalDelay > 0
    ->  ImprovementPercent is ((OriginalDelay - ProposedDelay) / OriginalDelay) * 100
    ;   ImprovementPercent = 0
    ),
    
    % Build result
    Result = _{
        date: Date,
        originalAllocation: OriginalAllocation,
        proposedAllocation: ProposedAllocation,
        originalDelayMinutes: OriginalDelay,
        proposedDelayMinutes: ProposedDelay,
        improvementPercent: ImprovementPercent,
        vesselCount: VCount,
        changes: []
    },
    
    % Log result
    format(user_error, '[REBALANCE] Original delay: ~w min, Proposed delay: ~w min, Improvement: ~2f%~n', 
           [OriginalDelay, ProposedDelay, ImprovementPercent]).

% Helper to create dock objects from IDs
create_dock_objects([], []).
create_dock_objects([Id|Ids], [_{id: Id}|Docks]) :-
    create_dock_objects(Ids, Docks).

% ------------------------------------------------------------------------------
% ALLOCATION EXTRACTION
% ------------------------------------------------------------------------------

% extract_allocation(+Vessels, -Allocation)
extract_allocation(Vessels, Allocation) :-
    maplist(vessel_allocation, Vessels, Allocation).

vessel_allocation(Vessel, Entry) :-
    Entry = _{
        vesselIMO: Vessel.vesselIMO,
        assignedDock: Vessel.assignedDock,
        hoursArrival: Vessel.hoursArrival,
        expectedDeparture: Vessel.expectedDeparture,
        containersLoad: Vessel.containersLoad,
        containersUnload: Vessel.containersUnload
    }.

% ------------------------------------------------------------------------------
% ALLOCATION EVALUATION
% ------------------------------------------------------------------------------

% evaluate_allocation(+Vessels, +Docks, -TotalDelay)
evaluate_allocation(Vessels, _Docks, TotalDelay) :-
    group_by_dock(Vessels, DockGroups),
    maplist(evaluate_dock_group, DockGroups, Delays),
    sum_list(Delays, TotalDelay).

evaluate_optimized_delay(Vessels, Docks, TotalDelay) :-
    evaluate_allocation(Vessels, Docks, TotalDelay).

% group_by_dock(+Vessels, -Groups)
group_by_dock(Vessels, Groups) :-
    findall(DockId, (member(V, Vessels), DockId = V.assignedDock), DockIds),
    sort(DockIds, UniqueDocks),
    maplist(create_dock_group(Vessels), UniqueDocks, Groups).

create_dock_group(Vessels, DockId, dock_group(DockId, DockVessels)) :-
    include(match_dock(DockId), Vessels, DockVessels).

match_dock(DockId, Vessel) :- Vessel.assignedDock == DockId.

% evaluate_dock_group(+DockGroup, -Delay)
evaluate_dock_group(dock_group(_, Vessels), Delay) :-
    % Sort by arrival time
    map_with_arrival(Vessels, Pairs),
    keysort(Pairs, SortedPairs),
    pairs_values(SortedPairs, SortedVessels),
    
    % Simulate scheduling and calculate delay
    simulate_and_evaluate(SortedVessels, 0, 0, Delay).

map_with_arrival([], []).
map_with_arrival([V|Vs], [Arrival-V|Pairs]) :-
    parse_iso_to_minutes(V.hoursArrival, Arrival),
    map_with_arrival(Vs, Pairs).

% simulate_and_evaluate(+Vessels, +CurrentTime, +AccDelay, -TotalDelay)
simulate_and_evaluate([], _, Delay, Delay).
simulate_and_evaluate([Vessel|Rest], CurrentTime, AccDelay, TotalDelay) :-
    parse_iso_to_minutes(Vessel.hoursArrival, ArrivalTime),
    parse_iso_to_minutes(Vessel.expectedDeparture, DueTime),
    
    % Calculate processing time
    BaseSpeed = 30,
    TotalContainers is Vessel.containersUnload + Vessel.containersLoad,
    RawHours is TotalContainers / BaseSpeed,
    RoundedHours is round(RawHours),
    Duration is RoundedHours * 60,
    
    StartTime is max(ArrivalTime, CurrentTime),
    EndTime is StartTime + Duration,
    
    % Calculate delay for this vessel
    VesselDelay is max(0, EndTime - DueTime),
    NewAccDelay is AccDelay + VesselDelay,
    
    simulate_and_evaluate(Rest, EndTime, NewAccDelay, TotalDelay).

% ------------------------------------------------------------------------------
% ALLOCATION OPTIMIZATION
% ------------------------------------------------------------------------------

% optimize_allocation(+Vessels, +Docks, -OptimizedVessels)
% Uses a greedy approach to redistribute vessels to minimize delays
optimize_allocation(Vessels, Docks, OptimizedVessels) :-
    length(Docks, DockCount),
    (   DockCount =< 1
    ->  % With only 1 dock, no rebalancing is possible
        format(user_error, '[REBALANCE] Only ~w dock(s) - no rebalancing possible~n', [DockCount]),
        OptimizedVessels = Vessels
    ;   % Multiple docks - try to rebalance
        optimize_allocation_multi(Vessels, Docks, OptimizedVessels)
    ).

% optimize_allocation_multi(+Vessels, +Docks, -OptimizedVessels)
optimize_allocation_multi(Vessels, Docks, OptimizedVessels) :-
    % Calculate current workload per dock
    group_by_dock(Vessels, CurrentGroups),
    maplist(calculate_dock_workload, CurrentGroups, DockWorkloads),
    
    % Get dock IDs
    findall(DId, (member(D, Docks), DId = D.id), DockIds),
    
    % Try to rebalance vessels from overloaded docks
    identify_imbalance(DockWorkloads, DockIds, Vessels, Docks, OptimizedVessels).

% calculate_dock_workload(+DockGroup, -DockId-Workload)
calculate_dock_workload(dock_group(DockId, DockVessels), DockId-Workload) :-
    calculate_vessels_workload(DockVessels, 0, Workload).

calculate_vessels_workload([], Acc, Acc).
calculate_vessels_workload([V|Vs], Acc, Total) :-
    W is V.containersLoad + V.containersUnload,
    NewAcc is Acc + W,
    calculate_vessels_workload(Vs, NewAcc, Total).

% identify_imbalance(+DockWorkloads, +AllDockIds, +Vessels, +Docks, -OptimizedVessels)
identify_imbalance(DockWorkloads, AllDockIds, Vessels, Docks, OptimizedVessels) :-
    % Calculate average workload
    calculate_workload_stats(DockWorkloads, Total, Count),
    (   Count > 0
    ->  AvgWorkload is Total / Count
    ;   AvgWorkload = 0
    ),
    
    % Threshold for imbalance (20% above average)
    Threshold is AvgWorkload * 1.2,
    
    % Find overloaded docks
    findall(DockId-W, (member(DockId-W, DockWorkloads), W > Threshold), OverloadedDocks),
    
    % If there are overloaded docks, try to reassign vessels
    (   OverloadedDocks \= []
    ->  reassign_vessels(OverloadedDocks, Vessels, Docks, AvgWorkload, OptimizedVessels)
    ;   OptimizedVessels = Vessels
    ),
    
    format(user_error, '[REBALANCE] Avg workload: ~w, Threshold: ~w, Overloaded docks: ~w~n', 
           [AvgWorkload, Threshold, OverloadedDocks]).

calculate_workload_stats([], 0, 0).
calculate_workload_stats([_-W|Rest], Total, Count) :-
    calculate_workload_stats(Rest, RestTotal, RestCount),
    Total is RestTotal + W,
    Count is RestCount + 1.

% reassign_vessels(+OverloadedDocks, +Vessels, +Docks, +TargetWorkload, -OptimizedVessels)
reassign_vessels([], Vessels, _, _, Vessels) :- !.
reassign_vessels([DockId-_|Rest], Vessels, Docks, TargetWorkload, OptimizedVessels) :-
    % Get vessels at this dock
    include(match_dock(DockId), Vessels, DockVessels),
    exclude(match_dock(DockId), Vessels, OtherVessels),
    
    % Find underloaded docks
    findall(D, (member(D, Docks), D.id \= DockId), OtherDocks),
    
    % Try to move the vessel with smallest workload that causes most delay
    find_best_reassignment(DockVessels, OtherDocks, Vessels, ReassignedVessel, NewDock),
    
    (   ReassignedVessel \= none
    ->  % Create updated vessel
        update_vessel_dock(ReassignedVessel, NewDock, UpdatedVessel),
        exclude(same_vessel(ReassignedVessel), DockVessels, RemainingDockVessels),
        append([UpdatedVessel|RemainingDockVessels], OtherVessels, NewVessels)
    ;   NewVessels = Vessels
    ),
    
    reassign_vessels(Rest, NewVessels, Docks, TargetWorkload, OptimizedVessels).

same_vessel(V1, V2) :- V1.vesselIMO == V2.vesselIMO.

% find_best_reassignment(+DockVessels, +OtherDocks, +AllVessels, -BestVessel, -BestDock)
find_best_reassignment(DockVessels, OtherDocks, AllVessels, BestVessel, BestDock) :-
    findall(
        Improvement-vessel_dock(V, D),
        (
            member(V, DockVessels),
            member(D, OtherDocks),
            can_dock(V, D),
            calculate_reassignment_benefit(V, D, AllVessels, Improvement),
            Improvement > 0
        ),
        Candidates
    ),
    (   Candidates \= []
    ->  keysort(Candidates, Sorted),
        last(Sorted, _-vessel_dock(BestVessel, BestDock))
    ;   BestVessel = none, BestDock = none
    ).

% can_dock(+Vessel, +Dock)
% Check if vessel can be assigned to dock (simplified constraints)
can_dock(_Vessel, _Dock) :-
    % In a full implementation, this would check:
    % - Vessel type vs dock allowed types
    % - Vessel draft vs dock max draft
    % - Vessel length vs dock length
    % For now, assume all assignments are valid
    true.

% calculate_reassignment_benefit(+Vessel, +NewDock, +AllVessels, -Benefit)
calculate_reassignment_benefit(Vessel, NewDock, AllVessels, Benefit) :-
    % Current delay contribution
    OldDock = Vessel.assignedDock,
    include(match_dock(OldDock), AllVessels, OldDockVessels),
    evaluate_dock_group(dock_group(OldDock, OldDockVessels), OldDelay),
    
    % Delay after removing vessel
    exclude(same_vessel(Vessel), OldDockVessels, RemainingOldVessels),
    (   RemainingOldVessels \= []
    ->  evaluate_dock_group(dock_group(OldDock, RemainingOldVessels), NewOldDelay)
    ;   NewOldDelay = 0
    ),
    
    % Delay at new dock before adding
    include(match_dock(NewDock.id), AllVessels, NewDockVessels),
    (   NewDockVessels \= []
    ->  evaluate_dock_group(dock_group(NewDock.id, NewDockVessels), OldNewDelay)
    ;   OldNewDelay = 0
    ),
    
    % Delay at new dock after adding
    update_vessel_dock(Vessel, NewDock, UpdatedVessel),
    append([UpdatedVessel], NewDockVessels, UpdatedNewDockVessels),
    evaluate_dock_group(dock_group(NewDock.id, UpdatedNewDockVessels), NewNewDelay),
    
    % Total benefit
    OldTotal is OldDelay + OldNewDelay,
    NewTotal is NewOldDelay + NewNewDelay,
    Benefit is OldTotal - NewTotal.

% update_vessel_dock(+Vessel, +NewDock, -UpdatedVessel)
update_vessel_dock(Vessel, NewDock, UpdatedVessel) :-
    UpdatedVessel = Vessel.put(assignedDock, NewDock.id).

% ------------------------------------------------------------------------------
% UTILITY PREDICATES
% ------------------------------------------------------------------------------

% parse_time moved to data_transformation

% sum_list(+List, -Sum)
sum_list([], 0).
sum_list([H|T], Sum) :-
    sum_list(T, TSUm),
    Sum is H + TSUm.
