:- module(data_aggregation, [
    aggregate_daily_data/3
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(ssl)).

% cert_accept_any(+SSL, -Continue)
cert_accept_any(_SSL, continue).

% fetch_json(+URL, +Token, -Dict)
fetch_json(URL, Token, Dict) :-
    setup_call_cleanup(
        http_open(URL, In, [
            cert_verify_hook(cert_accept_any),
            request_header('Authorization'=Token)
        ]),
        json_read_dict(In, Dict),
        close(In)
    ).

% count_containers_by_manifest(+NotificationId, +Token, -Counts)
% Fetches manifests and returns a list of:
% ManifestId-ContainerCount-OperationType
count_containers_by_manifest(NotificationId, Token, Counts) :-
    format(atom(URL), 'https://vs-gate.dei.isep.ipp.pt:10926/api/Manifest/notification/~w', [NotificationId]),
    fetch_json(URL, Token, Manifests),
    maplist(count_manifest_entries, Manifests, Counts).

% count_manifest_entries(+ManifestDict, -Result)
% Extracts manifest ID, container count, and operation type.
count_manifest_entries(Manifest, Manifest.id-Count-Manifest.operationType) :-
    length(Manifest.manifestEntries, Count).

% fetch_notifications(+Date, +Token, -Notifications)
fetch_notifications(Date, Token, Notifications) :-
    format(atom(URL), 'https://vs-gate.dei.isep.ipp.pt:10926/api/Notification?status=2&startDate=~w&endDate=~w', [Date, Date]),
    fetch_json(URL, Token, Notifications).

% fetch_cranes(+Token, -Cranes)
fetch_cranes(Token, Cranes) :-
    URL = 'https://vs-gate.dei.isep.ipp.pt:10926/api/PhysicalResource?type=STS_CRANE&status=ACTIVE',
    fetch_json(URL, Token, Cranes).

% fetch_staff(+Token, -Staff)
fetch_staff(Token, Staff) :-
    URL = 'https://vs-gate.dei.isep.ipp.pt:10926/api/StaffMember?status=Available',
    fetch_json(URL, Token, Staff).

% get_operations_for_notification(+Token, +Notification, -Operations)
get_operations_for_notification(Token, Notification, Operations) :-
    count_containers_by_manifest(Notification.id, Token, Counts),
    Operations = Counts.

% aggregate_daily_data(+Date, +Token, -AggregatedData)
aggregate_daily_data(Date, Token, AggregatedData) :-
    fetch_notifications(Date, Token, Notifications),
    fetch_cranes(Token, Cranes),
    fetch_staff(Token, Staff),
    maplist(get_operations_for_notification(Token), Notifications, OperationsByNotification),
    
    AggregatedData = _{
        date: Date,
        notifications: Notifications,
        cranes: Cranes,
        staff: Staff,
        operations: OperationsByNotification
    }.
