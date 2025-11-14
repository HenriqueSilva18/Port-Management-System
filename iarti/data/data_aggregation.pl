:- module(data_aggregation, [
    fetch_approved_notifications/2,
    fetch_first_available_resource/3,
    fetch_first_available_dock/1
]).

:- use_module(library(http/http_client)).
:- use_module(library(http/json)).
:- use_module(library(http/http_open)).
:- use_module(library(uri)).

% --- Configuration ---
% Central API endpoint for existing backend modules
backend_api_base('https://vs-gate.dei.isep.ipp.pt:10926/api').

% --- Public Predicates ---

%% fetch_approved_notifications(+Date, -NotificationsJSON)
%
% Fetches all 'approved' VesselVisitNotifications for a given Date.
% Date should be in 'YYYY-MM-DD' format.
%
fetch_approved_notifications(Date, NotificationsJSON) :-
    backend_api_base(Base),
    % URL-encode the date to ensure it's safe for the query
    uri_encoded(query_value, Date, EncodedDate),
    format(atom(Path), '/VesselVisitNotification?date=~w&status=approved', [EncodedDate]),
    atom_concat(Base, Path, Url),
    
    format(user_error, '[IARTI] Fetching notifications from ~w~n', [Url]),
    (   fetch_json_data(Url, NotificationsJSON)
    ->  format(user_error, '[IARTI] OK: Retrieved notifications successfully.~n', [])
    ;   NotificationsJSON = [] % Ensure it's an empty list on failure
    ).

%% fetch_first_available_resource(+Type, -ResourceJSON, -ResourceID)
%
% Fetches the *first* available PhysicalResource of a given Type (e.g., 'crane').
%
fetch_first_available_resource(Type, ResourceJSON, ResourceID) :-
    backend_api_base(Base),
    uri_encoded(query_value, Type, EncodedType),
    format(atom(Path), '/PhysicalResource?available=true&type=~w', [EncodedType]),
    atom_concat(Base, Path, Url),
    
    format(user_error, '[IARTI] Fetching first available resource of type ~w...~n', [Type]),
    (   fetch_json_data(Url, ResourceList),
        is_list(ResourceList),
        ResourceList \= [],
        nth0(0, ResourceList, ResourceJSON), % Get the first one
        get_dict(alphaNumericCode, ResourceJSON, ResourceID)
    ->  format(user_error, '[IARTI] OK: Found available resource: ~w~n', [ResourceID])
    ;   format(user_error, '[IARTI] WARNING: No available resource found for type ~w. Using default.~n', [Type]),
        ResourceJSON = _{alphaNumericCode: "RES-DEFAULT"}, % Fallback
        ResourceID = "RES-DEFAULT"
    ).

%% fetch_first_available_dock(-DockJSON)
%
% Fetches the *first* available Dock.
%
fetch_first_available_dock(DockJSON) :-
    backend_api_base(Base),
    atom_concat(Base, '/Dock', Url),
    
    format(user_error, '[IARTI] Fetching first available dock...~n', []),
    (   fetch_json_data(Url, DockList),
        is_list(DockList),
        DockList \= [],
        nth0(0, DockList, DockJSON), % Get the first one
        get_dict(name, DockJSON, DockName)
    ->  format(user_error, '[IARTI] OK: Found available dock: ~w~n', [DockName])
    ;   format(user_error, '[IARTI] WARNING: No available dock found. Using default.~n', []),
        DockJSON = _{id: "DOCK-DEFAULT", name: "Default Dock"} % Fallback
    ).

% --- Internal Helper ---

%% fetch_json_data(+Url, -JsonDict)
%
% Re-usable predicate to open a URL, read JSON, and handle errors.
%
fetch_json_data(Url, JsonDict) :-
    catch(
        (
            http_open(Url, Stream, [
                cert_verify_hook(cert_accept_any), % From your server.pl
                request_header('Accept'='application/json')
            ]),
            json_read_dict(Stream, JsonDict),
            close(Stream)
        ),
        Error,
        (
            message_to_string(Error, Msg),
            format(user_error, '[IARTI] ERROR: HTTP fetch failed for ~w: ~w~n', [Url, Msg]),
            fail % Fails the predicate
        )
    ).