:- module(data_aggregation, [
    aggregate_daily_data/2
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(ssl)).

% cert_accept_any(+SSL, -Continue)
cert_accept_any(_SSL, continue).

% fetch_json(+URL, -Dict)
fetch_json(URL, Dict) :-
    setup_call_cleanup(
        http_open(URL, In, [cert_verify_hook(cert_accept_any)]),
        json_read_dict(In, Dict),
        close(In)
    ).

% count_containers_by_manifest(+NotificationId, -Counts)
% Fetches manifests and returns a list of:
% ManifestId-ContainerCount-OperationType
count_containers_by_manifest(NotificationId, Counts) :-
    format(atom(URL), 'https://vs-gate.dei.isep.ipp.pt:10926/api/Manifest/notification/~w', [NotificationId]),
    fetch_json(URL, Manifests),
    maplist(count_manifest_entries, Manifests, Counts).

% count_manifest_entries(+ManifestDict, -Result)
% Extracts manifest ID, container count, and operation type.
count_manifest_entries(Manifest, Manifest.id-Count-Manifest.operationType) :-
    length(Manifest.manifestEntries, Count).

% fetch_notifications(+Date, -Notifications)
fetch_notifications(Date, Notifications) :-
    format(atom(URL), 'https://vs-gate.dei.isep.ipp.pt:10926/api/Notification?status=2&startDate=~w&endDate=~w', [Date, Date]),
    fetch_json(URL, Notifications).

% fetch_cranes(-Cranes)
fetch_cranes(Cranes) :-
    URL = 'https://vs-gate.dei.isep.ipp.pt:10926/api/PhysicalResource?type=STS_CRANE&status=ACTIVE',
    fetch_json(URL, Cranes).

% fetch_staff(-Staff)
fetch_staff(Staff) :-
    URL = 'https://vs-gate.dei.isep.ipp.pt:10926/api/StaffMember?status=Available',
    fetch_json(URL, Staff).

% get_operations_for_notification(+Notification, -Operations)
get_operations_for_notification(Notification, Operations) :-
    count_containers_by_manifest(Notification.id, Counts),
    Operations = Counts.

% aggregate_daily_data(+Date, -AggregatedData)
aggregate_daily_data(Date, AggregatedData) :-
    fetch_notifications(Date, Notifications),
    fetch_cranes(Cranes),
    fetch_staff(Staff),
    maplist(get_operations_for_notification, Notifications, OperationsByNotification),
    
    AggregatedData = _{
        date: Date,
        notifications: Notifications,
        cranes: Cranes,
        staff: Staff,
        operations: OperationsByNotification
    }.
