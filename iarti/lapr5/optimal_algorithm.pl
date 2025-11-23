% planning_logic.pl
:- consult('optimal_data_test.pl').             % <--- Matches your data filename
:- dynamic shortest_delay/2.

% ============================================================
% 1. PRODUCTIVITY CHECK (Specific to Dock)
% ============================================================

get_productivity(DockId, Time, CPM) :-
    staff(_, SStart, SEnd), Time >= SStart, Time < SEnd,        % Check if Global Staff is active
    crane(_, DockId, CStart, CEnd, CPH),                        % Check Crane assigned to THIS Dock
    Time >= CStart, Time < CEnd,                                % Ensure Crane is active at Time
    CPM is CPH / 60.                                            % Convert CPH to Containers/Minute

% ============================================================
% 2. WORK SIMULATION
% ============================================================

process_cargo(_, CurrentTime, ContainersLeft, FinalTime) :-
    ContainersLeft =< 0.001,                                    % Base case: No containers left
    FinalTime is CurrentTime.                                   % Return current time as Final

% Case 1: Dock is Operational
process_cargo(DockId, CurrentTime, ContainersLeft, FinalTime) :-
    ContainersLeft > 0.001,                                     % Work remains
    get_productivity(DockId, CurrentTime, CPM), !,              % Check productivity at THIS dock
    NextMin is CurrentTime + 1,                                 % Advance time by 1 minute
    RemainingContainers is ContainersLeft - CPM,                % Decrement cargo
    process_cargo(DockId, NextMin, RemainingContainers, FinalTime).

% Case 2: Dock/Staff Not Operational
process_cargo(DockId, CurrentTime, ContainersLeft, FinalTime) :-
    ContainersLeft > 0.001,                                     % Work remains
    \+ get_productivity(DockId, CurrentTime, _),                % Resource check failed
    NextMin is CurrentTime + 1,                                 % Advance time (Wait)
    (NextMin > 1440 -> fail ; process_cargo(DockId, NextMin, ContainersLeft, FinalTime)).

% Helper: Find first start time for THIS dock
find_first_start(DockId, Time, Time) :-                         % Base case: Productive now
    get_productivity(DockId, Time, _), !.

find_first_start(DockId, Time, ActualStart) :-                  % Recursive: Keep looking
    Next is Time + 1,
    (Next > 1440 -> fail ; find_first_start(DockId, Next, ActualStart)).

% ============================================================
% 3. SCHEDULING ALGORITHM (PARALLEL DOCKS)
% ============================================================

% Helper: Get the time a specific dock becomes free
get_dock_free_time(_, [], 0).                                   % Base: Dock not in list yet (0)
get_dock_free_time(DockId, [(DockId, Time)|_], Time) :- !.      % Found the dock
get_dock_free_time(DockId, [_|T], Time) :-                      % Keep searching list
    get_dock_free_time(DockId, T, Time).

% Helper: Update the dock's free time in the list
update_dock_time(DockId, NewTime, [], [(DockId, NewTime)]).     % Add new dock entry
update_dock_time(DockId, NewTime, [(DockId, _)|T], [(DockId, NewTime)|T]) :- !. % Update existing
update_dock_time(DockId, NewTime, [H|T], [H|NewT]) :-           % Keep searching list
    update_dock_time(DockId, NewTime, T, NewT).

% Main entry
sequence_temporization(LV, SeqTriplets) :-
    sequence_temporization1([], LV, SeqTriplets).               % Init with Empty Dock List

sequence_temporization1(_, [], []).                             % Base case: No vessels left

sequence_temporization1(DockTimes, [V|LV], [(V, DockId, ActualStart, ActualEnd)|SeqTriplets]) :-
    vessel(V, DockId, Arrival, _, CUnload, CLoad),              % Extract Vessel & Dock info
    
    get_dock_free_time(DockId, DockTimes, DockFreeTime),        % Get when THIS Dock is free
    (Arrival > DockFreeTime -> P1 = Arrival ; P1 = DockFreeTime), % Determine Earliest Start
    
    find_first_start(DockId, P1, ActualStart),                  % Check Availability (Staff/Crane)
    
    TotalContainers is CUnload + CLoad,                         % Calculate total work load
    process_cargo(DockId, ActualStart, TotalContainers, ActualEnd), % Run Simulation
    
    update_dock_time(DockId, ActualEnd, DockTimes, NewDockTimes), % Update Dock Schedule
    
    sequence_temporization1(NewDockTimes, LV, SeqTriplets).     % Recurse for next vessels

% ============================================================
% 4. SOLVER & UTILS
% ============================================================

sum_delays([], 0).
sum_delays([(V, _, _, ActualEnd)|LV], S) :-
    vessel(V, _, _, Due, _, _),                                 % Get Due Date
    (ActualEnd > Due -> Delay is ActualEnd - Due ; Delay is 0), % Calculate Lateness
    sum_delays(LV, RemDelays),                                  % Recurse
    S is Delay + RemDelays.                                     % Sum total

obtain_seq_shortest_delay(_, _) :-
    retractall(shortest_delay(_, _)),                           % Clear previous results
    asserta(shortest_delay([], 999999)),                        % Init with high cost
    
    findall(Imo, vessel(Imo,_,_,_,_,_), LV),                    % Get all vessels
    permutation(LV, SeqV),                                      % Generate Permutation
    
    sequence_temporization(SeqV, SeqTriplets),                  % Calculate Schedule
    sum_delays(SeqTriplets, Cost),                              % Calculate Cost
    
    compare_shortest_delay(SeqTriplets, Cost),                  % Compare with Best
    fail.                                                       % Force Backtracking

obtain_seq_shortest_delay(Seq, Cost) :-                         % Retrieve Final Result
    shortest_delay(Seq, Cost).

compare_shortest_delay(SeqTriplets, S) :-
    shortest_delay(_, CurrentBest),
    S < CurrentBest, !,                                         % If New Cost < Best Cost
    retract(shortest_delay(_, _)),                              % Remove old best
    asserta(shortest_delay(SeqTriplets, S)).                    % Save new best
compare_shortest_delay(_, _).

% ============================================================
% 5. DEBUG & VISUALIZATION (CORRECTED FORMAT)
% ============================================================

% Helper: Find which Crane/Staff is active at a specific Time/Dock
get_resources_at(DockId, Time, CraneId, StaffId) :-
    (crane(CraneId, DockId, CStart, CEnd, _), 
     Time >= CStart, Time < CEnd -> true ; CraneId = 'None'),   % Find Crane ID
    (staff(StaffId, SStart, SEnd), 
     Time >= SStart, Time < SEnd -> true ; StaffId = 'None').   % Find Staff ID

% Helper: Calculate delay for a single dock based on the final sequence
calculate_dock_delay(_, [], 0).
calculate_dock_delay(TargetDock, [(V, TargetDock, _, ActualEnd)|T], Total) :-
    !,
    vessel(V, TargetDock, _, Due, _, _),
    (ActualEnd > Due -> D is ActualEnd - Due ; D is 0),
    calculate_dock_delay(TargetDock, T, Rem),
    Total is D + Rem.
calculate_dock_delay(TargetDock, [(_, _OtherDock, _, _)|T], Total) :-
    calculate_dock_delay(TargetDock, T, Total).

test_debug :-
    get_time(TStart),                                           % Start Timer
    obtain_seq_shortest_delay(Seq, TotalDelay),
    get_time(TEnd),                                             % End Timer
    CompTime is TEnd - TStart,

    write('--- SCHEDULE ---'), nl,
    print_seq(Seq),
    nl,
    write('--- METRICS ---'), nl,
    
    % Calculate and print delay per dock
    findall(D, vessel(_, D, _, _, _, _), AllDocks),
    sort(AllDocks, UniqueDocks),
    forall(member(Dock, UniqueDocks), (
        calculate_dock_delay(Dock, Seq, DockDelay),
        format('Delay for ~w: ~2f minutes', [Dock, DockDelay]), nl
    )),
    
    nl,
    format('Total Global Delay: ~2f minutes', [TotalDelay]), nl,
    format('Computation Time: ~3f seconds', [CompTime]), nl.

print_seq([]).
print_seq([(V, Dock, Start, End)|T]) :-
    format_time(Start, S_Str),
    format_time(End, E_Str),
    get_resources_at(Dock, Start, CraneId, StaffId),            % Retrieve Resources
    format('~w (~w): ~w -> ~w | Crane: ~w, Staff: ~w', 
           [V, Dock, S_Str, E_Str, CraneId, StaffId]), nl,
    print_seq(T).

% Helper: Explicitly zero-pads Hours and Minutes to 2 digits
format_time(Min, Str) :-
    H is floor(Min) div 60,
    M is floor(Min) mod 60,
    % ~| sets a tab stop, ~`0t pads with 0, ~d prints number, ~2+ sets width to 2
    format(string(Str), '~|~`0t~d~2+:~|~`0t~d~2+', [H, M]).