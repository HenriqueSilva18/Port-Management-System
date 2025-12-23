:- module(optimal_scheduler, [
    generate_schedule/2
]).

:- use_module(library(lists)).
% The line ':- use_module(library(date_time)).' has been removed as per your request.

% ============================================
% Main Scheduling Predicate
% ============================================

% generate_schedule(+AggregatedData, -Schedule)
%
% Main predicate to generate a schedule using a heuristic approach.
%
% @param AggregatedData A dictionary containing all the necessary data
%                       (notifications, cranes, staff, etc.).
% @param Schedule A list of scheduled tasks, or an error term if infeasible.
generate_schedule(AggregatedData, Schedule) :-
    % 1. Transform the aggregated data into a list of tasks to be scheduled.
    prepare_tasks(AggregatedData, Tasks),
    length(Tasks, NumTasks),
    format(user_error, '[DEBUG] generate_schedule: After prepare_tasks, have ~w tasks~n', [NumTasks]),
    
    % 2. Sort tasks by a heuristic (earliest desired departure time).
    sort_tasks(Tasks, SortedTasks),
    length(SortedTasks, NumSorted),
    format(user_error, '[DEBUG] generate_schedule: After sort_tasks, have ~w tasks~n', [NumSorted]),
    
    % 3. Prepare the initial state of resources (docks, cranes, staff availability).
    prepare_resources(AggregatedData, InitialResources),
    
    % 4. Iteratively schedule each task.
    schedule_tasks(SortedTasks, InitialResources, [], ReversedSchedule),
    length(ReversedSchedule, NumRaw),
    format(user_error, '[DEBUG] generate_schedule: After schedule_tasks, have ~w tasks~n', [NumRaw]),
    
    % 5. Reverse the schedule to get chronological order (since we accumulated in reverse)
    reverse(ReversedSchedule, RawSchedule),
    
    % 6. Format the schedule with ISO datetime strings
    format_schedule(RawSchedule, Schedule),
    length(Schedule, NumFinal),
    format(user_error, '[DEBUG] generate_schedule: After format_schedule, have ~w tasks~n', [NumFinal]).

% ============================================
% Schedule Formatting
% ============================================

% format_schedule(+RawSchedule, -FormattedSchedule)
%
% Converts the schedule with epoch seconds to ISO datetime strings.
format_schedule(RawSchedule, FormattedSchedule) :-
    maplist(format_schedule_item, RawSchedule, FormattedSchedule).

% format_schedule_item(+RawItem, -FormattedItem)
%
% Formats a single schedule item, converting time fields to ISO strings.
format_schedule_item(RawItem, FormattedItem) :-
    format_seconds_to_iso(RawItem.expectedArrival, ArrivalISO),
    format_seconds_to_iso(RawItem.desiredDeparture, DepartureISO),
    format_seconds_to_iso(RawItem.scheduledStart, StartISO),
    format_seconds_to_iso(RawItem.scheduledEnd, EndISO),
    FormattedItem = _{
        vesselIMO: RawItem.vesselIMO,
        notificationId: RawItem.notificationId,
        manifestId: RawItem.manifestId,
        operationType: RawItem.operationType,
        duration: RawItem.duration,
        expectedArrival: ArrivalISO,
        desiredDeparture: DepartureISO,
        scheduledStart: StartISO,
        scheduledEnd: EndISO,
        preferredDock: RawItem.preferredDock,
        assignedCrane: RawItem.assignedCrane,
        assignedStaff: RawItem.assignedStaff
    }.

% ============================================
% Task Preparation
% ============================================

% prepare_tasks(+AggregatedData, -Tasks)
%
% Converts the raw aggregated data into a list of tasks.
% Each task represents a single loading/unloading operation for a vessel.
prepare_tasks(AggregatedData, Tasks) :-
    % Support both 'notifications' and 'approvedVessels' keys for backwards compatibility
    (   get_dict(notifications, AggregatedData, Vessels)
    ->  true
    ;   get_dict(approvedVessels, AggregatedData, Vessels)
    ->  true
    ;   Vessels = []
    ),
    
    % Debug: Print the number of vessels
    length(Vessels, NumVessels),
    format(user_error, '[DEBUG] prepare_tasks: ~w vessels~n', [NumVessels]),
    
    findall(Task, 
            (   member(Vessel, Vessels),
                
                % Check which data format we have
                (   get_dict(containersUnload, Vessel, _)
                ->  % Old format with containersUnload/containersLoad
                    (   Vessel.containersUnload > 0
                    ->  OperationType = 1, % Unload
                        ContainerCount = Vessel.containersUnload,
                        create_task(Vessel, OperationType, ContainerCount, Task)
                    ;   fail
                    )
                ;   get_dict(cargoVolume, Vessel, CargoVol)
                ->  % New format with cargoVolume and cargoType
                    CargoVol > 0,
                    (   get_dict(cargoType, Vessel, CargoType)
                    ->  OperationType = CargoType  % 1=Unload, 2=Load
                    ;   OperationType = 1  % Default to Unload
                    ),
                    ContainerCount = CargoVol,
                    create_task(Vessel, OperationType, ContainerCount, Task)
                ;   fail
                )
            ;   member(Vessel, Vessels),
                % Load task for old format
                get_dict(containersLoad, Vessel, LoadCount),
                LoadCount > 0,
                OperationType = 2, % Load
                ContainerCount = LoadCount,
                create_task(Vessel, OperationType, ContainerCount, Task)
            ),
            Tasks),
    
    % Debug: Print the number of tasks created
    length(Tasks, NumTasks),
    format(user_error, '[DEBUG] prepare_tasks: Created ~w tasks~n', [NumTasks]).

create_task(Vessel, OperationType, ContainerCount, Task) :-
    % Estimate duration: 30 containers per hour, rounded to nearest hour
    RoundedHours is round(ContainerCount / 30),
    (RoundedHours < 1, ContainerCount > 0 -> DurationMinutes = 60 ; DurationMinutes is RoundedHours * 60),
    
    % Parse date/time strings - support both 'expectedArrival' and 'hoursArrival'
    (   (get_dict(expectedArrival, Vessel, ArrivalStr), parse_iso_datetime(ArrivalStr, ArrivalTime))
    ->  true
    ;   (get_dict(hoursArrival, Vessel, ArrivalStr2), parse_iso_datetime(ArrivalStr2, ArrivalTime))
    ->  true
    ;   ArrivalTime = 0
    ),
    (   (get_dict(expectedDeparture, Vessel, DepartureStr), parse_iso_datetime(DepartureStr, DepartureTime))
    ->  true
    ;   DepartureTime = 0
    ),

    % Generate a pseudo-manifest ID since we don't have one
    format(atom(ManifestId), '~w-~w', [Vessel.vesselIMO, OperationType]),

    Task = _{
        vesselIMO: Vessel.vesselIMO,
        notificationId: Vessel.vesselIMO, % Use IMO as notification ID proxy
        manifestId: ManifestId,
        operationType: OperationType,
        duration: DurationMinutes,
        expectedArrival: ArrivalTime,
        desiredDeparture: DepartureTime,
        preferredDock: Vessel.assignedDock
    }.

% ============================================
% Scheduling Heuristic - Task Sorting
% ============================================

% sort_tasks(+Tasks, -SortedTasks)
%
% Sorts the tasks based on the chosen heuristic (earliest desired departure).
sort_tasks(Tasks, SortedTasks) :-
    predsort(compare_tasks_by_departure, Tasks, SortedTasks).

% compare_tasks_by_departure(?Result, +Task1, +Task2)
%
% Comparison predicate for sorting tasks by desired departure time.
% If departure times are equal, compare by manifestId to ensure uniqueness.
compare_tasks_by_departure(Result, Task1, Task2) :-
    Dep1 = Task1.desiredDeparture,
    Dep2 = Task2.desiredDeparture,
    (   Dep1 = Dep2
    ->  % If departure times are equal, compare by manifestId to maintain all tasks
        compare(Result, Task1.manifestId, Task2.manifestId)
    ;   compare(Result, Dep1, Dep2)
    ).

% ============================================
% Resource Preparation
% ============================================

% prepare_resources(+AggregatedData, -Resources)
%
% Initializes the resource availability state.
% This will include docks, cranes, and staff, with their operational windows.
prepare_resources(AggregatedData, Resources) :-
    % Support both 'cranes' and 'availableCranes' keys
    (   get_dict(cranes, AggregatedData, Cranes)
    ->  true
    ;   get_dict(availableCranes, AggregatedData, Cranes)
    ->  true
    ;   Cranes = []
    ),
    
    % Support both 'staff' and 'availableStaff' keys
    (   get_dict(staff, AggregatedData, Staff)
    ->  true
    ;   get_dict(availableStaff, AggregatedData, Staff)
    ->  true
    ;   Staff = []
    ),
    
    % For now, assume all docks are available. We'll need to extract actual dock IDs.
    % This is a placeholder for a more sophisticated dock management.
    Docks = [_{id: 'DCK0000001'}, _{id: 'DCK0000002'}, _{id: 'DCK0000003'}], % Example docks
    
    Resources = _{
        docks: Docks,
        cranes: Cranes, 
        staff: Staff   
    }.

% ============================================
% Iterative Scheduling Logic
% ============================================

% schedule_tasks(+TasksToSchedule, +CurrentResources, +AccumulatedSchedule, -FinalSchedule)
%
% Recursively schedules each task from the sorted list.
schedule_tasks([], _Resources, FinalSchedule, FinalSchedule) :-
    length(FinalSchedule, Len),
    format(user_error, '[DEBUG] schedule_tasks: Base case reached with ~w tasks~n', [Len]).
schedule_tasks([Task | RestTasks], CurrentResources, AccSchedule, FinalSchedule) :-
    length(RestTasks, Remaining),
    length(AccSchedule, Accumulated),
    format(user_error, '[DEBUG] schedule_tasks: Processing task (manifestId: ~w), ~w remaining, ~w accumulated~n', 
           [Task.manifestId, Remaining, Accumulated]),
    % Find the best (earliest) valid slot for the task.
    (   find_best_slot(Task, CurrentResources, ScheduledTask, UpdatedResources)
    ->  format(user_error, '[DEBUG] schedule_tasks: Successfully scheduled task ~w~n', [Task.manifestId]),
        schedule_tasks(RestTasks, UpdatedResources, [ScheduledTask | AccSchedule], FinalSchedule)
    ;   % If no slot is found, skip this task but continue with others
        format(user_error, '[WARNING] schedule_tasks: FAILED to schedule task ~w (skipping)~n', [Task.manifestId]),
        schedule_tasks(RestTasks, CurrentResources, AccSchedule, FinalSchedule)
    ).

% find_best_slot(+Task, +CurrentResources, -ScheduledTask, -UpdatedResources)
%
% Finds the earliest possible time slot for a task that respects all constraints.
% This is the core heuristic logic.
find_best_slot(Task, CurrentResources, ScheduledTask, UpdatedResources) :-
    format(user_error, '[DEBUG] find_best_slot: Starting for task ~w~n', [Task.manifestId]),
    
    % Get the target date from the task's expected arrival
    get_day_of_week(Task.expectedArrival, DayOfWeek),
    
    % Find all cranes that are available (simplified: all cranes in list are available for the day)
    Cranes = CurrentResources.cranes,
    length(Cranes, TotalCranes),
    format(user_error, '[DEBUG] find_best_slot: Total cranes: ~w~n', [TotalCranes]),
    
    findall(Crane, 
            (member(Crane, Cranes), 
             crane_available_on_day(Crane, DayOfWeek)),
            AvailableCranes),
    length(AvailableCranes, NumAvailCranes),
    format(user_error, '[DEBUG] find_best_slot: Available cranes on ~w: ~w~n', [DayOfWeek, NumAvailCranes]),
    
    % If no cranes available on this specific day, use any crane (fallback)
    (   AvailableCranes = []
    ->  format(user_error, '[WARNING] No cranes available on ~w, using any available crane~n', [DayOfWeek]),
        CranesToUse = Cranes
    ;   CranesToUse = AvailableCranes
    ),

    (   CranesToUse = []
    ->  format(user_error, '[ERROR] No cranes explicitly available for scheduling! Scheduling is impossible.~n', []),
        fail
    ;   true
    ),
    
    % Try to find a valid crane and staff assignment
    member(SelectedCrane, AvailableCranes),
    get_resource_id(SelectedCrane, SelectedCraneId),
    format(user_error, '[DEBUG] find_best_slot: Selected crane ~w~n', [SelectedCraneId]),
    
    % Get staff that work on this day
    Staff = CurrentResources.staff,
    length(Staff, _TotalStaff),
    
    findall(StaffMember,
            (member(StaffMember, Staff),
             staff_available_on_day(StaffMember, DayOfWeek)),
            AvailableStaff),
    length(AvailableStaff, NumAvailStaff),
    format(user_error, '[DEBUG] find_best_slot: Available staff on ~w: ~w~n', [DayOfWeek, NumAvailStaff]),
    
    % If no staff available on this specific day, use any staff (fallback)
    (   AvailableStaff = []
    ->  format(user_error, '[WARNING] No staff available on ~w, using any available staff~n', [DayOfWeek]),
        StaffToUse = Staff
    ;   StaffToUse = AvailableStaff
    ),

    (   StaffToUse = []
    ->  format(user_error, '[ERROR] No staff explicitly available for scheduling! Scheduling is impossible.~n', []),
        fail
    ;   true
    ),
    
    % Find the earliest valid start time considering:
    % 1. Task can't start before vessel arrival
    % 2. Crane must be available (not busy with another task)
    % 3. Staff must be available
    % 4. Must be within operational windows
    format(user_error, '[DEBUG] find_best_slot: Calling find_earliest_start_time~n', []),
    find_earliest_start_time(Task, SelectedCrane, AvailableStaff, CurrentResources, 
                             DayOfWeek, StartTime, AssignedStaffList),
    format(user_error, '[DEBUG] find_best_slot: Found start time, assigned staff: ~w~n', [AssignedStaffList]),
    
    % Calculate end time
    add_minutes_to_datetime(StartTime, Task.duration, EndTime),
    
    % Verify end time is before desired departure
    (   EndTime =< Task.desiredDeparture
    ->  true
    ;   format(user_error, '[WARNING] Task ~w will finish after desired departure~n', [Task.manifestId])
    ),
    
    % Create the scheduled task with assigned resources
    ScheduledTask = Task.put(_{
        assignedCrane: SelectedCraneId,
        assignedStaff: AssignedStaffList,
        scheduledStart: StartTime,
        scheduledEnd: EndTime
    }),
    
    % Update resources to mark crane and staff as busy during this time slot
    update_resource_availability(CurrentResources, SelectedCraneId, AssignedStaffList,
                                 StartTime, EndTime, UpdatedResources).

% ============================================
% Resource Availability Helpers
% ============================================

% get_resource_id(+Resource, -Id)
% Gets the ID of a resource, supporting both 'code' and 'id' fields
get_resource_id(Resource, Id) :-
    (   get_dict(code, Resource, Id)
    ->  true
    ;   get_dict(id, Resource, Id)
    ->  true
    ;   get_dict(mecanographicNumber, Resource, Id)  % For staff
    ->  true
    ;   Id = unknown
    ).

% crane_available_on_day(+Crane, +DayOfWeek)
% Checks if a crane has operational windows on the given day
% In the new model, cranes are already filtered for the day, so this is always true or simplified.
crane_available_on_day(_, _).

% staff_available_on_day(+StaffMember, +DayOfWeek)
% Checks if a staff member has operational windows on the given day
% In the new model, staff are already filtered for the day.
staff_available_on_day(_, _).

% get_day_of_week(+SecondsSinceEpoch, -DayOfWeek)
% Converts seconds since epoch to day of week name
get_day_of_week(SecondsSinceEpoch, DayOfWeek) :-
    % Unix epoch (1970-01-01) was a Thursday
    % Calculate days since epoch
    DaysSinceEpoch is SecondsSinceEpoch // (24 * 60 * 60),
    % Thursday = 4, so (DaysSinceEpoch + 4) mod 7 gives us the day
    DayIndex is (DaysSinceEpoch + 4) mod 7,
    day_index_to_name(DayIndex, DayOfWeek).

% day_index_to_name(+Index, -Name)
day_index_to_name(0, "Sunday").
day_index_to_name(1, "Monday").
day_index_to_name(2, "Tuesday").
day_index_to_name(3, "Wednesday").
day_index_to_name(4, "Thursday").
day_index_to_name(5, "Friday").
day_index_to_name(6, "Saturday").

% find_earliest_start_time(+Task, +Crane, +AvailableStaff, +Resources, +DayOfWeek, 
%                          -StartTime, -AssignedStaffList)
% Finds the earliest time the task can start given resource constraints
find_earliest_start_time(Task, Crane, AvailableStaff, Resources, _DayOfWeek, 
                        StartTime, AssignedStaffList) :-
    % Start with the vessel's expected arrival as the earliest possible time
    EarliestPossible = Task.expectedArrival,
    format_seconds_to_iso(EarliestPossible, EarliestISO),
    format(user_error, '[DEBUG] find_earliest: Task expected arrival: ~w~n', [EarliestISO]),
    
    % Try to get crane's operational window for this day, or use 24/7 if not available
    (   member(CraneWindow, Crane.operationalWindows)
    ->  % Convert window times to seconds since epoch
        parse_time_on_date(CraneWindow.startTime, EarliestPossible, WindowStart),
        parse_time_on_date(CraneWindow.endTime, EarliestPossible, WindowEnd),
        format(user_error, '[DEBUG] find_earliest: Using crane window ~w - ~w~n', [CraneWindow.startTime, CraneWindow.endTime])
    ;   % No operational window found, assume 24/7 availability
        DayStart is (EarliestPossible // (24 * 60 * 60)) * (24 * 60 * 60),
        WindowStart = DayStart,
        WindowEnd is DayStart + (24 * 60 * 60),
        format(user_error, '[DEBUG] find_earliest: No crane window, using 24h: ~w - ~w~n', [WindowStart, WindowEnd])
    ),
    
    % Start time must be at least the vessel arrival or window start, whichever is later
    (   EarliestPossible >= WindowStart
    ->  CandidateStart = EarliestPossible
    ;   CandidateStart = WindowStart
    ),
    
    % Check if crane is available at this time (not busy with another task)
    get_resource_id(Crane, CraneId),
    (   get_dict(busySlots, Resources, BusySlots)
    ->  crane_free_at_time(CraneId, CandidateStart, Task.duration, BusySlots, ActualStart)
    ;   ActualStart = CandidateStart
    ),
    
    % Verify we can finish before window ends
    add_minutes_to_datetime(ActualStart, Task.duration, EndTime),
    format_seconds_to_iso(ActualStart, ActualStartISO),
    format_seconds_to_iso(EndTime, EndTimeISO),
    format(user_error, '[DEBUG] find_earliest: Proposed slot: ~w to ~w (Window End: ~w)~n', [ActualStartISO, EndTimeISO, WindowEnd]),

    (   EndTime =< WindowEnd
    ->  StartTime = ActualStart,
        format(user_error, '[DEBUG] find_earliest: Slot accepted~n', [])
    ;   format(user_error, '[DEBUG] find_earliest: Slot rejected (ends after window)~n', []),
        fail  % Can't fit in this window
    ),
    
    (   AvailableStaff = [FirstStaff | _]
    ->  get_resource_id(FirstStaff, FirstStaffId),
        AssignedStaffList = [FirstStaffId]
    ;   AssignedStaffList = []
    ).

% parse_time_on_date(+TimeString, +DateSeconds, -ResultSeconds)
% Converts a time string like "08:00" to seconds since epoch on the given date
parse_time_on_date(TimeString, DateSeconds, ResultSeconds) :-
    split_string(TimeString, ":", "", [HourStr, MinuteStr]),
    atom_number(HourStr, Hour),
    atom_number(MinuteStr, Minute),
    
    % Get the date part (midnight of that day)
    DayStart is (DateSeconds // (24 * 60 * 60)) * (24 * 60 * 60),
    
    % Add the time offset
    ResultSeconds is DayStart + (Hour * 60 * 60) + (Minute * 60).

% crane_free_at_time(+CraneCode, +StartTime, +Duration, +BusySlots, -FreeStartTime)
% Finds the earliest time the crane is free, starting from StartTime
crane_free_at_time(CraneCode, StartTime, Duration, BusySlots, FreeStartTime) :-
    add_minutes_to_datetime(StartTime, Duration, EndTime),
    
    % Check if this time slot conflicts with any busy slots for this crane
    (   member(busy(CraneCode, BusyStart, BusyEnd), BusySlots),
        % Check for overlap: task overlaps if it starts before busy ends and ends after busy starts
        StartTime < BusyEnd,
        EndTime > BusyStart
    ->  % Conflict found, try starting after this busy period
        crane_free_at_time(CraneCode, BusyEnd, Duration, BusySlots, FreeStartTime)
    ;   % No conflict, this time is free
        FreeStartTime = StartTime
    ).

% update_resource_availability(+OldResources, +CraneCode, +StaffList, 
%                              +StartTime, +EndTime, -NewResources)
% Marks resources as busy during the scheduled time slot
update_resource_availability(OldResources, CraneCode, _StaffList, StartTime, EndTime, NewResources) :-
    % Get existing busy slots or create empty list
    (   get_dict(busySlots, OldResources, OldBusySlots)
    ->  true
    ;   OldBusySlots = []
    ),
    
    % Add new busy slot for the crane
    NewBusySlots = [busy(CraneCode, StartTime, EndTime) | OldBusySlots],
    
    % Update resources with new busy slots
    NewResources = OldResources.put(_{busySlots: NewBusySlots}).

% ============================================
% Manual Time Utility Predicates (without library(date_time))
% ============================================

% days_in_month(+Month, +Year, -Days)
days_in_month(1, _, 31).
days_in_month(2, Year, Days) :- (is_leap_year(Year) -> Days = 29 ; Days = 28).
days_in_month(3, _, 31).
days_in_month(4, _, 30).
days_in_month(5, _, 31).
days_in_month(6, _, 30).
days_in_month(7, _, 31).
days_in_month(8, _, 31).
days_in_month(9, _, 30).
days_in_month(10, _, 31).
days_in_month(11, _, 30).
days_in_month(12, _, 31).

% is_leap_year(+Year)
is_leap_year(Year) :-
    Year mod 400 =:= 0.
is_leap_year(Year) :-
    Year mod 4 =:= 0,
    Year mod 100 =\= 0.

% days_from_year_start(+Month, +Day, +Year, -Days)
% Calculates days from Jan 1 of Year to Month/Day of Year (0-indexed from Jan 1)
days_from_year_start(Month, Day, Year, Days) :-
    days_from_year_start_acc(1, Month, Day, Year, 0, Days).

days_from_year_start_acc(Month, Month, Day, _Year, Acc, Days) :-
    Days is Acc + Day - 1. % -1 because Day is 1-indexed
days_from_year_start_acc(CurrentMonth, TargetMonth, Day, Year, Acc, Days) :-
    CurrentMonth < TargetMonth,
    days_in_month(CurrentMonth, Year, Dim),
    NewAcc is Acc + Dim,
    NextMonth is CurrentMonth + 1,
    days_from_year_start_acc(NextMonth, TargetMonth, Day, Year, NewAcc, Days).

% total_days_since_1970_01_01(+Year, +Month, +Day, -TotalDays)
% Calculates total days since 1970-01-01 (0-indexed from 1970-01-01)
total_days_since_1970_01_01(Year, Month, Day, TotalDays) :-
    % Days from full years between 1970 and Year
    (   Year > 1970
    ->  EndYear is Year - 1,
        findall(DaysInY, (between(1970, EndYear, Y), (is_leap_year(Y) -> DaysInY = 366 ; DaysInY = 365)), DaysList),
        sum_list(DaysList, DaysFromFullYears)
    ;   DaysFromFullYears = 0 % If Year is 1970, no full years passed
    ),
    
    % Days from start of current Year to Month/Day
    days_from_year_start(Month, Day, Year, DaysInCurrentYear),
    
    TotalDays is DaysFromFullYears + DaysInCurrentYear.

% parse_iso_datetime(+ISOString, -SecondsSinceEpoch)
% Converts an ISO 8601 datetime string to seconds since 1970-01-01 00:00:00 UTC.
% Handles "Z" suffix and fractional seconds.
parse_iso_datetime(ISOString, SecondsSinceEpoch) :-
    % Remove 'Z' if present
    split_string(ISOString, "Z", "", [CleanISO|_]),
    
    split_string(CleanISO, "T", "", [DatePart, TimePart]),
    split_string(DatePart, "-", "", [YearStr, MonthStr, DayStr]),
    split_string(TimePart, ":", "", [HourStr, MinuteStr, SecondStr]),
    
    atom_number(YearStr, Year),
    atom_number(MonthStr, Month),
    atom_number(DayStr, Day),
    atom_number(HourStr, Hour),
    atom_number(MinuteStr, Minute),
    atom_number(SecondStr, SecondFloat),
    
    Second is round(SecondFloat), % Ensure integer seconds
    
    total_days_since_1970_01_01(Year, Month, Day, TotalDays),
    
    SecondsSinceEpoch is (TotalDays * 24 * 60 * 60) + (Hour * 60 * 60) + (Minute * 60) + Second.

% days_to_date_from_epoch(+DaysSinceEpoch, -Year, -Month, -Day)
% Converts days since 1970-01-01 to Year, Month, Day
days_to_date_from_epoch(DaysSinceEpoch, Year, Month, Day) :-
    days_to_date_from_epoch_year(DaysSinceEpoch, 1970, YearRemDays, Year),
    days_to_date_from_epoch_month(YearRemDays, Year, MonthRemDays, Month),
    Day is MonthRemDays + 1. % +1 because MonthRemDays is 0-indexed days in month

% days_to_date_from_epoch_year(+Days, +CurrentYear, -RemainingDaysInYear, -FinalYear)
days_to_date_from_epoch_year(Days, CurrentYear, RemainingDaysInYear, FinalYear) :-
    (is_leap_year(CurrentYear) -> DaysInCurrentYear = 366 ; DaysInCurrentYear = 365),
    (   Days < DaysInCurrentYear
    ->  RemainingDaysInYear = Days,
        FinalYear = CurrentYear
    ;   NewDays is Days - DaysInCurrentYear,
        NextYear is CurrentYear + 1,
        days_to_date_from_epoch_year(NewDays, NextYear, RemainingDaysInYear, FinalYear)
    ).

% days_to_date_from_epoch_month(+Days, +Year, -RemainingDaysInMonth, -FinalMonth)
days_to_date_from_epoch_month(Days, Year, RemainingDaysInMonth, FinalMonth) :-
    days_to_date_from_epoch_month_acc(Days, Year, 1, 0, RemainingDaysInMonth, FinalMonth).

days_to_date_from_epoch_month_acc(Days, Year, CurrentMonth, AccDays, RemainingDaysInMonth, FinalMonth) :-
    days_in_month(CurrentMonth, Year, Dim),
    NewAccDays is AccDays + Dim,
    (   Days < NewAccDays
    ->  RemainingDaysInMonth is Days - AccDays,
        FinalMonth = CurrentMonth
    ;   NextMonth is CurrentMonth + 1,
        days_to_date_from_epoch_month_acc(Days, Year, NextMonth, NewAccDays, RemainingDaysInMonth, FinalMonth)
    ).

% add_minutes_to_datetime(+SecondsSinceEpoch, +Minutes, -NewSecondsSinceEpoch)
% Adds a number of minutes to a datetime represented as seconds since epoch.
add_minutes_to_datetime(SecondsSinceEpoch, Minutes, NewSecondsSinceEpoch) :-
    NewSecondsSinceEpoch is SecondsSinceEpoch + (Minutes * 60).

% format_seconds_to_iso(+SecondsSinceEpoch, -ISOString)
% Converts seconds since epoch back to an ISO 8601 datetime string.
format_seconds_to_iso(SecondsSinceEpoch, ISOString) :-
    SecondsInDay is 24 * 60 * 60,
    DaysSinceEpoch is SecondsSinceEpoch // SecondsInDay,
    RemainingSeconds is SecondsSinceEpoch mod SecondsInDay,

    Hour is RemainingSeconds // (60 * 60),
    Minute is (RemainingSeconds mod (60 * 60)) // 60,
    Second is RemainingSeconds mod 60,

    days_to_date_from_epoch(DaysSinceEpoch, Year, Month, Day),
    
    % Format with zero-padding for proper lexicographic sorting
    format(string(MonthStr), '~`0t~d~2+', [Month]),
    format(string(DayStr), '~`0t~d~2+', [Day]),
    format(string(HourStr), '~`0t~d~2+', [Hour]),
    format(string(MinuteStr), '~`0t~d~2+', [Minute]),
    format(string(SecondStr), '~`0t~d~2+', [Second]),
    format(atom(ISOString), '~w-~w-~wT~w:~w:~w', [Year, MonthStr, DayStr, HourStr, MinuteStr, SecondStr]).
