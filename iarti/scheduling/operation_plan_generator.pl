% ============================================
% Operation Plan Generator Module
% ============================================
% Generates operation plans for notifications on a specific day
% Fetches data from C# backend and creates structured operation plans
% Uses real container ISOs from the manifest entries
% Assigns available resources (Cranes and Staff) based on operational windows

:- module(operation_plan_generator, [
    generate_operation_plans/7,
    fetch_notifications_for_date/3,
    fetch_active_cranes/2,
    fetch_active_staff/2,
    fetch_manifests_for_notification/3
]).

:- use_module(library(http/http_client)).
:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(date)).

% Backend configuration - use host.docker.internal to reach host from Docker
csharp_backend_base('http://host.docker.internal:5005/api').

% ============================================
% Main Generator Predicate
% ============================================

% generate_operation_plans(+Date, +Token, +Author, +AuthorId, +AuthorEmail, +Algorithm, -Result)
% Generates operation plans for all notifications on a given date
generate_operation_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result) :-
    % Debug: Log received values
    format(user_error, '[OPGEN] Received - Author: ~w, AuthorId: ~w, AuthorEmail: ~w, Algorithm: ~w~n', [Author, AuthorId, AuthorEmail, Algorithm]),
    
    % Use values directly (already validated in server.pl)
    SafeAuthor = Author,
    SafeAuthorId = AuthorId,
    SafeAuthorEmail = AuthorEmail,
    SafeAlgorithm = Algorithm,
    
    format(user_error, '[OPGEN] Generating operation plans for date: ~w~n', [Date]),
    format(user_error, '[OPGEN] Using Author: ~w, AuthorId: ~w, AuthorEmail: ~w, Algorithm: ~w~n', [SafeAuthor, SafeAuthorId, SafeAuthorEmail, SafeAlgorithm]),
    
    % Get start of day timestamp
    get_time(Now),
    
    % Fetch notifications from C# backend
    fetch_notifications_for_date(Date, Token, Notifications),
    length(Notifications, NotifCount),
    format(user_error, '[OPGEN] Found ~w notifications~n', [NotifCount]),

    % Fetch resources (Cranes and Staff)
    fetch_active_cranes(Token, Cranes),
    length(Cranes, CraneCount),
    format(user_error, '[OPGEN] Found ~w active cranes~n', [CraneCount]),
    % Debug: show first crane structure
    (   Cranes = [FirstCrane|_]
    ->  format(user_error, '[OPGEN] First crane: ~w~n', [FirstCrane])
    ;   true
    ),

    fetch_active_staff(Token, StaffMembers),
    length(StaffMembers, StaffCount),
    format(user_error, '[OPGEN] Found ~w active staff members~n', [StaffCount]),
    % Debug: show first staff member structure
    (   StaffMembers = [FirstStaff|_]
    ->  format(user_error, '[OPGEN] First staff member: ~w~n', [FirstStaff])
    ;   true
    ),
    
    % Determine Day of Week for resource availability check
    parse_date_string(Date, Year, Month, Day),
    day_of_the_week(date(Year, Month, Day), DayOfWeekVal),
    day_name(DayOfWeekVal, DayName),
    format(user_error, '[OPGEN] Date ~w is a ~w~n', [Date, DayName]),

    % Generate operation plans for each notification (fetching their manifests and assigning resources)
    maplist(generate_plan_for_notification(Date, DayName, Token, Cranes, StaffMembers, SafeAuthor, SafeAuthorId, SafeAuthorEmail, SafeAlgorithm), Notifications, Plans),
    
    % Calculate computation time
    get_time(End),
    ComputationTime is End - Now,
    
    Result = _{
        status: "ok",
        algorithm: SafeAlgorithm,
        date: Date,
        plans: Plans,
        notificationsProcessed: NotifCount,
        computationTime: ComputationTime
    }.

% Helper to convert day of week integer to string name matching C# DTO
day_name(1, "Monday").
day_name(2, "Tuesday").
day_name(3, "Wednesday").
day_name(4, "Thursday").
day_name(5, "Friday").
day_name(6, "Saturday").
day_name(7, "Sunday").

parse_date_string(DateStr, Year, Month, Day) :-
    split_string(DateStr, "-", "", [YStr, MStr, DStr]),
    number_string(Year, YStr),
    number_string(Month, MStr),
    number_string(Day, DStr).

% ============================================
% Fetch Data from C# Backend
% ============================================

% fetch_notifications_for_date(+Date, +Token, -Notifications)
fetch_notifications_for_date(Date, Token, Notifications) :-
    csharp_backend_base(Base),
    format(atom(URL), '~w/Notification?startDate=~w&endDate=~w&status=2', [Base, Date, Date]),
    format(user_error, '[OPGEN] Fetching notifications from: ~w~n', [URL]),
    make_http_request(URL, Token, Response),
    (is_list(Response) -> Notifications = Response ; Notifications = []).

% fetch_active_cranes(+Token, -Cranes)
fetch_active_cranes(Token, Cranes) :-
    csharp_backend_base(Base),
    format(atom(URL), '~w/PhysicalResource?type=STS_CRANE&status=ACTIVE', [Base]),
    format(user_error, '[OPGEN] Fetching cranes from: ~w~n', [URL]),
    make_http_request(URL, Token, Response),
    (is_list(Response) -> Cranes = Response ; Cranes = []).

% fetch_active_staff(+Token, -StaffMembers)
fetch_active_staff(Token, StaffMembers) :-
    csharp_backend_base(Base),
    format(atom(URL), '~w/StaffMember?status=Available', [Base]),
    format(user_error, '[OPGEN] Fetching staff from: ~w~n', [URL]),
    make_http_request(URL, Token, Response),
    (is_list(Response) -> StaffMembers = Response ; StaffMembers = []).

% fetch_manifests_for_notification(+NotificationId, +Token, -Manifests)
fetch_manifests_for_notification(NotificationId, Token, Manifests) :-
    csharp_backend_base(Base),
    format(atom(URL), '~w/Manifest/notification/~w', [Base, NotificationId]),
    make_http_request(URL, Token, Response),
    (is_list(Response) -> Manifests = Response ; Manifests = []).

% ============================================
% HTTP Request Helper
% ============================================

make_http_request(URL, Token, Response) :-
    (   Token \= ''
    ->  atom_concat('Bearer ', Token, AuthHeader),
        Headers = [request_header('Authorization' = AuthHeader), request_header('Accept' = 'application/json')]
    ;   Headers = [request_header('Accept' = 'application/json')]
    ),
    catch(
        (http_open(URL, Stream, [cert_verify_hook(cert_accept_any) | Headers]),
         json_read_dict(Stream, Response),
         close(Stream)),
        Error,
        (format(user_error, '[OPGEN] HTTP Error fetching ~w: ~w~n', [URL, Error]), Response = [])
    ).

% ============================================
% Generate Plan for Single Notification
% ============================================

% generate_plan_for_notification(+Date, +DayName, +Token, +Cranes, +Staff, +Author, +AuthorId, +AuthorEmail, +Algorithm, +Notification, -Plan)
generate_plan_for_notification(Date, DayName, Token, Cranes, Staff, Author, AuthorId, AuthorEmail, Algorithm, Notification, Plan) :-
    (get_dict(id, Notification, NotifId) -> true ; NotifId = "UNKNOWN"),
    
    format(user_error, '[OPGEN] Processing ~w~n', [NotifId]),
    
    fetch_manifests_for_notification(NotifId, Token, Manifests),
    
    (   Manifests \= []
    ->  extract_operations_from_manifests(Date, DayName, Manifests, Cranes, Staff, Operations)
    ;   generate_default_operations(Date, NotifId, Operations)
    ),
    
    Plan = _{
        notificationId: NotifId,
        operations: Operations,
        metadata: _{
            author: Author,
            authorId: AuthorId,
            authorEmail: AuthorEmail,
            algorithmUsed: Algorithm
        }
    }.

% ============================================
% Extract Operations from Manifests and Assign Resources
% ============================================

extract_operations_from_manifests(Date, DayName, Manifests, Cranes, Staff, Operations) :-
    extract_all_operations(Date, DayName, Manifests, Cranes, Staff, 1, Operations).

extract_all_operations(_, _, [], _, _, _, []).
extract_all_operations(Date, DayName, [Manifest|Rest], Cranes, Staff, SeqStart, AllOps) :-
    (get_dict(operationType, Manifest, OpTypeNum) -> 
        (OpTypeNum == 0 -> OpType = "LOADING" ; OpType = "UNLOADING") 
    ; OpType = "UNLOADING"),
    
    (get_dict(manifestEntries, Manifest, Entries), is_list(Entries) -> true ; Entries = []),
    
    create_operations_from_entries(Date, DayName, Entries, OpType, Cranes, Staff, SeqStart, Ops, NextSeq),
    extract_all_operations(Date, DayName, Rest, Cranes, Staff, NextSeq, RestOps),
    append(Ops, RestOps, AllOps).

% ============================================
% Create Operations and Assign Resources
% ============================================

create_operations_from_entries(_, _, [], _, _, _, Seq, [], Seq).
create_operations_from_entries(Date, DayName, [Entry|Rest], Type, Cranes, Staff, Seq, [Op|RestOps], FinalSeq) :-
    % Extract container ISO
    (get_dict(containerISO, Entry, ISO) -> true ; get_dict(containerIso, Entry, ISO) -> true ; format(atom(ISO), "CONT~w", [Seq])),
    
    % --- TIME CALCULATION (Same strict logic as before) ---
    BaseHour is 6,
    OperationDuration is 5, % minutes
    StartMinutes is (Seq - 1) * OperationDuration,
    StartTotalMinutes is BaseHour * 60 + StartMinutes,
    StartCapped is min(StartTotalMinutes, 1430),
    StartHour is StartCapped // 60,
    StartMin is StartCapped mod 60,
    
    EndMinutes is Seq * OperationDuration,
    EndTotalMinutes is BaseHour * 60 + EndMinutes,
    EndCapped is min(EndTotalMinutes, 1435),
    EndHour is EndCapped // 60,
    EndMin is EndCapped mod 60,
    
    format(atom(StartTime), "~wT~|~`0t~d~2+:~|~`0t~d~2+:00.000Z", [Date, StartHour, StartMin]),
    format(atom(EndTime), "~wT~|~`0t~d~2+:~|~`0t~d~2+:00.000Z", [Date, EndHour, EndMin]),
    
    % --- RESOURCE ASSIGNMENT ---
    % Find first available crane
    format(user_error, '[OPGEN] Looking for available crane for op ~w (Day: ~w, Time: ~w:~w - ~w:~w)~n', [Seq, DayName, StartHour, StartMin, EndHour, EndMin]),
    (   find_available_crane(Cranes, DayName, StartHour, StartMin, EndHour, EndMin, CraneCode)
    ->  AssignedCrane = CraneCode
    ;   AssignedCrane = null
    ),
    format(user_error, '[OPGEN] Assigned crane: ~w~n', [AssignedCrane]),
    
    % Find available staff (up to 3)
    (   find_available_staff_list(Staff, DayName, StartHour, StartMin, EndHour, EndMin, 3, AssignedStaff)
    ->  true
    ;   AssignedStaff = []
    ),
    format(user_error, '[OPGEN] Assigned staff: ~w~n', [AssignedStaff]),
    
    Op = _{
        type: Type,
        containerIso: ISO,
        sequenceNumber: Seq,
        startTime: StartTime,
        endTime: EndTime,
        status: "TO_START_NO_DELAY",
        assignedCrane: AssignedCrane,
        assignedStaff: AssignedStaff
    },
    
    NextSeq is Seq + 1,
    create_operations_from_entries(Date, DayName, Rest, Type, Cranes, Staff, NextSeq, RestOps, FinalSeq).

% ============================================
% Resource Availability Logic
% ============================================

% Check if a resource is available at a given time on a given day
% If no operationalWindows defined, assume available (fallback)
is_available_at_time(Resource, DayName, StartH, StartM, EndH, EndM) :-
    (   get_dict(operationalWindows, Resource, Windows), is_list(Windows), Windows \= []
    ->  % Has operational windows - check if available
        member(Window, Windows),
        get_dict(day, Window, WinDay),
        WinDay == DayName,
        
        % Parse window times "HH:MM"
        get_dict(startTime, Window, WinStartStr),
        get_dict(endTime, Window, WinEndStr),
        
        split_string(WinStartStr, ":", "", [WinSHStr, WinSMStr|_]),
        split_string(WinEndStr, ":", "", [WinEHStr, WinEMStr|_]),
        number_string(WinSH, WinSHStr),
        number_string(WinSM, WinSMStr),
        number_string(WinEH, WinEHStr),
        number_string(WinEM, WinEMStr),
        
        % Convert all to minutes from midnight
        OpStartMins is StartH * 60 + StartM,
        OpEndMins is EndH * 60 + EndM,
        WinStartMins is WinSH * 60 + WinSM,
        WinEndMins is WinEH * 60 + WinEM,
        
        % Check if operation fits entirely within window
        OpStartMins >= WinStartMins,
        OpEndMins =< WinEndMins
    ;   % No operational windows defined - assume always available
        true
    ).

find_available_crane([], _, _, _, _, _, null).
find_available_crane([Crane|Rest], DayName, SH, SM, EH, EM, Code) :-
    (   is_available_at_time(Crane, DayName, SH, SM, EH, EM)
    ->  get_dict(code, Crane, Code)
    ;   find_available_crane(Rest, DayName, SH, SM, EH, EM, Code)
    ).

% Find N available staff members
find_available_staff_list(_, _, _, _, _, _, 0, []) :- !.
find_available_staff_list([], _, _, _, _, _, _, []).
find_available_staff_list([Staff|Rest], DayName, SH, SM, EH, EM, N, [Id|RestIds]) :-
    N > 0,
    is_available_at_time(Staff, DayName, SH, SM, EH, EM),
    !,
    get_dict(mecanographicNumber, Staff, Id),
    N1 is N - 1,
    find_available_staff_list(Rest, DayName, SH, SM, EH, EM, N1, RestIds).
find_available_staff_list([_|Rest], DayName, SH, SM, EH, EM, N, Ids) :-
    find_available_staff_list(Rest, DayName, SH, SM, EH, EM, N, Ids).

% ============================================
% Default Operations (Backup)
% ============================================
generate_default_operations(Date, NotifId, Operations) :-
    format(user_error, '[OPGEN] No manifests - using defaults for ~w~n', [NotifId]),
    Operations = []. % Empty fallback for simplicity
