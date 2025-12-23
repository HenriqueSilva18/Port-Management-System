% ==============================================================================
% RC-Optimal LAPR5 Integration Layer
% Provides API-compatible wrapper for Resource-Constrained Optimal algorithm
% ==============================================================================

:- module(rc_optimal_lapr, [
    solve_rc_optimal/4,
    solve_rc_optimal/5,
    solve_rc_optimal_internal/3
]).

:- use_module('../scheduling/resource_constrained_optimal').
:- use_module('data/planning_data').

% ==============================================================================
% ENTRY POINT - Fetches data from API
% ==============================================================================

% solve_rc_optimal(+Date, -Schedule, -TotalDelay, -ComputationTime) - without auth
solve_rc_optimal(Date, ScheduleDicts, TotalDelay, ComputationTime) :-
    solve_rc_optimal(Date, '', ScheduleDicts, TotalDelay, ComputationTime).

% solve_rc_optimal(+Date, +Token, -Schedule, -TotalDelay, -ComputationTime) - with auth
solve_rc_optimal(Date, Token, ScheduleDicts, TotalDelay, ComputationTime) :-
    get_time(Start),
    
    % Fetch data from backend with auth
    fetch_daily_availability(Date, Token, Data),
    
    % Transform and solve
    solve_rc_optimal_internal(Data, Schedule, TotalDelay),
    
    % Convert to dict format
    schedule_to_dicts(Schedule, ScheduleDicts),
    
    get_time(End),
    ComputationTime is End - Start.

% ==============================================================================
% INTERNAL SOLVER
% ==============================================================================

% solve_rc_optimal_internal(+Data, -Schedule, -TotalDelay)
solve_rc_optimal_internal(Data, Schedule, TotalDelay) :-
    % Extract and transform vessels - support both key names
    (get_dict(notifications, Data, Vessels) -> true
    ; get_dict(approvedVessels, Data, Vessels) -> true
    ; Vessels = []),
    transform_vessels(Vessels, VesselTerms),
    
    % Extract and transform cranes - support both key names
    (get_dict(cranes, Data, Cranes) -> true
    ; get_dict(availableCranes, Data, Cranes) -> true
    ; Cranes = []),
    transform_cranes(Cranes, CraneTerms),
    
    % Extract and transform staff - support both key names
    (get_dict(staff, Data, Staff) -> true
    ; get_dict(availableStaff, Data, Staff) -> true
    ; Staff = []),
    transform_staff(Staff, StaffTerms),
    
    % Call the algorithm
    rc_optimal(VesselTerms, CraneTerms, StaffTerms, Schedule, TotalDelay).

% ==============================================================================
% DATA TRANSFORMATION
% ==============================================================================

transform_vessels([], []).
transform_vessels([V|Rest], [vessel(Id, TIn, TOut, TUnload, TLoad)|RestTerms]) :-
    Id = V.vesselIMO,
    
    % Support both expectedArrival and hoursArrival
    (get_dict(expectedArrival, V, ArrStr) -> parse_time(ArrStr, TIn)
    ; get_dict(hoursArrival, V, ArrStr2) -> parse_time(ArrStr2, TIn)
    ; TIn = 0),
    
    (get_dict(expectedDeparture, V, DepStr) -> parse_time(DepStr, TOut)
    ; TOut = 1440),
    
    % Calculate processing time from containers or cargoVolume
    (get_dict(containersUnload, V, CU) -> UnloadCount = CU ; UnloadCount = 0),
    (get_dict(containersLoad, V, CL) -> LoadCount = CL ; LoadCount = 0),
    (get_dict(cargoVolume, V, CV) -> CargoVol = CV ; CargoVol = 0),
    
    TotalContainers is UnloadCount + LoadCount + CargoVol,
    BaseSpeed = 30,
    (TotalContainers > 0 ->
        RawHours is TotalContainers / BaseSpeed,
        RoundedHours is max(1, round(RawHours)),
        TotalMinutes is RoundedHours * 60
    ;
        TotalMinutes = 60
    ),
    
    (UnloadCount + LoadCount > 0 ->
        TUnload is round(TotalMinutes * UnloadCount / max(1, UnloadCount + LoadCount)),
        TLoad is TotalMinutes - TUnload
    ;
        % For cargoVolume (which is single operation), use cargoType
        (get_dict(cargoType, V, CT), CT =:= 1 ->
            TUnload = TotalMinutes, TLoad = 0
        ;
            TUnload = 0, TLoad = TotalMinutes
        )
    ),
    
    transform_vessels(Rest, RestTerms).

transform_cranes([], []).
transform_cranes([C|Rest], [crane(Id, CPH, From, To)|RestTerms]) :-
    % Support both code and id fields
    (get_dict(code, C, Id) -> true
    ; get_dict(id, C, Id) -> true
    ; Id = unknown),
    
    (get_dict(containersPerHour, C, CPH) -> true
    ; get_dict(containerPerHour, C, CPH) -> true
    ; CPH = 30),
    
    % Parse availability window - default full day
    (get_dict(hoursArrival, C, FromStr) -> parse_time_simple(FromStr, From) ; From = 0),
    (get_dict(hoursDeparture, C, ToStr) -> parse_time_simple(ToStr, To) ; To = 1439),
    
    transform_cranes(Rest, RestTerms).

transform_staff([], []).
transform_staff([S|Rest], [staff(Id, From, To)|RestTerms]) :-
    % Support multiple id field names
    (get_dict(mecanographicNumber, S, Id) -> true
    ; get_dict(id, S, Id) -> true
    ; Id = unknown),
    
    % Parse availability window - default full day
    (get_dict(hoursArrival, S, FromStr) -> parse_time_simple(FromStr, From) ; From = 0),
    (get_dict(hoursDeparture, S, ToStr) -> parse_time_simple(ToStr, To) ; To = 1439),
    
    transform_staff(Rest, RestTerms).

% ==============================================================================
% HELPER PREDICATES
% ==============================================================================

% Parse ISO datetime to minutes from start of day
parse_time(DateTimeString, Minutes) :-
    sub_string(DateTimeString, 11, 2, _, HHStr),
    sub_string(DateTimeString, 14, 2, _, MMStr),
    number_string(HH, HHStr),
    number_string(MM, MMStr),
    Minutes is HH * 60 + MM.

% Parse simple HH:MM format to minutes
parse_time_simple(TimeString, Minutes) :-
    atom_string(TimeAtom, TimeString),
    atom_string(TimeAtom, TimeStr),
    (sub_string(TimeStr, 2, 1, _, ":") ->
        sub_string(TimeStr, 0, 2, _, HHStr),
        sub_string(TimeStr, 3, 2, _, MMStr)
    ;
        sub_string(TimeStr, 0, 2, _, HHStr),
        sub_string(TimeStr, 3, 2, _, MMStr)
    ),
    number_string(HH, HHStr),
    number_string(MM, MMStr),
    Minutes is HH * 60 + MM.

% Convert schedule to dict format for JSON
schedule_to_dicts([], []).
schedule_to_dicts([scheduled_op(VId, Start, End, TOut, Cranes, Staff)|Rest], [Dict|Dicts]) :-
    Delay is max(0, End - TOut),
    Dict = _{
        vesselIMO: VId,
        startTime: Start,
        endTime: End,
        assignedCranes: Cranes,
        assignedStaff: Staff,
        delay: Delay
    },
    schedule_to_dicts(Rest, Dicts).
