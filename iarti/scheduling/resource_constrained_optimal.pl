% ==============================================================================
% Resource-Constrained Optimal Algorithm (RC-Optimal)
% Uses brute-force permutation for small inputs to find optimal schedule
% Extends to consider crane and staff availability windows
% ==============================================================================

:- module(resource_constrained_optimal, [
    rc_optimal/5,
    rc_optimal_from_data/3
]).

:- use_module(resource_test_data).

% ==============================================================================
% ENTRY POINTS
% ==============================================================================

% rc_optimal(+Vessels, +Cranes, +StaffTeams, -Schedule, -TotalDelay)
% Main entry point for API usage with provided data
rc_optimal(Vessels, Cranes, StaffTeams, Schedule, TotalDelay) :-
    length(Vessels, N),
    (N =< 5 -> 
        % Use brute force for small inputs (5! = 120 permutations - fast)
        rc_brute_force(Vessels, Cranes, StaffTeams, Schedule, TotalDelay)
    ;
        % For larger inputs, use DSPT heuristic (too many permutations)
        rc_dspt_internal(Vessels, Cranes, StaffTeams, Schedule, TotalDelay)
    ).

% rc_optimal_from_data(-Schedule, -TotalDelay, -ComputationTime)
% Entry point using test data
rc_optimal_from_data(Schedule, TotalDelay, ComputationTime) :-
    get_time(Start),
    
    findall(vessel(V, TIn, TOut, TUnload, TLoad), 
            resource_test_data:test_vessel(V, TIn, TOut, TUnload, TLoad), 
            Vessels),
    findall(crane(C, CPH, CFrom, CTo), 
            resource_test_data:test_crane(C, CPH, CFrom, CTo), 
            Cranes),
    findall(staff(S, SFrom, STo), 
            resource_test_data:test_staff_team(S, SFrom, STo), 
            StaffTeams),
    
    rc_optimal(Vessels, Cranes, StaffTeams, Schedule, TotalDelay),
    
    get_time(End),
    ComputationTime is End - Start.

% ==============================================================================
% BRUTE FORCE ALGORITHM (for small inputs)
% ==============================================================================

rc_brute_force(Vessels, Cranes, Staff, BestSchedule, BestDelay) :-
    findall(Delay-Schedule, (
        permutation(Vessels, PermutedVessels),
        rc_schedule_sequence(PermutedVessels, Cranes, Staff, 0, [], Schedule),
        calculate_total_delay(Schedule, Delay)
    ), AllResults),
    
    % Find the permutation with minimum delay
    (AllResults = [] ->
        BestSchedule = [],
        BestDelay = 0
    ;
        keysort(AllResults, [BestDelay-BestSchedule|_])
    ).

% ==============================================================================
% DSPT HEURISTIC (for larger inputs, fallback)
% ==============================================================================

rc_dspt_internal(Vessels, Cranes, Staff, Schedule, TotalDelay) :-
    rc_dspt_schedule(Vessels, Cranes, Staff, 0, [], Schedule),
    calculate_total_delay(Schedule, TotalDelay).

rc_dspt_schedule([], _, _, _, Acc, Acc) :- !.
rc_dspt_schedule(Unscheduled, Cranes, Staff, CurrentTime, Acc, Schedule) :-
    % Find vessels that have arrived
    find_available_vessels(Unscheduled, CurrentTime, Available),
    
    % Choose next vessel (SPT or wait for next arrival)
    choose_next_vessel(Available, Unscheduled, CurrentTime, BestVessel, NewTime),
    
    % Schedule this vessel
    schedule_single_vessel(BestVessel, Cranes, Staff, NewTime, ScheduledOp),
    ScheduledOp = scheduled_op(_, _, EndTime, _, _, _),
    
    append(Acc, [ScheduledOp], NewAcc),
    select(BestVessel, Unscheduled, Remaining),
    
    rc_dspt_schedule(Remaining, Cranes, Staff, EndTime, NewAcc, Schedule).

% ==============================================================================
% SCHEDULING SEQUENCE (for brute force)
% ==============================================================================

rc_schedule_sequence([], _, _, _, Acc, Acc).
rc_schedule_sequence([Vessel|Rest], Cranes, Staff, CurrentTime, Acc, Schedule) :-
    schedule_single_vessel(Vessel, Cranes, Staff, CurrentTime, ScheduledOp),
    ScheduledOp = scheduled_op(_, _, EndTime, _, _, _),
    append(Acc, [ScheduledOp], NewAcc),
    rc_schedule_sequence(Rest, Cranes, Staff, EndTime, NewAcc, Schedule).

% ==============================================================================
% SINGLE VESSEL SCHEDULING
% ==============================================================================

schedule_single_vessel(Vessel, Cranes, Staff, CurrentTime, ScheduledOp) :-
    Vessel = vessel(VId, TIn, TOut, TUnload, TLoad),
    ProcessingTime is TUnload + TLoad,
    StartTime is max(TIn, CurrentTime),
    
    % Find available resources at start time
    find_resources_available_at(StartTime, StartTime + ProcessingTime, Cranes, AvailCranes),
    find_resources_available_at(StartTime, StartTime + ProcessingTime, Staff, AvailStaff),
    
    % Calculate crane speedup
    length(AvailCranes, NumCranes),
    (NumCranes > 0 -> 
        CranesToUse is min(NumCranes, 2),
        AdjustedTime is round(ProcessingTime / CranesToUse)
    ; 
        CranesToUse = 0,
        AdjustedTime = ProcessingTime
    ),
    EndTime is StartTime + AdjustedTime,
    
    % Extract crane and staff IDs
    extract_crane_ids(AvailCranes, CranesToUse, AssignedCraneIds),
    extract_staff_id(AvailStaff, AssignedStaffId),
    
    ScheduledOp = scheduled_op(VId, StartTime, EndTime, TOut, AssignedCraneIds, AssignedStaffId).

% ==============================================================================
% HELPER PREDICATES
% ==============================================================================

find_available_vessels(Vessels, CurrentTime, Available) :-
    findall(V, (
        member(V, Vessels),
        V = vessel(_, TIn, _, _, _),
        TIn =< CurrentTime
    ), Available).

choose_next_vessel([H|T], _, CurrentTime, BestVessel, CurrentTime) :-
    !,
    find_best_spt([H|T], BestVessel).
choose_next_vessel([], Unscheduled, _, BestVessel, NewTime) :-
    find_earliest_arrival(Unscheduled, BestVessel, NewTime).

find_best_spt(Vessels, Best) :-
    findall(PT-V, (
        member(V, Vessels),
        V = vessel(_, _, _, TUnload, TLoad),
        PT is TUnload + TLoad
    ), Pairs),
    keysort(Pairs, [_-Best|_]).

find_earliest_arrival(Vessels, Best, ArrivalTime) :-
    findall(TIn-V, (
        member(V, Vessels),
        V = vessel(_, TIn, _, _, _)
    ), Pairs),
    keysort(Pairs, [ArrivalTime-Best|_]).

% Find resources available during time window (using time-of-day for multi-day)
find_resources_available_at(Start, End, Resources, Available) :-
    findall(R, (
        member(R, Resources),
        resource_covers_window(R, Start, End)
    ), Available).

resource_covers_window(crane(_, _, AvailFrom, AvailTo), Start, End) :-
    StartOfDay is Start mod 1440,
    EndOfDay is End mod 1440,
    (EndOfDay >= StartOfDay ->
        AvailFrom =< StartOfDay, AvailTo >= EndOfDay
    ;
        AvailFrom =< StartOfDay, AvailTo >= 1439
    ).
resource_covers_window(staff(_, AvailFrom, AvailTo), Start, End) :-
    StartOfDay is Start mod 1440,
    EndOfDay is End mod 1440,
    (EndOfDay >= StartOfDay ->
        AvailFrom =< StartOfDay, AvailTo >= EndOfDay
    ;
        AvailFrom =< StartOfDay, AvailTo >= 1439
    ).

extract_crane_ids([], _, []).
extract_crane_ids(_, 0, []) :- !.
extract_crane_ids([crane(Id,_,_,_)|Rest], N, [Id|Ids]) :-
    N > 0,
    N1 is N - 1,
    extract_crane_ids(Rest, N1, Ids).

extract_staff_id([], none).
extract_staff_id([staff(Id,_,_)|_], Id).

% Calculate total delay
calculate_total_delay([], 0).
calculate_total_delay([scheduled_op(_, _, EndTime, TOut, _, _)|Rest], TotalDelay) :-
    Delay is max(0, EndTime - TOut),
    calculate_total_delay(Rest, RestDelay),
    TotalDelay is Delay + RestDelay.

% ==============================================================================
% API OUTPUT FORMAT
% ==============================================================================

schedule_to_dicts([], []).
schedule_to_dicts([scheduled_op(VId, Start, End, _, Cranes, Staff)|Rest], [Dict|Dicts]) :-
    Dict = _{
        vesselId: VId,
        startTime: Start,
        endTime: End,
        assignedCranes: Cranes,
        assignedStaff: Staff
    },
    schedule_to_dicts(Rest, Dicts).
