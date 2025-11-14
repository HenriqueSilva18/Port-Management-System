:- module(data_transformation, [
    assert_vessels_from_json/1
]).

:- use_module(library(http/json)).
:- use_module(library(time)). % Use library(time) for iso_8601 predicates

% This predicate will be called from server.pl, which must declare:
% :- dynamic vessel/5.

%% assert_vessels_from_json(+NotificationsJSON)
%
% Iterates a list of JSON notifications, converts them,
% and asserts `vessel(Name, TIn, TDep, TUnload, TLoad)` facts.
%
assert_vessels_from_json(NotificationsJSON) :-
    is_list(NotificationsJSON),
    member(Notification, NotificationsJSON), % Iterate each notification
    
    % --- 1. Extract data from JSON ---
    % Use .get() for safety, providing defaults
    VesselIMO = Notification.get('vesselIMO', 'IMO-UNKNOWN'),
    % We use the IMO number as the unique vessel ID for the fact
    
    ArrivalTimeString = Notification.get('estimatedArrival'),
    DepartureTimeString = Notification.get('estimatedDeparture'),
    
    % --- 2. Convert times ---
    convert_datetime_to_hour(ArrivalTimeString, TIn),
    convert_datetime_to_hour(DepartureTimeString, TDep),

    % --- 3. Get Load/Unload Times ---
    % TODO: This data is not in the VesselVisitNotification API.
    % --- THIS IS THE FIX: The line below is now a proper comment ---
    % % [cite_start]% Per the slides [cite: 371-373], this is required.
    % We must hardcode dummy values for now.
    % A future improvement would be to fetch this from /api/Vessel/{id}
    TUnload = 10, % Dummy value from slide
    TLoad = 16,   % Dummy value from slide

    % --- 4. Assert the fact ---
    Fact = vessel(VesselIMO, TIn, TDep, TUnload, TLoad),
    format('[IARTI] Asserting fact: ~w~n', [Fact]),
    asserta(Fact),
    
    fail. % Force backtracking to process all notifications
assert_vessels_from_json(_). % Base case to succeed after 'fail' loop

%% convert_datetime_to_hour(+ISO8601_String, -HourOfWeek)
%
% Converts an ISO 8601 datetime string into a single integer
% representing the "hour of the week" (0-167),
% as used in the slides (e.g., Monday 6:00 = 6).
% Assumes Monday at 00:00 is hour 0.
%
convert_datetime_to_hour(ISO8601_String, HourOfWeek) :-
    (   parse_time(ISO8601_String, 'iso_8601', Stamp)
    ->  % Get day of week (%w): 0=Sun, 1=Mon, ..., 6=Sat
        format_time(atom(WDayAtom), '%w', Stamp),
        atom_number(WDayAtom, WDay),
        
        % Get hour of day (%H): 00-23
        format_time(atom(HourAtom), '%H', Stamp),
        atom_number(HourAtom, Hour),
        
        % Convert (0-6, Sun=0) to (0-6, Mon=0)
        % (0+6) mod 7 = 6 (Sunday)
        % (1+6) mod 7 = 0 (Monday)
        % (2+6) mod 7 = 1 (Tuesday)
        DayIndex is (WDay + 6) mod 7,
        
        HourOfWeek is (DayIndex * 24) + Hour
    ;   
        % Fallback for invalid datetime string
        format('[IARTI] Could not parse datetime: ~w. Defaulting to 0.~n', [ISO8601_String]),
        HourOfWeek = 0
    ).