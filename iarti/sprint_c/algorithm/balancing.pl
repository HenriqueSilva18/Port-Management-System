:- module(balancing, [
    solve_balancing/3
]).

:- use_module(library(lists)).

% ==============================================================================
% Main Predicate: solve_balancing(+Vessels, +Docks, -Schedule)
% ==============================================================================

solve_balancing(Vessels, Docks, Schedule) :-
    sort_vessels_by_arrival(Vessels, SortedVessels),       % Sort vessels by arrival time
    init_dock_states(Docks, DockStates),                   % Initialize dock states (Load=0)
    assign_vessels(SortedVessels, DockStates, [], Schedule). % Start recursive assignment

% ==============================================================================
% Helper: Solve using Facts
% ==============================================================================
solve_balancing_from_facts(Schedule) :-
    findall(vessel(Id, Ar, Dp, Un, Lo), vessel(Id, Ar, Dp, Un, Lo), Vessels), % Gather all vessels
    findall(dock(Id, Cranes), dock(Id, Cranes), Docks),    % Gather all docks
    solve_balancing(Vessels, Docks, Schedule).             % Run the main solver

% ==============================================================================
% Sorting Logic
% ==============================================================================

sort_vessels_by_arrival(Vessels, Sorted) :-
    add_arrival(Vessels, Wrapped),                         % Wrap with arrival time
    sort(Wrapped, SortedWrapped),                          % Sort by arrival
    remove_arrival(SortedWrapped, Sorted).                 % Unwrap back to vessels

add_arrival([], []).
add_arrival([V|T], [[Arr, V]|Rest]) :-
    V = vessel(_, Arr, _, _, _),                           % Extract arrival time
    add_arrival(T, Rest).

remove_arrival([], []).
remove_arrival([[_, V]|T], [V|Rest]) :-
    remove_arrival(T, Rest).

% ==============================================================================
% Initialization
% ==============================================================================
init_dock_states([], []).
init_dock_states([dock(ID, Cranes)|T], [dock_state(ID, Cranes, 0)|Rest]) :-
    init_dock_states(T, Rest).                             % Recurse for all docks

% ==============================================================================
% Assignment Logic
% ==============================================================================

assign_vessels([], _, Schedule, Schedule).                 % Base case: no more vessels

assign_vessels([Vessel|RestVessels], CurrentDockStates, AccSchedule, FinalSchedule) :-
    find_best_dock(CurrentDockStates, BestDockID, BestCranes, BestLoad), % Find min load dock
    
    Vessel = vessel(VID, _, _, Unload, Load),              % Get vessel details
    calculate_duration(Unload, Load, BestCranes, Duration), % Calculate ops duration
    
    NewLoad is BestLoad + Duration,                        % Calc new accumulated load
    update_dock_state(CurrentDockStates, BestDockID, NewLoad, NewDockStates), % Update state list
    
    Assignment = assignment(VID, BestDockID, Duration),    % Create assignment record
    assign_vessels(RestVessels, NewDockStates, [Assignment|AccSchedule], FinalSchedule).

% ==============================================================================
% Find Best Dock (Min Load)
% ==============================================================================

find_best_dock([Head|Tail], BestID, BestCranes, MinLoad) :-
    Head = dock_state(ID, Cranes, Load),                   % Unpack first dock
    find_best_dock_rec(Tail, ID, Cranes, Load, BestID, BestCranes, MinLoad).

find_best_dock_rec([], CurID, CurCranes, CurLoad, CurID, CurCranes, CurLoad). % End of list

find_best_dock_rec([dock_state(ID, Cranes, Load)|T], CurBestID, CurBestCranes, CurMinLoad, FinalID, FinalCranes, FinalMinLoad) :-
    (Load < CurMinLoad, !,                                 % Case 1: Strictly less load?
        find_best_dock_rec(T, ID, Cranes, Load, FinalID, FinalCranes, FinalMinLoad)
    );
    (Load == CurMinLoad, Cranes > CurBestCranes, !,        % Case 2: Tie-break (more cranes)
        find_best_dock_rec(T, ID, Cranes, Load, FinalID, FinalCranes, FinalMinLoad)
    );
    find_best_dock_rec(T, CurBestID, CurBestCranes, CurMinLoad, FinalID, FinalCranes, FinalMinLoad). % Case 3: Keep current

% ==============================================================================
% Helpers: Math & State Update
% ==============================================================================

calculate_duration(Unload, Load, Cranes, Duration) :-
    TotalOps is Unload + Load,                             % Sum operations
    Duration is (TotalOps + Cranes - 1) // Cranes.         % Integer Ceiling Div

update_dock_state([dock_state(ID, C, _)|T], ID, NewLoad, [dock_state(ID, C, NewLoad)|T]) :- !. % Found target dock
update_dock_state([H|T], ID, NewLoad, [H|Rest]) :-
    update_dock_state(T, ID, NewLoad, Rest).               % Keep searching