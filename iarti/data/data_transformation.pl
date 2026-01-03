:- module(data_transformation, [
    assert_vessels_from_json/1,
    parse_iso_to_minutes/2
]).

:- use_module(library(http/json)).
:- use_module(library(time)). % Use library(time) for iso_8601 predicates

% This predicate will be called from server.pl, which must declare:
% :- dynamic vessel/6.

%% assert_vessels_from_json(+NotificationsJSON)
%
% Iterates a list of JSON notifications, converts them,
% and asserts `vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)` facts.
%
assert_vessels_from_json(NotificationsJSON) :-
    is_list(NotificationsJSON),
    length(NotificationsJSON, Count),
    format(user_error, '[IARTI] Processing ~w notifications...~n', [Count]),
    member(Notification, NotificationsJSON), % Iterate each notification

    % --- 1. Extract data from JSON ---
    % Use notification ID as unique identifier
    get_dict(id, Notification, NotificationID),

    % DEBUG: Always print all available keys first
    dict_keys(Notification, AllKeys),
    format(user_error, '[IARTI DEBUG] Notification ~w has keys: ~w~n', [NotificationID, AllKeys]),

    % Extract vessel IMO
    % SWI-Prolog's json_read_dict converts JSON keys to lowercase atoms by default
    % So "vesselIMO" in JSON becomes 'vesselimo' in Prolog
    (   get_dict(vesselimo, Notification, VesselIMO)
    ->  format(user_error, '[IARTI] ✅ Found vesselimo: ~w~n', [VesselIMO])
    ;   get_dict(vesselIMO, Notification, VesselIMO)
    ->  format(user_error, '[IARTI] ✅ Found vesselIMO: ~w~n', [VesselIMO])
    ;   get_dict('VesselIMO', Notification, VesselIMO)
    ->  format(user_error, '[IARTI] ✅ Found VesselIMO: ~w~n', [VesselIMO])
    ;   format(user_error, '[IARTI] ⚠️  VesselIMO not found in any variation~n', []),
        VesselIMO = 'IMO-UNKNOWN'
    ),

    % API uses expectedArrival/expectedDeparture
    % SWI-Prolog converts to lowercase: expectedarrival, expecteddeparture
    (   get_dict(expectedarrival, Notification, ArrivalTimeString)
    ->  true
    ;   get_dict(expectedArrival, Notification, ArrivalTimeString)
    ->  true
    ;   format(user_error, '[IARTI] ⚠️  expectedArrival not found~n', []),
        fail
    ),
    (   get_dict(expecteddeparture, Notification, DepartureTimeString)
    ->  true
    ;   get_dict(expectedDeparture, Notification, DepartureTimeString)
    ->  true
    ;   format(user_error, '[IARTI] ⚠️  expectedDeparture not found~n', []),
        fail
    ),

    % --- 2. Convert times ---
    convert_datetime_to_hour(ArrivalTimeString, TIn),
    convert_datetime_to_hour(DepartureTimeString, TDep),

    % --- 3. Get Load/Unload Times ---
    % TODO: This data is not in the VesselVisitNotification API.
    % We must hardcode dummy values for now.
    % A future improvement would be to fetch this from /api/Vessel/{id}
    TUnload = 10, % Dummy value from slide
    TLoad = 16,   % Dummy value from slide

    % --- 4. Assert the fact in user module (global scope) ---
    % vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)
    assertz(user:vessel(NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad)),
    format(user_error, '[IARTI] ✅ Asserted: vessel(~w, ~w, ~w, ~w, ~w, ~w)~n', [NotificationID, VesselIMO, TIn, TDep, TUnload, TLoad]),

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
        HourOfWeek = 0
    ).

%% parse_iso_to_minutes(+ISO8601_String, -Minutes)
%
% Parses an ISO 8601 datetime string and returns the time of day in minutes (0-1439).
% Uses library(time) for robustness but falls back to string parsing if needed.
parse_iso_to_minutes(ISO8601_String, Minutes) :-
    (   parse_time(ISO8601_String, 'iso_8601', Stamp)
    ->  format_time(atom(HH), '%H', Stamp),
        format_time(atom(MM), '%M', Stamp),
        atom_number(HH, H),
        atom_number(MM, M),
        Minutes is H * 60 + M
    ;   % Robust fallback: try sub_string extraction (YYYY-MM-DDTHH:MM:SS)
        % This handles cases where library(time) might be picky or if format is slightly off
        (   sub_string(ISO8601_String, 11, 2, _, HHStr),
            sub_string(ISO8601_String, 14, 2, _, MMStr),
            number_string(H, HHStr),
            number_string(M, MMStr),
            Minutes is H * 60 + M
        )
    ).
