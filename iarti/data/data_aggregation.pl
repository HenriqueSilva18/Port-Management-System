:- module(data_aggregation, [
    fetch_approved_notifications/2,
    fetch_first_available_resource/3,
    fetch_first_available_dock/1,
    fetch_first_available_staff/2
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
    % Use the correct endpoint and parameters: /Notification/search with startDate, endDate, and status
    format(atom(Path), '/Notification/search?startDate=~w&endDate=~w&status=Approved', [EncodedDate, EncodedDate]),
    atom_concat(Base, Path, Url),

    format(user_error, '[IARTI] Fetching notifications from ~w~n', [Url]),
    (   fetch_json_data(Url, NotificationsJSON)
    ->  format(user_error, '[IARTI] OK: Retrieved notifications successfully.~n', [])
    ;   NotificationsJSON = [] % Ensure it's an empty list on failure
    ).

%% fetch_first_available_resource(+Type, -ResourceJSON, -ResourceID)
%
% Fetches the *first* available PhysicalResource of a given Type (e.g., 'crane').
% NOTE: The PhysicalResource API requires authentication, which we don't have yet.
% For now, we use hardcoded fallback values based on the database seed data.
%
fetch_first_available_resource(Type, ResourceJSON, ResourceID) :-
    backend_api_base(Base),
    uri_encoded(query_value, Type, EncodedType),
    format(atom(Path), '/PhysicalResource?type=~w', [EncodedType]),
    atom_concat(Base, Path, Url),

    format(user_error, '[IARTI] Fetching first available resource of type ~w from ~w...~n', [Type, Url]),
    (   fetch_json_data(Url, ResourceList),
        is_list(ResourceList),
        ResourceList \= [],
        nth0(0, ResourceList, ResourceJSON), % Get the first one
        get_dict(code, ResourceJSON, ResourceID)
    ->  format(user_error, '[IARTI] ✅ Found available resource: ~w~n', [ResourceID])
    ;   % Fallback: Use hardcoded values from database seed
        format(user_error, '[IARTI] ⚠️  API failed for type ~w. Using hardcoded fallback.~n', [Type]),
        (   Type = crane
        ->  ResourceID = "RES0000001" % Crane from seed data
        ;   Type = staff
        ->  ResourceID = "STF00001"   % Staff from seed data
        ;   ResourceID = "RES-DEFAULT"
        ),
        ResourceJSON = _{code: ResourceID}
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

%% fetch_first_available_staff(-StaffJSON, -StaffID)
%
% Fetches the *first* available StaffMember.
% NOTE: The StaffMember API requires authentication, which we don't have yet.
% For now, we use hardcoded fallback values based on the database seed data.
%
fetch_first_available_staff(StaffJSON, StaffID) :-
    backend_api_base(Base),
    format(atom(Path), '/StaffMember?status=Active', []),
    atom_concat(Base, Path, Url),

    format(user_error, '[IARTI] Fetching first available staff member from ~w...~n', [Url]),
    (   fetch_json_data(Url, StaffList),
        is_list(StaffList),
        StaffList \= [],
        nth0(0, StaffList, StaffJSON), % Get the first one
        get_dict(mecanographicNumber, StaffJSON, StaffID)
    ->  format(user_error, '[IARTI] ✅ Found available staff: ~w~n', [StaffID])
    ;   % Fallback: Use hardcoded value (format: ABC + 7 digits)
        format(user_error, '[IARTI] ⚠️  API failed for staff. Using hardcoded fallback.~n', []),
        StaffID = "ABC0000001", % Staff fallback (ABC + 7 digits format)
        StaffJSON = _{mecanographicNumber: StaffID}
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
