% ==============================================================================
% Resource-Constrained Dynamic SPT Algorithm (RC-DSPT)
% Extends DSPT to consider crane and staff availability windows
% ==============================================================================

:- module(resource_constrained_dspt, [
    rc_dspt/5,
    rc_dspt_from_data/3
]).

:- use_module(resource_test_data).

% ==============================================================================
% ENTRY POINTS
% ==============================================================================

% rc_dspt(+Vessels, +Cranes, +StaffTeams, -Schedule, -TotalDelay)
% Main entry point for API usage with provided data
rc_dspt(Vessels, Cranes, StaffTeams, Schedule, TotalDelay) :-
    rc_dspt_schedule(Vessels, Cranes, StaffTeams, 0, [], Schedule),
    calculate_total_delay(Schedule, Vessels, TotalDelay).

% rc_dspt_from_data(-Schedule, -TotalDelay)
% Entry point using test data
rc_dspt_from_data(Schedule, TotalDelay, ComputationTime) :-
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
    
    rc_dspt(Vessels, Cranes, StaffTeams, Schedule, TotalDelay),
    
    get_time(End),
    ComputationTime is End - Start.

% ==============================================================================
% SCHEDULING ALGORITHM
% ==============================================================================

% rc_dspt_schedule(+Unscheduled, +Cranes, +Staff, +CurrentTime, +Acc, -Schedule)
rc_dspt_schedule([], _, _, _, Acc, Acc) :- !.

rc_dspt_schedule(Unscheduled, Cranes, Staff, CurrentTime, Acc, Schedule) :-
    % Find vessels that have arrived
    find_available_vessels(Unscheduled, CurrentTime, Available),
    
    % Choose next vessel (SPT or wait for next arrival)
    choose_next_vessel(Available, Unscheduled, CurrentTime, BestVessel, NewTime),
    
    % Extract vessel data
    BestVessel = vessel(VId, TIn, TOut, TUnload, TLoad),
    ProcessingTime is TUnload + TLoad,
    StartTime is max(TIn, NewTime),
    
    % Find available resources at start time
    find_resources_available_at(StartTime, StartTime + ProcessingTime, Cranes, AvailCranes),
    find_resources_available_at(StartTime, StartTime + ProcessingTime, Staff, AvailStaff),
    
    % Calculate optimal crane usage and actual end time
    length(AvailCranes, NumCranes),
    (NumCranes > 0 -> 
        CranesToUse is min(NumCranes, 2),  % Max 2 cranes per vessel
        AdjustedTime is round(ProcessingTime / CranesToUse)
    ; 
        CranesToUse = 0,
        AdjustedTime = ProcessingTime
    ),
    EndTime is StartTime + AdjustedTime,
    
    % Extract crane and staff IDs for assignment
    extract_crane_ids(AvailCranes, CranesToUse, AssignedCraneIds),
    extract_staff_id(AvailStaff, AssignedStaffId),
    
    % Create scheduled operation
    ScheduledOp = scheduled_op(VId, StartTime, EndTime, TOut, AssignedCraneIds, AssignedStaffId),
    append(Acc, [ScheduledOp], NewAcc),
    
    % Remove vessel from unscheduled
    select(BestVessel, Unscheduled, Remaining),
    
    % Continue scheduling
    rc_dspt_schedule(Remaining, Cranes, Staff, EndTime, NewAcc, Schedule).

% ==============================================================================
% HELPER PREDICATES
% ==============================================================================

% Find vessels available at current time
find_available_vessels(Vessels, CurrentTime, Available) :-
    findall(V, (
        member(V, Vessels),
        V = vessel(_, TIn, _, _, _),
        TIn =< CurrentTime
    ), Available).

% Choose next vessel (SPT from available, or earliest arrival)
choose_next_vessel([H|T], _, CurrentTime, BestVessel, CurrentTime) :-
    !,
    find_best_spt([H|T], BestVessel).
choose_next_vessel([], Unscheduled, _, BestVessel, NewTime) :-
    find_earliest_arrival(Unscheduled, BestVessel, NewTime).

% Find vessel with shortest processing time
find_best_spt(Vessels, Best) :-
    findall(PT-V, (
        member(V, Vessels),
        V = vessel(_, _, _, TUnload, TLoad),
        PT is TUnload + TLoad
    ), Pairs),
    keysort(Pairs, [_-Best|_]).

% Find vessel with earliest arrival
find_earliest_arrival(Vessels, Best, ArrivalTime) :-
    findall(TIn-V, (
        member(V, Vessels),
        V = vessel(_, TIn, _, _, _)
    ), Pairs),
    keysort(Pairs, [ArrivalTime-Best|_]).

% Find resources available during time window
find_resources_available_at(Start, End, Resources, Available) :-
    findall(R, (
        member(R, Resources),
        resource_covers_window(R, Start, End)
    ), Available).

% Check if resource covers time window (using time-of-day for multi-day scheduling)
% Resources are assumed to repeat each day, so we check if their daily window covers the operation
resource_covers_window(crane(_, _, AvailFrom, AvailTo), Start, End) :-
    % Convert to time of day (minutes from midnight)
    StartOfDay is Start mod 1440,
    EndOfDay is End mod 1440,
    % Handle same-day operation
    (EndOfDay >= StartOfDay ->
        % Operation doesn't cross midnight
        AvailFrom =< StartOfDay, AvailTo >= EndOfDay
    ;
        % Operation crosses midnight - resource must cover full day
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

% Extract crane IDs
extract_crane_ids([], _, []).
extract_crane_ids(_, 0, []) :- !.
extract_crane_ids([crane(Id,_,_,_)|Rest], N, [Id|Ids]) :-
    N > 0,
    N1 is N - 1,
    extract_crane_ids(Rest, N1, Ids).

% Extract staff ID
extract_staff_id([], none).
extract_staff_id([staff(Id,_,_)|_], Id).

% Calculate total delay
calculate_total_delay([], _, 0).
calculate_total_delay([scheduled_op(_, _, EndTime, TOut, _, _)|Rest], Vessels, TotalDelay) :-
    Delay is max(0, EndTime - TOut),
    calculate_total_delay(Rest, Vessels, RestDelay),
    TotalDelay is Delay + RestDelay.

% ==============================================================================
% API OUTPUT FORMAT
% Converts schedule to dict format for JSON serialization
% ==============================================================================

% schedule_to_dicts(+Schedule, -Dicts)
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
