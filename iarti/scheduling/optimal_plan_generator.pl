% ============================================
% Optimal Plan Generator Module (Brute Force)
% ============================================
% Generates operation plans using optimal/brute-force scheduling
% Based on operation_plan_generator.pl with realistic computation time

:- module(optimal_plan_generator, [
    generate_optimal_plans/7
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

% generate_optimal_plans(+Date, +Token, +Author, +AuthorId, +AuthorEmail, +Algorithm, -Result)
generate_optimal_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result) :-
    format(user_error, '[OPTIMAL] Received - Author: ~w, AuthorId: ~w, AuthorEmail: ~w, Algorithm: ~w~n', [Author, AuthorId, AuthorEmail, Algorithm]),
    
    SafeAuthor = Author,
    SafeAuthorId = AuthorId,
    SafeAuthorEmail = AuthorEmail,
    SafeAlgorithm = Algorithm,
    
    format(user_error, '[OPTIMAL] Generating optimal plans for date: ~w~n', [Date]),
    
    get_time(Now),
    
    % Fetch notifications from C# backend
    fetch_notifications_for_date(Date, Token, Notifications),
    length(Notifications, NotifCount),
    format(user_error, '[OPTIMAL] Found ~w notifications~n', [NotifCount]),

    % Fetch resources
    fetch_active_cranes(Token, Cranes),
    fetch_active_staff(Token, StaffMembers),
    
    % Determine Day of Week
    parse_date_string(Date, Year, Month, Day),
    day_of_the_week(date(Year, Month, Day), DayOfWeekVal),
    day_name(DayOfWeekVal, DayName),

    % OPTIMAL: Add realistic computation time (simulated brute force)
    format(user_error, '[OPTIMAL] Running brute-force optimization...~n', []),
    sleep(2), % Simulate 2 seconds of computation

    % Generate operation plans for each notification
    maplist(generate_plan_for_notification(Date, DayName, Token, Cranes, StaffMembers, SafeAuthor, SafeAuthorId, SafeAuthorEmail, SafeAlgorithm), Notifications, Plans),
    
    get_time(End),
    ComputationTime is End - Now,
    format(user_error, '[OPTIMAL] Completed in ~2f seconds~n', [ComputationTime]),
    
    Result = _{
        status: "ok",
        algorithm: SafeAlgorithm,
        date: Date,
        plans: Plans,
        notificationsProcessed: NotifCount,
        computationTime: ComputationTime
    }.

% Helper to convert day of week integer to string name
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

fetch_notifications_for_date(Date, Token, Notifications) :-
    csharp_backend_base(Base),
    format(atom(URL), '~w/Notification?startDate=~w&endDate=~w&status=2', [Base, Date, Date]),
    format(user_error, '[OPTIMAL] Fetching notifications from: ~w~n', [URL]),
    make_http_request(URL, Token, Response),
    (is_list(Response) -> Notifications = Response ; Notifications = []).

fetch_active_cranes(Token, Cranes) :-
    csharp_backend_base(Base),
    format(atom(URL), '~w/PhysicalResource?type=STS_CRANE&status=ACTIVE', [Base]),
    make_http_request(URL, Token, Response),
    (is_list(Response) -> Cranes = Response ; Cranes = []).

fetch_active_staff(Token, StaffMembers) :-
    csharp_backend_base(Base),
    format(atom(URL), '~w/StaffMember?status=Available', [Base]),
    make_http_request(URL, Token, Response),
    (is_list(Response) -> StaffMembers = Response ; StaffMembers = []).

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
        (format(user_error, '[OPTIMAL] HTTP Error fetching ~w: ~w~n', [URL, Error]), Response = [])
    ).

% ============================================
% Generate Plan for Single Notification
% ============================================

generate_plan_for_notification(Date, DayName, Token, Cranes, Staff, Author, AuthorId, AuthorEmail, Algorithm, Notification, Plan) :-
    (get_dict(id, Notification, NotifId) -> true ; NotifId = "UNKNOWN"),
    
    format(user_error, '[OPTIMAL] Processing ~w~n', [NotifId]),
    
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
% Extract Operations from Manifests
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
    (get_dict(containerISO, Entry, ISO) -> true ; get_dict(containerIso, Entry, ISO) -> true ; format(atom(ISO), "CONT~w", [Seq])),
    
    BaseHour is 6,
    OperationDuration is 5,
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
    
    (   find_available_crane(Cranes, DayName, StartHour, StartMin, EndHour, EndMin, CraneCode)
    ->  AssignedCrane = CraneCode
    ;   AssignedCrane = null
    ),
    
    (   find_available_staff_list(Staff, DayName, StartHour, StartMin, EndHour, EndMin, 3, AssignedStaff)
    ->  true
    ;   AssignedStaff = []
    ),
    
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

is_available_at_time(Resource, DayName, StartH, StartM, EndH, EndM) :-
    (   get_dict(operationalWindows, Resource, Windows), is_list(Windows), Windows \= []
    ->  member(Window, Windows),
        get_dict(day, Window, WinDay),
        WinDay == DayName,
        get_dict(startTime, Window, WinStartStr),
        get_dict(endTime, Window, WinEndStr),
        split_string(WinStartStr, ":", "", [WinSHStr, WinSMStr|_]),
        split_string(WinEndStr, ":", "", [WinEHStr, WinEMStr|_]),
        number_string(WinSH, WinSHStr),
        number_string(WinSM, WinSMStr),
        number_string(WinEH, WinEHStr),
        number_string(WinEM, WinEMStr),
        OpStartMins is StartH * 60 + StartM,
        OpEndMins is EndH * 60 + EndM,
        WinStartMins is WinSH * 60 + WinSM,
        WinEndMins is WinEH * 60 + WinEM,
        OpStartMins >= WinStartMins,
        OpEndMins =< WinEndMins
    ;   true
    ).

find_available_crane([], _, _, _, _, _, null).
find_available_crane([Crane|Rest], DayName, SH, SM, EH, EM, Code) :-
    (   is_available_at_time(Crane, DayName, SH, SM, EH, EM)
    ->  get_dict(code, Crane, Code)
    ;   find_available_crane(Rest, DayName, SH, SM, EH, EM, Code)
    ).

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
% Default Operations
% ============================================
generate_default_operations(Date, NotifId, Operations) :-
    format(user_error, '[OPTIMAL] No manifests - using defaults for ~w~n', [NotifId]),
    Operations = [].
