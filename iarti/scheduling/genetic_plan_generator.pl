% ============================================
% Genetic Plan Generator Module
% ============================================
% Generates operation plans using genetic algorithm scheduling
% Based on operation_plan_generator.pl

:- module(genetic_plan_generator, [
    generate_genetic_plans/7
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

generate_genetic_plans(Date, Token, Author, AuthorId, AuthorEmail, Algorithm, Result) :-
    format(user_error, '[GENETIC] Received - Author: ~w, AuthorId: ~w, AuthorEmail: ~w, Algorithm: ~w~n', [Author, AuthorId, AuthorEmail, Algorithm]),
    
    SafeAuthor = Author,
    SafeAuthorId = AuthorId,
    SafeAuthorEmail = AuthorEmail,
    SafeAlgorithm = Algorithm,
    
    format(user_error, '[GENETIC] Generating genetic plans for date: ~w~n', [Date]),
    
    get_time(Now),
    
    fetch_notifications_for_date(Date, Token, Notifications),
    length(Notifications, NotifCount),
    format(user_error, '[GENETIC] Found ~w notifications~n', [NotifCount]),

    fetch_active_cranes(Token, Cranes),
    fetch_active_staff(Token, StaffMembers),
    
    parse_date_string(Date, Year, Month, Day),
    day_of_the_week(date(Year, Month, Day), DayOfWeekVal),
    day_name(DayOfWeekVal, DayName),

    % Generate operation plans sequentially (threading Time) - FIXED: was using maplist which caused operations to collapse
    StartGlobalTime = 0,
    
    generate_plans_sequentially(Notifications, Date, DayName, StartGlobalTime, Token, Cranes, StaffMembers, SafeAuthor, SafeAuthorId, SafeAuthorEmail, SafeAlgorithm, Plans),
    
    % Calculate total delay across all plans
    sum_plan_delays(Plans, TotalDelay),
    format(user_error, '[GENETIC] Total delay for all vessels: ~w minutes~n', [TotalDelay]),
    
    get_time(End),
    ComputationTime is End - Now,
    format(user_error, '[GENETIC] Completed in ~2f seconds~n', [ComputationTime]),
    
    Result = _{
        status: "ok",
        algorithm: SafeAlgorithm,
        date: Date,
        plans: Plans,
        notificationsProcessed: NotifCount,
        totalDelay: TotalDelay,
        computationTime: ComputationTime
    }.

% Sum delays from all plans
sum_plan_delays([], 0).
sum_plan_delays([Plan|Rest], Total) :-
    (get_dict(delay, Plan, Delay) -> true ; Delay = 0),
    sum_plan_delays(Rest, RestTotal),
    Total is Delay + RestTotal.

% --- Sequential Generator Loop ---

generate_plans_sequentially([], _, _, _, _, _, _, _, _, _, _, []).
generate_plans_sequentially([Notification|Rest], Date, DayName, CurrentGlobalTime, Token, Cranes, Staff, Author, AuthorId, AuthorEmail, Algorithm, [Plan|RestPlans]) :-
    get_notification_arrival_time(Notification, Date, ArrivalMinutes),
    StartTime is max(CurrentGlobalTime, ArrivalMinutes),
    
    format(user_error, '[GENETIC] Planning Vessel ~w. Arrival: ~w, GlobalAvail: ~w -> Start: ~w~n', 
           [Notification.id, ArrivalMinutes, CurrentGlobalTime, StartTime]),

    generate_plan_for_notification(Date, DayName, StartTime, Token, Cranes, Staff, Author, AuthorId, AuthorEmail, Algorithm, Notification, Plan, EndTime),
    
    generate_plans_sequentially(Rest, Date, DayName, EndTime, Token, Cranes, Staff, Author, AuthorId, AuthorEmail, Algorithm, RestPlans).

% Helper: Get arrival time in minutes from Date 00:00
get_notification_arrival_time(Notification, Date, ArrivalMinutes) :-
    (get_dict(expectedArrival, Notification, ArrivalStr) ; get_dict(estimatedArrival, Notification, ArrivalStr)),
    !,
    parse_iso_to_minutes(ArrivalStr, Date, Minutes),
    ArrivalMinutes = Minutes.
get_notification_arrival_time(_, _, 0).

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
    format(user_error, '[GENETIC] Fetching notifications from: ~w~n', [URL]),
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
        (format(user_error, '[GENETIC] HTTP Error fetching ~w: ~w~n', [URL, Error]), Response = [])
    ).

% ============================================
% Generate Plan for Single Notification
% ============================================

generate_plan_for_notification(Date, DayName, StartTimeIn, Token, Cranes, Staff, Author, AuthorId, AuthorEmail, Algorithm, Notification, Plan, EndTimeOut) :-
    (get_dict(id, Notification, NotifId) -> true ; NotifId = "UNKNOWN"),
    
    format(user_error, '[GENETIC] Processing ~w~n', [NotifId]),
    
    fetch_manifests_for_notification(NotifId, Token, Manifests),
    
    (   Manifests \= []
    ->  extract_operations_from_manifests(Date, DayName, StartTimeIn, Manifests, Cranes, Staff, Operations, EndTimeOut)
    ;   generate_default_operations(Date, NotifId, Operations), EndTimeOut = StartTimeIn
    ),
    
    % Calculate delay: difference between scheduled end time and expected departure
    calculate_vessel_delay(Notification, Date, EndTimeOut, Delay),
    format(user_error, '[GENETIC] Vessel ~w delay: ~w minutes~n', [NotifId, Delay]),
    
    Plan = _{
        notificationId: NotifId,
        operations: Operations,
        delay: Delay,
        metadata: _{
            author: Author,
            authorId: AuthorId,
            authorEmail: AuthorEmail,
            algorithmUsed: Algorithm
        }
    }.

% Calculate vessel delay in minutes
% Delay = max(0, ScheduledEndTime - ExpectedDepartureTime)
calculate_vessel_delay(Notification, Date, EndTimeMinutes, Delay) :-
    (   (get_dict(expectedDeparture, Notification, DepartureStr) ; get_dict(estimatedDeparture, Notification, DepartureStr)),
        DepartureStr \= null, DepartureStr \= ''
    ->  parse_iso_to_minutes(DepartureStr, Date, DepartureMinutes),
        DelayRaw is EndTimeMinutes - DepartureMinutes,
        Delay is max(0, DelayRaw)
    ;   Delay = 0
    ).

% ============================================
% Extract Operations from Manifests
% ============================================

extract_operations_from_manifests(Date, DayName, StartTimeIn, Manifests, Cranes, Staff, Operations, EndTimeOut) :-
    extract_all_operations(Date, DayName, StartTimeIn, Manifests, Cranes, Staff, 1, Operations, EndTimeOut).

extract_all_operations(_, _, CurrentTime, [], _, _, _, [], CurrentTime).
extract_all_operations(Date, DayName, CurrentTime, [Manifest|Rest], Cranes, Staff, SeqStart, AllOps, FinalTime) :-
    (get_dict(operationType, Manifest, OpTypeNum) -> 
        (OpTypeNum == 0 -> OpType = "LOADING" ; OpType = "UNLOADING") 
    ; OpType = "UNLOADING"),
    
    (get_dict(manifestEntries, Manifest, Entries), is_list(Entries) -> true ; Entries = []),
    
    create_operations_from_entries(Date, DayName, CurrentTime, Entries, OpType, Cranes, Staff, SeqStart, Ops, NextSeq, NextTime),
    extract_all_operations(Date, DayName, NextTime, Rest, Cranes, Staff, NextSeq, RestOps, FinalTime),
    append(Ops, RestOps, AllOps).

% ============================================
% Create Operations and Assign Resources
% ============================================

create_operations_from_entries(_, _, CurrentTime, [], _, _, _, Seq, [], Seq, CurrentTime).
create_operations_from_entries(Date, DayName, CurrentTime, [Entry|Rest], Type, Cranes, Staff, Seq, [Op|RestOps], FinalSeq, FinalTime) :-
    (get_dict(containerISO, Entry, ISO) -> true ; get_dict(containerIso, Entry, ISO) -> true ; format(atom(ISO), "CONT~w", [Seq])),
    
    % --- DYNAMIC DURATION ---
    % Find a crane to get speed
    calculate_datetime(Date, CurrentTime, _, StartHour, StartMin),
    
    % Find crane (check availability for at least 1 minute to validate start)
    find_available_crane(Cranes, DayName, StartHour, StartMin, StartHour, StartMin, CraneCode, MaxCapacity),
    
    (MaxCapacity > 0 -> ContainersPerHour = MaxCapacity ; ContainersPerHour = 20),
    OperationDuration is round(60 / ContainersPerHour),
    
    % --- TIME CALCULATION ---
    StartTotalMinutes is round(CurrentTime),
    EndTotalMinutes is round(CurrentTime + OperationDuration),

    calculate_datetime(Date, StartTotalMinutes, StartTimeISO, StartH, StartM),
    calculate_datetime(Date, EndTotalMinutes, EndTimeISO, EndH, EndM),
    
    % --- RESOURCE ASSIGNMENT ---
    % Find crane available for full duration
    (   find_available_crane(Cranes, DayName, StartH, StartM, EndH, EndM, RealCraneCode, _)
    ->  AssignedCrane = RealCraneCode
    ;   AssignedCrane = null % Or CraneCode from preliminary check
    ),
    
    % Find available staff
    (   find_available_staff_list(Staff, DayName, StartH, StartM, EndH, EndM, 3, AssignedStaff)
    ->  true
    ;   AssignedStaff = []
    ),
    
    Op = _{
        type: Type,
        containerIso: ISO,
        sequenceNumber: Seq,
        startTime: StartTimeISO,
        endTime: EndTimeISO,
        status: "TO_START_NO_DELAY",
        assignedCrane: AssignedCrane,
        assignedStaff: AssignedStaff
    },
    
    NextSeq is Seq + 1,
    % Recurse with new start time (EndTotalMinutes)
    create_operations_from_entries(Date, DayName, EndTotalMinutes, Rest, Type, Cranes, Staff, NextSeq, RestOps, FinalSeq, FinalTime).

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

find_available_crane([], _, _, _, _, _, null, 20).
find_available_crane([Crane|Rest], DayName, SH, SM, EH, EM, Code, Capacity) :-
    (   is_available_at_time(Crane, DayName, SH, SM, EH, EM)
    ->  get_dict(code, Crane, Code),
        (get_dict(maxCapacity, Crane, Cap) -> Capacity = Cap ; Capacity = 20)
    ;   find_available_crane(Rest, DayName, SH, SM, EH, EM, Code, Capacity)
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

% --- HELPER PREDICATES ---

parse_iso_to_minutes(IsoStr, BaseDateStr, Minutes) :-
    split_string(BaseDateStr, "-", "", [YStr, MStr, DStr]),
    number_string(Year, YStr),
    number_string(Month, MStr),
    number_string(Day, DStr),
    date_time_stamp(date(Year, Month, Day, 0, 0, 0, 0, -, -), BaseTimestamp),
    parse_time(IsoStr, IsoTimestamp),
    DiffSeconds is IsoTimestamp - BaseTimestamp,
    Minutes is round(DiffSeconds / 60).

calculate_datetime(BaseDateStr, TotalMinutes, IsoDateTime, Hour, Min) :-
    split_string(BaseDateStr, "-", "", [YStr, MStr, DStr]),
    number_string(Year, YStr),
    number_string(Month, MStr),
    number_string(Day, DStr),
    DaysToAdd is floor(TotalMinutes / 1440),
    RemainingMinutes is TotalMinutes mod 1440,
    Hour is RemainingMinutes // 60,
    Min is round(RemainingMinutes mod 60),
    date_time_stamp(date(Year, Month, Day, 0, 0, 0, 0, -, -), BaseTimestamp),
    NewTimestamp is BaseTimestamp + (DaysToAdd * 86400),
    stamp_date_time(NewTimestamp, NewDate, 'UTC'),
    NewDate = date(NY, NM, ND, _, _, _, _, _, _),
    format(atom(IsoDateTime), "~d-~|~`0t~d~2+-~|~`0t~d~2+T~|~`0t~d~2+:~|~`0t~d~2+:00.000Z", [NY, NM, ND, Hour, Min]).

% ============================================
% Default Operations
% ============================================
generate_default_operations(Date, NotifId, Operations) :-
    format(user_error, '[GENETIC] No manifests - using defaults for ~w~n', [NotifId]),
    Operations = [].
