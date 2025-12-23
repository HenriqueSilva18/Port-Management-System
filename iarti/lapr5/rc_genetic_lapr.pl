% ==============================================================================
% RC-Genetic LAPR5 Integration Layer
% Provides API-compatible wrapper for Resource-Constrained Genetic algorithm
% ==============================================================================

:- module(rc_genetic_lapr, [
    solve_rc_genetic/4,
    solve_rc_genetic/5,
    solve_rc_genetic_internal/3
]).

:- use_module('../scheduling/resource_constrained_genetic').
:- use_module('data/planning_data').

% ==============================================================================
% ENTRY POINT - Fetches data from API
% ==============================================================================

% solve_rc_genetic(+Date, -Schedule, -TotalDelay, -ComputationTime) - without auth
solve_rc_genetic(Date, ScheduleDicts, TotalDelay, ComputationTime) :-
    solve_rc_genetic(Date, '', ScheduleDicts, TotalDelay, ComputationTime).

% solve_rc_genetic(+Date, +Token, -Schedule, -TotalDelay, -ComputationTime) - with auth
solve_rc_genetic(Date, Token, ScheduleDicts, TotalDelay, ComputationTime) :-
    get_time(Start),
    
    % Fetch data from backend with auth
    fetch_daily_availability(Date, Token, Data),
    
    % Transform and solve
    solve_rc_genetic_internal(Data, Schedule, TotalDelay),
    
    % Convert to dict format
    schedule_to_dicts(Schedule, ScheduleDicts),
    
    get_time(End),
    ComputationTime is End - Start.

% ==============================================================================
% INTERNAL SOLVER
% ==============================================================================

% solve_rc_genetic_internal(+Data, -Schedule, -TotalDelay)
solve_rc_genetic_internal(Data, Schedule, TotalDelay) :-
    % Extract and transform vessels
    Vessels = Data.approvedVessels,
    transform_vessels(Vessels, VesselTerms),
    
    % Extract and transform cranes
    Cranes = Data.availableCranes,
    transform_cranes(Cranes, CraneTerms),
    
    % Extract and transform staff
    Staff = Data.availableStaff,
    transform_staff(Staff, StaffTerms),
    
    % Call the algorithm
    rc_genetic(VesselTerms, CraneTerms, StaffTerms, Schedule, TotalDelay).

% ==============================================================================
% DATA TRANSFORMATION
% ==============================================================================

transform_vessels([], []).
transform_vessels([V|Rest], [vessel(Id, TIn, TOut, TUnload, TLoad)|RestTerms]) :-
    Id = V.vesselIMO,
    parse_time(V.hoursArrival, TIn),
    parse_time(V.expectedDeparture, TOut),
    
    % Calculate processing time from containers (30 containers/hour)
    BaseSpeed = 30,
    TotalContainers is V.containersUnload + V.containersLoad,
    RawHours is TotalContainers / BaseSpeed,
    RoundedHours is round(RawHours),
    TotalMinutes is RoundedHours * 60,
    TUnload is round(TotalMinutes * V.containersUnload / max(1, TotalContainers)),
    TLoad is TotalMinutes - TUnload,
    
    transform_vessels(Rest, RestTerms).

transform_cranes([], []).
transform_cranes([C|Rest], [crane(Id, CPH, From, To)|RestTerms]) :-
    Id = C.id,
    CPH = C.containerPerHour,
    
    % Parse availability window from hoursArrival/hoursDeparture
    (get_dict(hoursArrival, C, FromStr) -> parse_time_simple(FromStr, From) ; From = 0),
    (get_dict(hoursDeparture, C, ToStr) -> parse_time_simple(ToStr, To) ; To = 1440),
    
    transform_cranes(Rest, RestTerms).

transform_staff([], []).
transform_staff([S|Rest], [staff(Id, From, To)|RestTerms]) :-
    Id = S.id,
    
    % Parse availability window from hoursArrival/hoursDeparture
    (get_dict(hoursArrival, S, FromStr) -> parse_time_simple(FromStr, From) ; From = 0),
    (get_dict(hoursDeparture, S, ToStr) -> parse_time_simple(ToStr, To) ; To = 1440),
    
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
